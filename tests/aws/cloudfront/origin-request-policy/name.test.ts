import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  createRefused,
  failure,
  names,
  NOTHING,
  policies,
  withoutMetadata,
} from "./helpers.ts";

const create = policies();

const exists = {
  code: "OriginRequestPolicyAlreadyExists",
  kind: "already exists",
  status: 409,
  message:
    "Another origin request policy with the same name already exists within the aws account.",
};
const invalid = (message: string) => ({
  code: "InvalidArgument",
  kind: "invalid input",
  status: 400,
  message,
});

// Sends `Name` or `Comment` with CreateOriginRequestPolicy and with
// UpdateOriginRequestPolicy of `policy`, and returns both errors.
async function refusedBoth(
  policy: Awaited<ReturnType<typeof create>>,
  overrides: { Name?: string; Comment?: string },
) {
  const { Id, OriginRequestPolicyConfig } = policy.OriginRequestPolicy!;
  const sent = { Name: name("orp"), ...NOTHING, ...overrides };
  const errors = [
    await failure(createRefused(sent)),
    await failure(
      cloudfront.updateOriginRequestPolicy({
        Id,
        IfMatch: policy.ETag,
        OriginRequestPolicyConfig: {
          ...OriginRequestPolicyConfig,
          ...overrides,
        },
      }),
    ),
  ];
  // Each update gives a new ETag, so the same ETag shows that the refused
  // update changed nothing.
  expect((await cloudfront.getOriginRequestPolicy({ Id })).ETag).toBe(
    policy.ETag,
  );
  const listed = await cloudfront.listOriginRequestPolicies({ Type: "custom" });
  expect(
    listed.OriginRequestPolicyList!.Items?.map(
      (item) => item.OriginRequestPolicy!.OriginRequestPolicyConfig!.Name,
    ) ?? [],
  ).not.toContain(sent.Name);
  return errors;
}

test("CreateOriginRequestPolicy with the name of an existing policy is refused with OriginRequestPolicyAlreadyExists 409, with the same config or another one", async () => {
  const existing = await create({ Comment: "existing" });
  const config = existing.OriginRequestPolicy!.OriginRequestPolicyConfig!;
  expectError(
    await failure(createRefused(config)),
    AwsAlreadyExistsError,
    exists,
  );
  expectError(
    await failure(
      createRefused({
        Name: config.Name,
        ...NOTHING,
        HeadersConfig: { HeaderBehavior: "whitelist", Headers: names(["x-a"]) },
      }),
    ),
    AwsAlreadyExistsError,
    exists,
  );
  const after = await cloudfront.getOriginRequestPolicy({
    Id: existing.OriginRequestPolicy!.Id,
  });
  expect(after.OriginRequestPolicy).toEqual(existing.OriginRequestPolicy);
  expect(after.ETag).toBe(existing.ETag);
});

test("UpdateOriginRequestPolicy that renames a policy to the name of another is refused with OriginRequestPolicyAlreadyExists 409 and changes nothing", async () => {
  const first = await create();
  const second = await create({ Comment: "second" });
  const { Id } = second.OriginRequestPolicy!;
  const before = withoutMetadata(
    await cloudfront.getOriginRequestPolicy({ Id }),
  );
  expectError(
    await failure(
      cloudfront.updateOriginRequestPolicy({
        Id,
        IfMatch: second.ETag,
        OriginRequestPolicyConfig: {
          ...second.OriginRequestPolicy!.OriginRequestPolicyConfig,
          Name: first.OriginRequestPolicy!.OriginRequestPolicyConfig!.Name,
        },
      }),
    ),
    AwsAlreadyExistsError,
    exists,
  );
  expect(
    withoutMetadata(await cloudfront.getOriginRequestPolicy({ Id })),
  ).toEqual(before);
});

test("names are compared with their letter case: a policy can take the name of another in upper case", async () => {
  const lower = await create();
  const Name = lower.OriginRequestPolicy!.OriginRequestPolicyConfig!.Name;
  const upper = await create({ Name: Name.toUpperCase() });
  expect(upper.OriginRequestPolicy!.OriginRequestPolicyConfig!.Name).toBe(
    Name.toUpperCase(),
  );
});

test("CreateOriginRequestPolicy and UpdateOriginRequestPolicy accept a name of 128 characters of A-Z, a-z, 0-9, - and _, and refuse 129 characters, an empty name, a space or a dot with InvalidArgument", async () => {
  const long = `${name("Az09-_")}${"x".repeat(128)}`.slice(0, 128);
  const policy = await create({ Name: long });
  expect(policy.OriginRequestPolicy!.OriginRequestPolicyConfig!.Name).toBe(
    long,
  );
  const renamed = `${name("rename")}${"y".repeat(128)}`.slice(0, 128);
  const updated = await cloudfront.updateOriginRequestPolicy({
    Id: policy.OriginRequestPolicy!.Id,
    IfMatch: policy.ETag,
    OriginRequestPolicyConfig: { Name: renamed, ...NOTHING },
  });
  expect(updated.OriginRequestPolicy!.OriginRequestPolicyConfig!.Name).toBe(
    renamed,
  );
  const current = { ...policy, ETag: updated.ETag };

  for (const error of await refusedBoth(current, { Name: `${long}z` })) {
    expectError(
      error,
      AwsInvalidInputError,
      invalid("The parameter Name is too big."),
    );
  }
  for (const error of await refusedBoth(current, { Name: "" })) {
    expectError(
      error,
      AwsInvalidInputError,
      invalid("The parameter Name is too small or empty."),
    );
  }
  for (const Name of [name("a b"), name("a.b")]) {
    for (const error of await refusedBoth(current, { Name })) {
      expectError(
        error,
        AwsInvalidInputError,
        invalid(
          "The parameter Name contains characters other than alphanumericals, dashes, and underscores.",
        ),
      );
    }
  }
});

test("CreateOriginRequestPolicy and UpdateOriginRequestPolicy refuse a name that starts with managed in any letter case with InvalidArgument", async () => {
  const policy = await create();
  for (const prefix of [
    "Managed-",
    "Managed",
    "managed-",
    "MANAGED-",
    "mAnAgEd",
  ]) {
    const Name = `${prefix}${name("orp")}`;
    for (const error of await refusedBoth(policy, { Name })) {
      expectError(
        error,
        AwsInvalidInputError,
        invalid(
          "The parameter Name starts with prefix reserved for managed policies.",
        ),
      );
    }
  }
});

test("CreateOriginRequestPolicy and UpdateOriginRequestPolicy accept a comment of 128 characters and refuse 129 with InvalidArgument 'The parameter Comment is too big.'", async () => {
  const policy = await create({ Comment: "c".repeat(128) });
  expect(policy.OriginRequestPolicy!.OriginRequestPolicyConfig!.Comment).toBe(
    "c".repeat(128),
  );
  const updated = await cloudfront.updateOriginRequestPolicy({
    Id: policy.OriginRequestPolicy!.Id,
    IfMatch: policy.ETag,
    OriginRequestPolicyConfig: {
      ...policy.OriginRequestPolicy!.OriginRequestPolicyConfig,
      Comment: "d".repeat(128),
    },
  });
  expect(updated.OriginRequestPolicy!.OriginRequestPolicyConfig!.Comment).toBe(
    "d".repeat(128),
  );
  for (const error of await refusedBoth(
    { ...policy, ETag: updated.ETag },
    { Comment: "c".repeat(129) },
  )) {
    expectError(
      error,
      AwsInvalidInputError,
      invalid("The parameter Comment is too big."),
    );
  }
});
