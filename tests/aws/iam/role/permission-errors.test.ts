import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  AwsPermissionError,
  type IAM,
} from "../../../../blueprints/aws/iam/index.ts";
import {
  accessDenied,
  assumedClient,
  expectDeniedMessage,
  failure,
  invalidClientTokenId,
  trustPolicy,
  unknownCaller,
} from "../helpers.ts";
import { expectAnswer, roleExists, roleTracker } from "./helpers-settings.ts";

const roles = roleTracker();
let account: string;
// A caller with no IAM permissions.
let denied: IAM;
let deniedRole: string;
// A caller allowed only iam:CreateRole, iam:GetRole and iam:DeleteRole on
// bp-* roles.
let createOnly: IAM;
let createOnlyRole: string;
// A role that the test user creates, for the callers to read and delete.
let existing: string;

beforeAll(async () => {
  existing = await roles.create("denied-target");
  deniedRole = roles.name("denied");
  ({ account, client: denied } = await assumedClient(deniedRole));
  createOnlyRole = roles.name("create-only");
  ({ client: createOnly } = await assumedClient(createOnlyRole, {
    Version: "2012-10-17",
    Statement: [
      {
        Effect: "Allow",
        Action: ["iam:CreateRole", "iam:GetRole", "iam:DeleteRole"],
        Resource: `arn:aws:iam::${account}:role/bp-*`,
      },
    ],
  }));
  // The inline policy takes a few seconds to apply to the session.
  const started = Date.now();
  for (;;) {
    try {
      await createOnly.getRole({ RoleName: existing });
      return;
    } catch (error) {
      if ((error as { code?: string }).code !== "AccessDenied") throw error;
      if (Date.now() - started > 120_000) throw error;
      await sleep(3000);
    }
  }
}, 240_000);

afterAll(() => roles.destroyRoles());

test("a caller with no IAM permissions is refused CreateRole with AccessDenied (403), whose message names the role's ARN, and no role is created", async () => {
  const name = roles.name("denied-create");
  const error = await failure(
    denied.createRole({
      RoleName: name,
      AssumeRolePolicyDocument: trustPolicy(),
    }),
  );
  expectDeniedMessage(error, {
    account,
    role: deniedRole,
    action: "iam:CreateRole",
    resource: `arn:aws:iam::${account}:role/${name}`,
  });
  expect(await roleExists(name)).toBe(false);
  expectAnswer(error, AwsPermissionError, accessDenied);
});

test("a caller with no IAM permissions is refused GetRole with AccessDenied (403), whose message names the resource as 'role {name}', not its ARN", async () => {
  const error = await failure(denied.getRole({ RoleName: existing }));
  expectDeniedMessage(error, {
    account,
    role: deniedRole,
    action: "iam:GetRole",
    resource: `role ${existing}`,
  });
  expectAnswer(error, AwsPermissionError, accessDenied);
});

test("a caller with no IAM permissions is refused GetRole of a role that doesn't exist with AccessDenied (403), not NoSuchEntityException", async () => {
  const name = roles.name("denied-missing");
  const error = await failure(denied.getRole({ RoleName: name }));
  expectDeniedMessage(error, {
    account,
    role: deniedRole,
    action: "iam:GetRole",
    resource: `role ${name}`,
  });
  expectAnswer(error, AwsPermissionError, accessDenied);
});

test("a caller with no IAM permissions is refused DeleteRole with AccessDenied (403), whose message names the resource as 'role {name}', and the role is kept", async () => {
  const error = await failure(denied.deleteRole({ RoleName: existing }));
  expectDeniedMessage(error, {
    account,
    role: deniedRole,
    action: "iam:DeleteRole",
    resource: `role ${existing}`,
  });
  expect(await roleExists(existing)).toBe(true);
  expectAnswer(error, AwsPermissionError, accessDenied);
});

test("a caller allowed iam:CreateRole but not iam:TagRole is refused CreateRole with Tags with AccessDenied (403) for iam:TagRole, and no role is created", async () => {
  const name = roles.name("denied-tags");
  const error = await failure(
    createOnly.createRole({
      RoleName: name,
      AssumeRolePolicyDocument: trustPolicy(),
      Tags: [{ Key: "team", Value: "a" }],
    }),
  );
  expectDeniedMessage(error, {
    account,
    role: createOnlyRole,
    action: "iam:TagRole",
    resource: `arn:aws:iam::${account}:role/${name}`,
  });
  expect(await roleExists(name)).toBe(false);
  expectAnswer(error, AwsPermissionError, accessDenied);
});

test("a caller allowed iam:CreateRole but not iam:TagRole can create a role without Tags", async () => {
  const name = roles.name("allowed-no-tags");
  await createOnly.createRole({
    RoleName: name,
    AssumeRolePolicyDocument: trustPolicy(),
  });
  expect(await roleExists(name)).toBe(true);
});

test("a made-up access key is refused with InvalidClientTokenId (403)", async () => {
  expectAnswer(
    await failure(unknownCaller.getRole({ RoleName: existing })),
    AwsPermissionError,
    invalidClientTokenId,
  );
});
