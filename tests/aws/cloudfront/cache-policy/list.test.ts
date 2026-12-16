import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, failure, MISSING_ID, policies } from "./helpers.ts";

const create = policies();

// Every policy of the type, from every page.
async function all(Type: "custom" | "managed") {
  const items = [];
  let Marker: string | undefined;
  do {
    const { CachePolicyList } = await cloudfront.listCachePolicies({
      Type,
      Marker,
    });
    items.push(...(CachePolicyList!.Items ?? []));
    Marker = CachePolicyList!.NextMarker;
  } while (Marker);
  return items;
}

test("ListCachePolicies with Type custom lists the account's policy with Type custom and its config, without an ETag, also after an update, and with Type managed lists only managed policies", async () => {
  const { CachePolicy, ETag } = await create({ Comment: "listed" });
  const { Id } = CachePolicy!;
  const listed = (await all("custom")).find(
    (item) => item.CachePolicy!.Id === Id,
  );
  expect(listed).toEqual({ Type: "custom", CachePolicy });
  expect(JSON.stringify(listed)).not.toContain(ETag);

  const updated = await cloudfront.updateCachePolicy({
    Id,
    IfMatch: ETag,
    CachePolicyConfig: {
      ...CachePolicy!.CachePolicyConfig!,
      Comment: "new",
    },
  });
  const after = (await all("custom")).find(
    (item) => item.CachePolicy!.Id === Id,
  );
  expect(after).toEqual({ Type: "custom", CachePolicy: updated.CachePolicy });

  const managed = await all("managed");
  expect(
    managed.map((item) => item.CachePolicy!.CachePolicyConfig!.Name),
  ).toContain("UseOriginCacheControlHeaders");
  expect(managed.length).toBeGreaterThan(0);
  for (const item of managed) {
    expect(item.Type).toBe("managed");
  }
  expect(managed.map((item) => item.CachePolicy!.Id)).not.toContain(Id);
});

test("ListCachePolicies pages with MaxItems and Marker, gives NextMarker only when there are more, and answers a MaxItems above 100 with MaxItems 100", async () => {
  const everything = await all("managed");
  expect(everything.length).toBeGreaterThan(2);
  const seen: string[] = [];
  let Marker: string | undefined;
  let pages = 0;
  do {
    const { CachePolicyList } = await cloudfront.listCachePolicies({
      Type: "managed",
      MaxItems: 2,
      Marker,
    });
    expect(CachePolicyList!.MaxItems).toBe(2);
    expect(CachePolicyList!.Quantity).toBe(CachePolicyList!.Items!.length);
    expect(CachePolicyList!.Items!.length).toBeLessThanOrEqual(2);
    seen.push(...CachePolicyList!.Items!.map((item) => item.CachePolicy!.Id));
    Marker = CachePolicyList!.NextMarker;
    if (Marker) expect(Marker).toBe(seen.at(-1));
    pages++;
  } while (Marker);
  expect(pages).toBe(Math.ceil(everything.length / 2));
  expect(seen).toEqual(everything.map((item) => item.CachePolicy!.Id));

  const { CachePolicyList: big } = await cloudfront.listCachePolicies({
    Type: "managed",
    MaxItems: 1000,
  });
  expect(big!.MaxItems).toBe(100);
  expect(big).not.toHaveProperty("NextMarker");
  expect(big!.Quantity).toBe(everything.length);

  const { CachePolicyList: none } = await cloudfront.listCachePolicies({
    MaxItems: 0,
  });
  expect(none).toEqual({ MaxItems: 0, Quantity: 0 });
});

test("ListCachePolicies with a Marker that isn't a policy's Id gives NoSuchCachePolicy 404 'The request contains an invalid cache policy marker.'", async () => {
  for (const Marker of ["not-a-marker", MISSING_ID]) {
    expectError(
      await failure(cloudfront.listCachePolicies({ Marker })),
      AwsInvalidInputError,
      {
        code: "NoSuchCachePolicy",
        status: 404,
        message: "The request contains an invalid cache policy marker.",
      },
    );
  }
});

test("ListCachePolicies refuses a negative MaxItems with InvalidArgument", async () => {
  expectError(
    await failure(cloudfront.listCachePolicies({ MaxItems: -1 })),
    AwsInvalidInputError,
    {
      code: "InvalidArgument",
      status: 400,
      message: "MaxItems must be a non-zero positive integer.",
    },
  );
});

test("ListCachePolicies refuses an unknown Type with MalformedXML", async () => {
  expectError(
    await failure(cloudfront.listCachePolicies({ Type: "nope" as never })),
    AwsInvalidInputError,
    {
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value 'nope' at 'type' failed to satisfy constraint: Member must satisfy enum value set: [custom, managed]",
    },
  );
});
