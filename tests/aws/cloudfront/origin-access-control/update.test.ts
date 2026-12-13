import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  config,
  entries,
  failure,
  oacs,
  refusedCreate,
  retrying,
  update,
  withoutMetadata,
} from "./helpers.ts";

const oac = oacs();

// The three reads of an origin access control: its config from
// GetOriginAccessControl, GetOriginAccessControlConfig and the list's item.
async function reads(Id: string) {
  const got = await retrying(() => cloudfront.getOriginAccessControl({ Id }));
  const config = await retrying(() =>
    cloudfront.getOriginAccessControlConfig({ Id }),
  );
  let item: object | undefined;
  let Marker: string | undefined;
  do {
    const { OriginAccessControlList } = await retrying(() =>
      cloudfront.listOriginAccessControls({ Marker }),
    );
    const found = OriginAccessControlList?.Items?.find((i) => i.Id === Id);
    if (found) {
      const { Id: _, ...rest } = found;
      item = rest;
    }
    Marker = OriginAccessControlList?.NextMarker;
  } while (Marker && !item);
  return {
    get: got.OriginAccessControl!.OriginAccessControlConfig,
    config: config.OriginAccessControlConfig,
    list: item,
    ETag: got.ETag,
  };
}

test("UpdateOriginAccessControl changes every field, answers the new config with a new ETag and the same Id, and the next GetOriginAccessControl returns the change", async () => {
  const created = await oac({ Description: "first" });
  const Id = created.OriginAccessControl!.Id;
  const changed = {
    Name: name("oac-renamed"),
    Description: "second",
    SigningProtocol: "sigv4a",
    SigningBehavior: "no-override",
    OriginAccessControlOriginType: "lambda",
  } as const;
  const answer = withoutMetadata(
    await retrying(() =>
      cloudfront.updateOriginAccessControl({
        Id,
        IfMatch: created.ETag,
        OriginAccessControlConfig: changed,
      }),
    ),
  );
  expect(answer).toEqual({
    OriginAccessControl: { Id, OriginAccessControlConfig: changed },
    ETag: expect.any(String),
  });
  expect(answer.ETag).not.toBe(created.ETag);
  const after = await reads(Id);
  expect(after).toEqual({
    get: changed,
    config: changed,
    list: changed,
    ETag: answer.ETag,
  });
});

test("UpdateOriginAccessControl without Description removes it: its answer and the reads leave Description out", async () => {
  const sent = config({ Description: "first" });
  const Id = (await oac(sent)).OriginAccessControl!.Id;
  const { Description: _, ...without } = sent;
  const answer = await retrying(() => update(Id, without));
  expect(answer.OriginAccessControl!.OriginAccessControlConfig).toEqual(
    without,
  );
  const after = await reads(Id);
  expect(after.get).toEqual(without);
  expect(after.config).toEqual(without);
  expect(after.list).toEqual(without);
});

test("an empty Description is stored as none: the answers of CreateOriginAccessControl and UpdateOriginAccessControl echo it, and the reads leave Description out", async () => {
  const sent = config({ Description: "" });
  const created = await oac(sent);
  expect(created.OriginAccessControl!.OriginAccessControlConfig).toEqual(sent);
  const Id = created.OriginAccessControl!.Id;
  const { Description: _, ...without } = sent;
  let after = await reads(Id);
  expect([after.get, after.config, after.list]).toEqual([
    without,
    without,
    without,
  ]);
  // An update from a description to an empty one.
  await retrying(() => update(Id, { ...sent, Description: "x" }));
  const answer = await retrying(() => update(Id, sent));
  expect(answer.OriginAccessControl!.OriginAccessControlConfig).toEqual(sent);
  after = await reads(Id);
  expect([after.get, after.config, after.list]).toEqual([
    without,
    without,
    without,
  ]);
});

test("a Description of 256 characters is accepted, and 257 are refused by CreateOriginAccessControl and UpdateOriginAccessControl with InvalidArgument 'The parameter Description is too big.'", async () => {
  const Description = "d".repeat(256);
  const Id = (await oac({ Description })).OriginAccessControl!.Id;
  expect((await reads(Id)).get?.Description).toBe(Description);
  for (const error of [
    await refusedCreate(config({ Description: Description + "d" })),
    await failure(() => update(Id, config({ Description: Description + "d" }))),
  ]) {
    expectError(error, AwsInvalidInputError, {
      ...entries.invalidArgument,
      message: "The parameter Description is too big.",
    });
  }
  expect((await reads(Id)).get?.Description).toBe(Description);
});
