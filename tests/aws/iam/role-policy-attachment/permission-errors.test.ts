import { beforeAll, expect, test } from "vitest";
import {
  AwsPermissionError,
  type IAM,
} from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  accessDenied,
  assumedClient,
  expectDeniedMessage,
  failure,
  iam,
  invalidClientTokenId,
  unknownCaller,
} from "../helpers.ts";
import { attached, readOnly, lambdaBasic, resources } from "./helpers.ts";

const { createRole, missingRole } = resources();
let account: string;
// A caller with no IAM permissions.
let denied: IAM;
let deniedRole: string;
// A role with one attached policy, which the test user creates, for the
// callers to change and read.
let existing: string;

beforeAll(async () => {
  existing = (await createRole("rpa-denied-target")).name;
  await iam.attachRolePolicy({ RoleName: existing, PolicyArn: readOnly });
  // missingRole deletes the role after the file.
  deniedRole = missingRole("rpa-denied");
  ({ account, client: denied } = await assumedClient(deniedRole));
}, 120_000);

test("a caller with no IAM permissions is refused AttachRolePolicy, DetachRolePolicy and ListAttachedRolePolicies with AccessDenied (403), whose message names the resource as 'role {name}', and the role's attachments are kept", async () => {
  const calls = {
    "iam:AttachRolePolicy": () =>
      denied.attachRolePolicy({ RoleName: existing, PolicyArn: lambdaBasic }),
    "iam:DetachRolePolicy": () =>
      denied.detachRolePolicy({ RoleName: existing, PolicyArn: readOnly }),
    "iam:ListAttachedRolePolicies": () =>
      denied.listAttachedRolePolicies({ RoleName: existing }),
  };
  for (const [action, call] of Object.entries(calls)) {
    const error = await failure(call());
    expectDeniedMessage(error, {
      account,
      role: deniedRole,
      action,
      resource: `role ${existing}`,
    });
    expectError(error, AwsPermissionError, accessDenied);
  }
  expect(await attached(existing)).toEqual([readOnly]);
});

test("a made-up access key is refused ListAttachedRolePolicies with InvalidClientTokenId (403)", async () => {
  expectError(
    await failure(
      unknownCaller.listAttachedRolePolicies({ RoleName: existing }),
    ),
    AwsPermissionError,
    invalidClientTokenId,
  );
});
