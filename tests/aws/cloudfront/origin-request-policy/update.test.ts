import { expect, test } from "vitest";
import { name } from "../helpers.ts";
import {
  cloudfront,
  names,
  NOTHING,
  policies,
  withoutMetadata,
} from "./helpers.ts";

const create = policies();

test("UpdateOriginRequestPolicy replaces the name and the headers, cookies and query strings config, returns the new policy, and GetOriginRequestPolicy by the same Id returns it at once", async () => {
  const created = await create({
    Comment: "first",
    HeadersConfig: { HeaderBehavior: "whitelist", Headers: names(["x-a"]) },
    CookiesConfig: { CookieBehavior: "whitelist", Cookies: names(["c"]) },
    QueryStringsConfig: {
      QueryStringBehavior: "allExcept",
      QueryStrings: names(["q"]),
    },
  });
  const { Id } = created.OriginRequestPolicy!;
  const sent = {
    Name: name("orp-renamed"),
    Comment: "second",
    HeadersConfig: {
      HeaderBehavior: "allViewerAndWhitelistCloudFront",
      Headers: names(["CloudFront-Viewer-Country"]),
    },
    CookiesConfig: { CookieBehavior: "all" },
    QueryStringsConfig: {
      QueryStringBehavior: "whitelist",
      QueryStrings: names(["p"]),
    },
  } as const;

  const updated = withoutMetadata(
    await cloudfront.updateOriginRequestPolicy({
      Id,
      IfMatch: created.ETag,
      OriginRequestPolicyConfig: sent,
    }),
  );
  const { LastModifiedTime } = updated.OriginRequestPolicy!;
  expect(updated).toEqual({
    OriginRequestPolicy: {
      Id,
      LastModifiedTime,
      OriginRequestPolicyConfig: sent,
    },
    ETag: updated.ETag,
  });
  expect(
    withoutMetadata(await cloudfront.getOriginRequestPolicy({ Id })),
  ).toEqual(updated);

  // Back to nothing: the lists of names go.
  const cleared = await cloudfront.updateOriginRequestPolicy({
    Id,
    IfMatch: updated.ETag,
    OriginRequestPolicyConfig: {
      Name: sent.Name,
      Comment: "second",
      ...NOTHING,
    },
  });
  expect(
    (await cloudfront.getOriginRequestPolicyConfig({ Id }))
      .OriginRequestPolicyConfig,
  ).toEqual({ Name: sent.Name, Comment: "second", ...NOTHING });
  expect(cleared.OriginRequestPolicy!.OriginRequestPolicyConfig).toEqual({
    Name: sent.Name,
    Comment: "second",
    ...NOTHING,
  });
});

test('UpdateOriginRequestPolicy without Comment keeps it, and with Comment "" clears it, after which the reads return Comment ""', async () => {
  const created = await create({ Comment: "kept" });
  const { Id, OriginRequestPolicyConfig } = created.OriginRequestPolicy!;
  const { Comment: _, ...withoutComment } = OriginRequestPolicyConfig!;

  const omitted = await cloudfront.updateOriginRequestPolicy({
    Id,
    IfMatch: created.ETag,
    OriginRequestPolicyConfig: withoutComment,
  });
  expect(omitted.OriginRequestPolicy!.OriginRequestPolicyConfig!.Comment).toBe(
    "kept",
  );
  expect(
    (await cloudfront.getOriginRequestPolicyConfig({ Id }))
      .OriginRequestPolicyConfig!.Comment,
  ).toBe("kept");

  const emptied = await cloudfront.updateOriginRequestPolicy({
    Id,
    IfMatch: omitted.ETag,
    OriginRequestPolicyConfig: { ...withoutComment, Comment: "" },
  });
  expect(emptied.OriginRequestPolicy!.OriginRequestPolicyConfig!.Comment).toBe(
    "",
  );
  expect(
    (await cloudfront.getOriginRequestPolicy({ Id })).OriginRequestPolicy!
      .OriginRequestPolicyConfig!.Comment,
  ).toBe("");
  expect(
    (await cloudfront.getOriginRequestPolicyConfig({ Id }))
      .OriginRequestPolicyConfig!.Comment,
  ).toBe("");
});
