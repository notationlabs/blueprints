import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, failure, policies } from "./helpers.ts";

const create = policies();

test("ListOriginRequestPolicies with Type custom lists the account's policy with Type custom and its config, without an ETag, also after an update, and with Type managed lists only managed policies", async () => {
  const created = await create({ Comment: "listed" });
  const { Id } = created.OriginRequestPolicy!;
  const find = async () => {
    const { OriginRequestPolicyList } =
      await cloudfront.listOriginRequestPolicies({
        Type: "custom",
      });
    expect(
      OriginRequestPolicyList!.Items!.every((i) => i.Type === "custom"),
    ).toBe(true);
    return OriginRequestPolicyList!.Items!.find(
      (i) => i.OriginRequestPolicy!.Id === Id,
    );
  };
  expect(await find()).toEqual({
    Type: "custom",
    OriginRequestPolicy: created.OriginRequestPolicy,
  });

  const updated = await cloudfront.updateOriginRequestPolicy({
    Id,
    IfMatch: created.ETag,
    OriginRequestPolicyConfig: {
      ...created.OriginRequestPolicy!.OriginRequestPolicyConfig,
      Comment: "updated",
    },
  });
  const listed = await find();
  expect(listed).toEqual({
    Type: "custom",
    OriginRequestPolicy: updated.OriginRequestPolicy,
  });
  expect(JSON.stringify(listed)).not.toContain(updated.ETag!);

  const { OriginRequestPolicyList: managed } =
    await cloudfront.listOriginRequestPolicies({ Type: "managed" });
  expect(managed!.Items!.length).toBeGreaterThan(0);
  for (const item of managed!.Items!) {
    expect(item.Type).toBe("managed");
    expect(item.OriginRequestPolicy!.OriginRequestPolicyConfig!.Name).toMatch(
      /^Managed-/,
    );
  }
});

test("ListOriginRequestPolicies pages with MaxItems and Marker, gives NextMarker only when there are more, answers MaxItems 0 with no policies and a MaxItems above 100 with MaxItems 100", async () => {
  const { OriginRequestPolicyList: all } =
    await cloudfront.listOriginRequestPolicies({ MaxItems: 1000 });
  expect(all!.MaxItems).toBe(100);
  expect(all!.NextMarker).toBeUndefined();
  const ids = all!.Items!.map((i) => i.OriginRequestPolicy!.Id);
  expect(all!.Quantity).toBe(ids.length);
  expect(ids.length).toBeGreaterThan(2);

  const first = await cloudfront.listOriginRequestPolicies({ MaxItems: 2 });
  expect(first.OriginRequestPolicyList!.Quantity).toBe(2);
  const firstIds = first.OriginRequestPolicyList!.Items!.map(
    (i) => i.OriginRequestPolicy!.Id,
  );
  expect(firstIds).toEqual(ids.slice(0, 2));
  expect(first.OriginRequestPolicyList!.NextMarker).toBe(firstIds[1]);

  const rest = await cloudfront.listOriginRequestPolicies({
    Marker: first.OriginRequestPolicyList!.NextMarker,
    MaxItems: 100,
  });
  expect(
    rest.OriginRequestPolicyList!.Items!.map((i) => i.OriginRequestPolicy!.Id),
  ).toEqual(ids.slice(2));
  expect(rest.OriginRequestPolicyList!.NextMarker).toBeUndefined();

  const none = await cloudfront.listOriginRequestPolicies({ MaxItems: 0 });
  expect(none.OriginRequestPolicyList).toEqual({ MaxItems: 0, Quantity: 0 });
});

test("ListOriginRequestPolicies with a Marker that isn't a policy's Id gives NoSuchOriginRequestPolicy 404 'The request contains an invalid origin request policy marker.', and with a negative MaxItems InvalidArgument", async () => {
  expectError(
    await failure(cloudfront.listOriginRequestPolicies({ Marker: "nope" })),
    AwsInvalidInputError,
    {
      code: "NoSuchOriginRequestPolicy",
      kind: "invalid input",
      status: 404,
      message: "The request contains an invalid origin request policy marker.",
    },
  );
  expectError(
    await failure(cloudfront.listOriginRequestPolicies({ MaxItems: -1 })),
    AwsInvalidInputError,
    {
      code: "InvalidArgument",
      kind: "invalid input",
      status: 400,
      message: "MaxItems must be a non-zero positive integer.",
    },
  );
});

test("ListOriginRequestPolicies refuses an unknown Type with MalformedXML", async () => {
  expectError(
    await failure(
      cloudfront.listOriginRequestPolicies({ Type: "nope" as never }),
    ),
    AwsInvalidInputError,
    {
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value 'nope' at 'type' failed to satisfy constraint: Member must satisfy enum value set: [custom, managed]",
    },
  );
});
