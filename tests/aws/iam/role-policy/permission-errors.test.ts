import { afterAll, beforeAll, expect, test } from "vitest";
import {
  AwsPermissionError,
  type IAM,
} from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  accessDenied,
  assumedClient,
  destroyRole,
  expectDeniedMessage,
  failure,
  iam,
  invalidClientTokenId,
  permissionsPolicy,
  roleName,
  unknownCaller,
} from "../helpers.ts";
import { roles } from "./helpers.ts";

const createRole = roles();
let account: string;
// A caller with no IAM permissions.
let denied: IAM;
const deniedRole = roleName("rp-denied");
// A role with an inline policy, which the test user creates, for the callers
// to read and delete.
let existing: string;
const PolicyName = "kept";

beforeAll(async () => {
  existing = await createRole("rp-denied-target");
  await iam.putRolePolicy({
    RoleName: existing,
    PolicyName,
    PolicyDocument: permissionsPolicy(),
  });
  ({ account, client: denied } = await assumedClient(deniedRole));
}, 120_000);

afterAll(() => destroyRole(deniedRole));

const policyNames = async () =>
  (await iam.listRolePolicies({ RoleName: existing })).PolicyNames;

test("a caller with no IAM permissions is refused each inline policy call with AccessDenied (403), whose message names the resource as 'role {name}', and the role's policies are kept", async () => {
  const calls = {
    "iam:PutRolePolicy": () =>
      denied.putRolePolicy({
        RoleName: existing,
        PolicyName: "added",
        PolicyDocument: permissionsPolicy(),
      }),
    "iam:GetRolePolicy": () =>
      denied.getRolePolicy({ RoleName: existing, PolicyName }),
    "iam:DeleteRolePolicy": () =>
      denied.deleteRolePolicy({ RoleName: existing, PolicyName }),
    "iam:ListRolePolicies": () =>
      denied.listRolePolicies({ RoleName: existing }),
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
  expect(await policyNames()).toEqual([PolicyName]);
});

test("a made-up access key is refused GetRolePolicy with InvalidClientTokenId (403)", async () => {
  expectError(
    await failure(
      unknownCaller.getRolePolicy({ RoleName: existing, PolicyName }),
    ),
    AwsPermissionError,
    invalidClientTokenId,
  );
});
