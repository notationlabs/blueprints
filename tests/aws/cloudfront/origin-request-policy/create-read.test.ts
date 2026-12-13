import { expect, test } from "vitest";
import { name } from "../helpers.ts";
import {
  cloudfront,
  config,
  FIRST_ETAG,
  names,
  NOTHING,
  policies,
  withoutMetadata,
} from "./helpers.ts";

const create = policies();

test("CreateOriginRequestPolicy returns the new policy with its Id, LastModifiedTime, config, ETag and Location, and GetOriginRequestPolicy and GetOriginRequestPolicyConfig return the same config and ETag at once", async () => {
  const sent = config({
    Comment: "a comment",
    HeadersConfig: { HeaderBehavior: "whitelist", Headers: names(["x-a"]) },
    CookiesConfig: { CookieBehavior: "allExcept", Cookies: names(["c"]) },
    QueryStringsConfig: {
      QueryStringBehavior: "whitelist",
      QueryStrings: names(["q"]),
    },
  });
  const before = Date.now();
  const created = withoutMetadata(await create(sent, { exact: true }));
  const { Id, LastModifiedTime } = created.OriginRequestPolicy!;
  expect(Id).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
  );
  expect(LastModifiedTime!.getTime()).toBeGreaterThan(before - 60_000);
  expect(created).toEqual({
    OriginRequestPolicy: {
      Id,
      LastModifiedTime,
      OriginRequestPolicyConfig: sent,
    },
    ETag: created.ETag,
    Location: `https://cloudfront.amazonaws.com/2020-05-31/origin-request-policy/${Id}`,
  });
  expect(created.ETag).toMatch(/^E[0-9A-Z]+$/);

  expect(
    withoutMetadata(await cloudfront.getOriginRequestPolicy({ Id })),
  ).toEqual({
    OriginRequestPolicy: {
      Id,
      LastModifiedTime,
      OriginRequestPolicyConfig: sent,
    },
    ETag: created.ETag,
  });
  expect(
    withoutMetadata(await cloudfront.getOriginRequestPolicyConfig({ Id })),
  ).toEqual({ OriginRequestPolicyConfig: sent, ETag: created.ETag });
});

test("a policy created without Comment and with every behaviour none has no Comment and no lists of names in the reads", async () => {
  const Name = name("orp");
  const { OriginRequestPolicy } = await create(
    { Name, ...NOTHING },
    { exact: true },
  );
  const expected = { Name, ...NOTHING };
  expect(OriginRequestPolicy!.OriginRequestPolicyConfig).toEqual(expected);
  const Id = OriginRequestPolicy!.Id;
  const read = await cloudfront.getOriginRequestPolicy({ Id });
  expect(read.OriginRequestPolicy!.OriginRequestPolicyConfig).toEqual(expected);
  const { OriginRequestPolicyConfig } =
    await cloudfront.getOriginRequestPolicyConfig({ Id });
  expect(OriginRequestPolicyConfig).toEqual(expected);
  expect(OriginRequestPolicyConfig).not.toHaveProperty("Comment");
  expect(OriginRequestPolicyConfig!.HeadersConfig).not.toHaveProperty(
    "Headers",
  );
  expect(OriginRequestPolicyConfig!.CookiesConfig).not.toHaveProperty(
    "Cookies",
  );
  expect(OriginRequestPolicyConfig!.QueryStringsConfig).not.toHaveProperty(
    "QueryStrings",
  );
});

test("every new policy gets the same ETag, and UpdateOriginRequestPolicy with the current config gives a new ETag and LastModifiedTime", async () => {
  const first = await create();
  const second = await create({ Comment: "another config" });
  expect(first.ETag).toBe(FIRST_ETAG);
  expect(second.ETag).toBe(FIRST_ETAG);

  const { Id, LastModifiedTime, OriginRequestPolicyConfig } =
    first.OriginRequestPolicy!;
  // LastModifiedTime has milliseconds, so a short wait shows a change.
  await new Promise((resolve) => setTimeout(resolve, 1_100));
  const updated = await cloudfront.updateOriginRequestPolicy({
    Id,
    IfMatch: first.ETag,
    OriginRequestPolicyConfig: OriginRequestPolicyConfig!,
  });
  expect(updated.ETag).not.toBe(first.ETag);
  expect(updated.OriginRequestPolicy!.OriginRequestPolicyConfig).toEqual(
    OriginRequestPolicyConfig,
  );
  expect(
    updated.OriginRequestPolicy!.LastModifiedTime!.getTime(),
  ).toBeGreaterThan(LastModifiedTime!.getTime());
  const read = await cloudfront.getOriginRequestPolicy({ Id });
  expect(read.ETag).toBe(updated.ETag);
  expect(read.OriginRequestPolicy!.LastModifiedTime).toEqual(
    updated.OriginRequestPolicy!.LastModifiedTime,
  );
  expect((await cloudfront.getOriginRequestPolicyConfig({ Id })).ETag).toBe(
    updated.ETag,
  );
});
