import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { refusals, withBehavior } from "./create-refusals.ts";
import {
  CACHING_DISABLED,
  cloudfront,
  distributions,
  withoutMetadata,
} from "./helpers.ts";

const refuse = refusals();
const create = distributions();

const forwardedValues = {
  QueryString: false,
  Cookies: { Forward: "none" },
};

test("a cache behaviour with neither CachePolicyId nor ForwardedValues answers InvalidArgument 400 that asks for MinTTL", async () => {
  const error = await refuse(withBehavior({}, ["CachePolicyId"]));

  expectError(error, AwsInvalidInputError, {
    code: "InvalidArgument",
    status: 400,
  });
  expect(error.message).toBe("The parameter MinTTL is required.");
});

test("a default cache behaviour with ForwardedValues but no CachePolicyId requires MinTTL", async () => {
  const error = await refuse(
    withBehavior({ ForwardedValues: forwardedValues }, ["CachePolicyId"]),
  );
  expectError(error, AwsInvalidInputError, {
    code: "InvalidArgument",
    status: 400,
    message: "The parameter MinTTL is required.",
  });
});

test("a default cache behaviour with MinTTL but no CachePolicyId requires ForwardedValues", async () => {
  const error = await refuse(withBehavior({ MinTTL: 0 }, ["CachePolicyId"]));
  expectError(error, AwsInvalidInputError, {
    code: "InvalidArgument",
    status: 400,
    message: "The parameter ForwardedValues is required.",
  });
});

test("a cache behaviour with both CachePolicyId and ForwardedValues answers InvalidArgument 400", async () => {
  const error = await refuse(
    withBehavior({
      CachePolicyId: CACHING_DISABLED,
      ForwardedValues: forwardedValues,
    }),
  );

  expectError(error, AwsInvalidInputError, {
    code: "InvalidArgument",
    status: 400,
  });
  expect(error.message).toBe(
    "The parameter ForwardedValues cannot be used when a cache policy is associated to the cache behavior.",
  );
});

test("a cache behaviour with both CachePolicyId and MinTTL answers InvalidArgument 400", async () => {
  const error = await refuse(
    withBehavior({ CachePolicyId: CACHING_DISABLED, MinTTL: 0 }),
  );

  expectError(error, AwsInvalidInputError, {
    code: "InvalidArgument",
    status: 400,
  });
  expect(error.message).toBe(
    "The parameter MinTTL cannot be used when a cache policy is associated to the cache behavior.",
  );
});

test.each([
  ["MinTTL above DefaultTTL", { MinTTL: 100, DefaultTTL: 50, MaxTTL: 200 }],
  ["DefaultTTL above MaxTTL", { MinTTL: 0, DefaultTTL: 500, MaxTTL: 100 }],
  ["MinTTL above MaxTTL", { MinTTL: 100, DefaultTTL: 100, MaxTTL: 10 }],
])(
  "ForwardedValues with %s answers InvalidTTLOrder 400",
  async (_label, ttls) => {
    const error = await refuse(
      withBehavior({ ForwardedValues: forwardedValues, ...ttls }, [
        "CachePolicyId",
      ]),
    );

    expectError(error, AwsInvalidInputError, {
      code: "InvalidTTLOrder",
      status: 400,
    });
    expect(error.message).toBe(
      "MinTTL, MaxTTL and DefaultTTL should follow order MinTTL less than or equal to DefaultTTL less than or equal to MaxTTL",
    );
  },
);

test(
  "a cache behaviour with CachePolicyId reads back without ForwardedValues and the TTL members",
  { timeout: 120_000 },
  async () => {
    const created = await create();
    const Id = created.Distribution!.Id;
    const { DistributionConfig } = withoutMetadata(
      await cloudfront.getDistributionConfig({ Id }),
    );
    const behavior = DistributionConfig!.DefaultCacheBehavior;

    expect(behavior.CachePolicyId).toBe(CACHING_DISABLED);
    expect(behavior).not.toHaveProperty("ForwardedValues");
    expect(behavior).not.toHaveProperty("MinTTL");
    expect(behavior).not.toHaveProperty("DefaultTTL");
    expect(behavior).not.toHaveProperty("MaxTTL");
  },
);
