import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { IAM as AwsIAM } from "@aws-sdk/client-iam";
import {
  AssumeRoleCommand,
  GetCallerIdentityCommand,
  STSClient,
} from "@aws-sdk/client-sts";
import { afterAll, beforeAll, expect } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  AwsNotFoundError,
  AwsUnavailableError,
  IAM,
} from "../../../blueprints/aws/iam/index.ts";

export const region = process.env.AWS_REGION!;
// The AWS SDK client, for the calls that no blueprint describes.
export const sdk = new AwsIAM({ region });
export const iam = new IAM({ region });

// A name that no other run uses. IAM names are unique in the account, in
// every Region, and are not distinguished by case.
export function roleName(label: string): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}`;
}

// A trust policy that lets Lambda assume the role.
export function trustPolicy(service = "lambda.amazonaws.com"): string {
  return JSON.stringify({
    Version: "2012-10-17",
    Statement: [
      {
        Effect: "Allow",
        Principal: { Service: service },
        Action: "sts:AssumeRole",
      },
    ],
  });
}

// A permissions policy with one statement.
export function permissionsPolicy(action = "s3:GetObject"): string {
  return JSON.stringify({
    Version: "2012-10-17",
    Statement: [{ Effect: "Allow", Action: action, Resource: "*" }],
  });
}

// Awaits a call that must fail and returns the error that AWS answered with,
// as the call threw it: an AwsError, of the class of the kind of the
// blueprint error that it matched. Throws any other error, such as an
// AwsNetworkError, and fails when the call succeeds.
export async function failure(promise: Promise<unknown>): Promise<AwsError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError)) {
      return error;
    }
    throw error;
  }
  throw new Error("expected the call to fail, but it succeeded");
}

// The client returns the SDK's response as it is. Its output types leave out
// the SDK's `$metadata`, which these read.
export function withoutMetadata<T extends object>(response: T): T {
  const { $metadata, ...rest } = response as T & { $metadata?: unknown };
  return rest as T;
}

// Decodes a policy document as IAM returns it, URL-encoded.
export function decodePolicy(document: string): unknown {
  return JSON.parse(decodeURIComponent(document));
}

// Deletes a role, and first its inline policies, its managed policy
// attachments and its instance profiles. Ignores a role that doesn't exist.
export async function destroyRole(name: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      const { PolicyNames } = await sdk.listRolePolicies({ RoleName: name });
      for (const PolicyName of PolicyNames ?? []) {
        await sdk.deleteRolePolicy({ RoleName: name, PolicyName });
      }
      const { AttachedPolicies } = await sdk.listAttachedRolePolicies({
        RoleName: name,
      });
      for (const { PolicyArn } of AttachedPolicies ?? []) {
        await sdk.detachRolePolicy({ RoleName: name, PolicyArn });
      }
      const { InstanceProfiles } = await sdk.listInstanceProfilesForRole({
        RoleName: name,
      });
      for (const { InstanceProfileName } of InstanceProfiles ?? []) {
        await sdk.removeRoleFromInstanceProfile({
          RoleName: name,
          InstanceProfileName,
        });
      }
      await iam.deleteRole({ RoleName: name });
      return;
    } catch (error) {
      if (error instanceof AwsNotFoundError) return;
      if ((error as { name?: string }).name === "NoSuchEntityException") {
        return;
      }
      if (error instanceof AwsUnavailableError && attempt < 5) {
        await sleep(2000);
        continue;
      }
      throw error;
    }
  }
}

// Creates a service-linked role of EC2 Auto Scaling, with a suffix that no
// other run uses, and registers an afterAll that asks IAM to delete it.
// Returns its name.
export function serviceLinkedRole(): () => string {
  let name: string | undefined;
  beforeAll(async () => {
    const { Role } = await sdk.createServiceLinkedRole({
      AWSServiceName: "autoscaling.amazonaws.com",
      CustomSuffix: `bp-${randomBytes(4).toString("hex")}`,
    });
    name = Role!.RoleName!;
  });
  // IAM deletes the role in a task that runs after the call returns.
  afterAll(async () => {
    if (name) await sdk.deleteServiceLinkedRole({ RoleName: name });
  });
  return () => name!;
}

// The entry of a call that changes a service-linked role.
export const unmodifiable = {
  kind: "refused",
  code: "UnmodifiableEntityException",
  status: 400,
  message:
    "Cannot perform the operation on the protected role '{RoleName}' - this role is only modifiable by AWS",
};

const sts = new STSClient({ region });

// The session name of the clients that `assumedClient` returns.
export const sessionName = "bp-denied";

// Creates the role `name`, which the test's own credentials can assume, with
// `policy` as its inline policy when it is given, and returns its account and
// an IAM client of a session of it. The caller deletes the role. Trusting the
// account root is not enough: the test user has no identity policy allowing
// sts:AssumeRole.
export async function assumedClient(
  name: string,
  policy?: object,
): Promise<{ account: string; client: IAM }> {
  const caller = await sts.send(new GetCallerIdentityCommand({}));
  const account = caller.Account!;
  await iam.createRole({
    RoleName: name,
    AssumeRolePolicyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Principal: { AWS: caller.Arn! },
          Action: "sts:AssumeRole",
        },
      ],
    }),
  });
  if (policy) {
    await sdk.putRolePolicy({
      RoleName: name,
      PolicyName: "bp-allowed",
      PolicyDocument: JSON.stringify(policy),
    });
  }
  // A new role takes a few seconds to become assumable.
  const started = Date.now();
  for (;;) {
    try {
      const { Credentials } = await sts.send(
        new AssumeRoleCommand({
          RoleArn: `arn:aws:iam::${account}:role/${name}`,
          RoleSessionName: sessionName,
        }),
      );
      const client = new IAM({
        region,
        credentials: {
          accessKeyId: Credentials!.AccessKeyId!,
          secretAccessKey: Credentials!.SecretAccessKey!,
          sessionToken: Credentials!.SessionToken!,
        },
      });
      return { account, client };
    } catch (error) {
      if (Date.now() - started > 60_000) throw error;
      await sleep(3000);
    }
  }
}

// An IAM client with an access key that AWS doesn't know.
export const unknownCaller = new IAM({
  region,
  credentials: {
    accessKeyId: "AKIAIOSFODNN7EXAMPLE",
    secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
  },
});

// The entry of a call that the caller's policies don't allow.
export const accessDenied = {
  kind: "permission",
  code: "AccessDenied",
  status: 403,
  message:
    "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
};

// The entry of a call made with an access key that AWS doesn't know.
export const invalidClientTokenId = {
  kind: "permission",
  code: "InvalidClientTokenId",
  status: 403,
  message: "The security token included in the request is invalid.",
};

// Asserts the message of an AccessDenied answer to a session of the role
// `role` of `account`, from `assumedClient`: it names the action and the
// resource, and ends with an authorization ID, which the console URL that it
// gives also ends with.
export function expectDeniedMessage(
  error: Error,
  {
    account,
    role,
    action,
    resource,
  }: { account: string; role: string; action: string; resource: string },
) {
  const start =
    `User: arn:aws:sts::${account}:assumed-role/${role}/${sessionName} ` +
    `is not authorized to perform: ${action} on resource: ${resource} ` +
    `because no identity-based policy allows the ${action} action. `;
  expect(error.message.startsWith(start), error.message).toBe(true);
  const rest = error.message.slice(start.length);
  const match = rest.match(
    /^Go to https:\/\/[^ ]+\/authorization-details\/(\w+) for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: (\w+)$/,
  );
  expect(match, rest).not.toBeNull();
  expect(match![1]).toBe(match![2]);
}
