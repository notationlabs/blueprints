import { beforeAll, expect } from "vitest";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  config,
  type Config,
  destroy,
  failure,
  policies,
  readConfig,
} from "./helpers.ts";

type Entry = Parameters<typeof expectError>[2];
type ErrorClass = Parameters<typeof expectError>[1];

/**
 * Registers a beforeAll that creates one valid policy, which the file's
 * updates change, and an afterAll that deletes it. Returns `refused` and
 * `accepted`, which send a config to both CreateResponseHeadersPolicy and
 * UpdateResponseHeadersPolicy. Each call to them leaves at most this one
 * policy alive.
 */
export function subject() {
  const create = policies();
  let Id = "";
  let Name = "";
  beforeAll(async () => {
    const created = await create();
    Id = created.ResponseHeadersPolicy.Id;
    Name = created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name;
  });

  /** The current config and ETag of the file's policy. */
  const current = async () => {
    const { ETag, ResponseHeadersPolicyConfig } =
      await cloudfront.getResponseHeadersPolicyConfig({ Id });
    return { ETag: ETag!, config: ResponseHeadersPolicyConfig };
  };

  /**
   * Asserts that CreateResponseHeadersPolicy refuses `config(overrides)` with
   * `entry`, and that UpdateResponseHeadersPolicy refuses the same config,
   * under the policy's own name unless `overrides` sets Name, with
   * `updateEntry`, or `entry` when that is left out, and leaves the policy
   * and its ETag unchanged.
   */
  async function refused(
    overrides: Partial<Config>,
    Class: ErrorClass,
    entry: Entry,
    updateEntry: Entry = entry,
  ) {
    const sent = config(overrides);
    const creating = cloudfront
      .createResponseHeadersPolicy({
        ResponseHeadersPolicyConfig: sent,
      })
      .then((answer) => {
        // A policy that CloudFront accepted is deleted afterwards.
        create.track(answer.ResponseHeadersPolicy.Id);
        return answer;
      });
    expectError(await failure(creating), Class, entry);
    const listed = await cloudfront.listResponseHeadersPolicies({
      Type: "custom",
    });
    expect(
      listed.ResponseHeadersPolicyList.Items?.map(
        (item) => item.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name,
      ) ?? [],
    ).not.toContain(sent.Name);

    const before = await current();
    expectError(
      await failure(
        cloudfront.updateResponseHeadersPolicy({
          Id,
          IfMatch: before.ETag,
          ResponseHeadersPolicyConfig: config({ Name, ...overrides }),
        }),
      ),
      Class,
      updateEntry,
    );
    expect(await current()).toEqual(before);
  }

  /**
   * Asserts that CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy
   * accept `config(overrides)`, and that their answers and
   * GetResponseHeadersPolicyConfig return `expected`, or `overrides` when
   * that is left out. Deletes the created policy at once.
   */
  async function accepted(
    overrides: Partial<Config>,
    expected: Partial<Config> = overrides,
  ) {
    const created = await cloudfront.createResponseHeadersPolicy({
      ResponseHeadersPolicyConfig: config(overrides),
    });
    const createdId = created.ResponseHeadersPolicy.Id;
    try {
      expect(
        created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig,
      ).toMatchObject(expected);
      expect(await readConfig(createdId)).toMatchObject(expected);
    } finally {
      await destroy(createdId);
    }

    const before = await current();
    const updated = await cloudfront.updateResponseHeadersPolicy({
      Id,
      IfMatch: before.ETag,
      ResponseHeadersPolicyConfig: config({ Name, ...overrides }),
    });
    expect(
      updated.ResponseHeadersPolicy.ResponseHeadersPolicyConfig,
    ).toMatchObject(expected);
    expect(await readConfig(Id)).toMatchObject(expected);
    // The next test starts from a policy with only Server-Timing turned off.
    const { ETag } = await current();
    await cloudfront.updateResponseHeadersPolicy({
      Id,
      IfMatch: ETag,
      ResponseHeadersPolicyConfig: config({ Name }),
    });
  }

  return { refused, accepted };
}

/** A list of `items`, as the policy config takes it. */
export function list<T>(items: T[]) {
  return { Quantity: items.length, Items: items };
}
