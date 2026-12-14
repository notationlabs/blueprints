import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, failure, policies } from "./helpers.ts";

const create = policies();

test("ListResponseHeadersPolicies with Type custom lists only the account's policies, each with Type custom, its Id, LastModifiedTime and config and no ETag, and with Type managed only AWS's, each with Type managed", async () => {
  const created = await create({ Comment: "listed" });
  const { Id, LastModifiedTime, ResponseHeadersPolicyConfig } =
    created.ResponseHeadersPolicy;
  const custom = (
    await cloudfront.listResponseHeadersPolicies({ Type: "custom" })
  ).ResponseHeadersPolicyList;
  expect(custom.Items!.every((i) => i.Type === "custom")).toBe(true);
  const item = custom.Items!.find((i) => i.ResponseHeadersPolicy.Id === Id);
  expect(item).toEqual({
    Type: "custom",
    ResponseHeadersPolicy: {
      Id,
      LastModifiedTime,
      ResponseHeadersPolicyConfig,
    },
  });
  expect(JSON.stringify(custom)).not.toContain(created.ETag);

  const updated = await cloudfront.updateResponseHeadersPolicy({
    Id,
    IfMatch: created.ETag,
    ResponseHeadersPolicyConfig: {
      ...ResponseHeadersPolicyConfig,
      Comment: "updated",
    },
  });
  const after = await cloudfront.listResponseHeadersPolicies({
    Type: "custom",
  });
  expect(
    after.ResponseHeadersPolicyList.Items!.find(
      (i) => i.ResponseHeadersPolicy.Id === Id,
    ),
  ).toEqual({
    Type: "custom",
    ResponseHeadersPolicy: updated.ResponseHeadersPolicy,
  });
  const managed = (
    await cloudfront.listResponseHeadersPolicies({ Type: "managed" })
  ).ResponseHeadersPolicyList;
  expect(managed.Items!.length).toBeGreaterThan(0);
  expect(managed.Items!.every((i) => i.Type === "managed")).toBe(true);
  expect(
    managed.Items!.every((i) =>
      i.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name.startsWith(
        "Managed-",
      ),
    ),
  ).toBe(true);
});

test("ListResponseHeadersPolicies without Type lists the managed policies first, then the custom ones, and pages with MaxItems, giving the Id of the page's last policy as NextMarker on each page but the last", async () => {
  const a = await create();
  const b = await create();
  const ours = [a, b].map((p) => p.ResponseHeadersPolicy.Id);
  const managed = (
    await cloudfront.listResponseHeadersPolicies({ Type: "managed" })
  ).ResponseHeadersPolicyList.Items!.map((i) => i.ResponseHeadersPolicy.Id);

  const pages: { ids: string[]; NextMarker?: string; Quantity: number }[] = [];
  let Marker: string | undefined;
  do {
    const page = (
      await cloudfront.listResponseHeadersPolicies({ MaxItems: 3, Marker })
    ).ResponseHeadersPolicyList;
    expect(page.MaxItems).toBe(3);
    const ids = (page.Items ?? []).map((i) => i.ResponseHeadersPolicy.Id);
    expect(page.Quantity).toBe(ids.length);
    pages.push({ ids, NextMarker: page.NextMarker, Quantity: page.Quantity });
    Marker = page.NextMarker;
  } while (Marker);

  const all = pages.flatMap((p) => p.ids);
  expect(all.slice(0, managed.length)).toEqual(managed);
  for (const id of ours) expect(all).toContain(id);
  expect(new Set(all).size).toBe(all.length);
  for (let i = 0; i < pages.length - 1; i++) {
    expect(pages[i]!.ids.length).toBe(3);
    expect(pages[i]!.NextMarker).toBe(pages[i]!.ids.at(-1));
  }
  expect(pages.at(-1)!.NextMarker).toBeUndefined();
});

test("ListResponseHeadersPolicies with MaxItems 0 answers Quantity 0 without Items or NextMarker", async () => {
  const page = (await cloudfront.listResponseHeadersPolicies({ MaxItems: 0 }))
    .ResponseHeadersPolicyList;
  expect(page).toEqual({ MaxItems: 0, Quantity: 0 });
  const big = await cloudfront.listResponseHeadersPolicies({ MaxItems: 1000 });
  expect(big.ResponseHeadersPolicyList.MaxItems).toBe(100);
});

test("ListResponseHeadersPolicies with a Marker that is no policy's Id gives NoSuchResponseHeadersPolicy, and with an unknown Type MalformedXML", async () => {
  expectError(
    await failure(cloudfront.listResponseHeadersPolicies({ Marker: "nope" })),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "NoSuchResponseHeadersPolicy",
      status: 404,
      message:
        "The request contains an invalid response headers policy marker.",
    },
  );
  expectError(
    await failure(
      cloudfront.listResponseHeadersPolicies({ Type: "nope" as never }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value 'nope' at 'type' failed to satisfy constraint: Member must satisfy enum value set: [custom, managed]",
    },
  );
});

test("ListResponseHeadersPolicies refuses a negative MaxItems with InvalidArgument", async () => {
  expectError(
    await failure(cloudfront.listResponseHeadersPolicies({ MaxItems: -1 })),
    AwsInvalidInputError,
    {
      code: "InvalidArgument",
      status: 400,
      message: "MaxItems must be a non-zero positive integer.",
    },
  );
});
