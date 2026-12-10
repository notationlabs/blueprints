import { setTimeout as sleep } from "node:timers/promises";
import {
  AssumeRoleCommand,
  GetCallerIdentityCommand,
  STSClient,
} from "@aws-sdk/client-sts";
import { afterAll, beforeAll, expect, test } from "vitest";
import { AwsPermissionError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  destroyRole,
  iam,
  roleName,
  sdk as iamSdk,
} from "../../iam/helpers.ts";
import { guardedClient } from "../guard.ts";
import { apis, failure, region } from "../helpers.ts";
import {
  jwtInput,
  missingFunctionUri,
  requestInput,
  unthrottled,
} from "./helpers.ts";

const sts = new STSClient({ region });
const create = apis();
const roles: string[] = [];
let ApiId: string;
let account: string;

beforeAll(async () => {
  ApiId = (await unthrottled(() => create("auth-permissions"))).ApiId!;
});

afterAll(async () => {
  for (const name of roles) await destroyRole(name);
});

// The answer to a call that no identity-based policy of the caller allows.
const denied = (action: string, resource: string) => ({
  kind: "permission",
  code: "AccessDeniedException",
  status: 403,
  message: `User: {principal_arn} is not authorized to perform: ${action} on resource: ${resource} because no identity-based policy allows the ${action} action`,
});

// Creates a role that the test's credentials can assume, with `statements` as
// its inline policy, and returns its ARN and an API Gateway client of a
// session of it.
async function assumed(label: string, statements: object[]) {
  const caller = await sts.send(new GetCallerIdentityCommand({}));
  account = caller.Account!;
  const RoleName = roleName(label);
  roles.push(RoleName);
  const { Role } = await iam.createRole({
    RoleName,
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
  if (statements.length > 0) {
    await iamSdk.putRolePolicy({
      RoleName,
      PolicyName: "bp-allowed",
      PolicyDocument: JSON.stringify({
        Version: "2012-10-17",
        Statement: statements,
      }),
    });
  }
  // A new role, and a new policy, take some seconds to take effect.
  const started = Date.now();
  for (;;) {
    try {
      const { Credentials } = await sts.send(
        new AssumeRoleCommand({
          RoleArn: Role!.Arn!,
          RoleSessionName: "bp-authorizer",
        }),
      );
      return {
        arn: Role!.Arn!,
        client: guardedClient({
          region,
          credentials: {
            accessKeyId: Credentials!.AccessKeyId!,
            secretAccessKey: Credentials!.SecretAccessKey!,
            sessionToken: Credentials!.SessionToken!,
          },
        }),
      };
    } catch (error) {
      if (Date.now() - started > 60_000) throw error;
      await sleep(3000);
    }
  }
}

test("a caller without the permission is AccessDeniedException 403: apigateway:POST on the API's authorizers for CreateAuthorizer, apigateway:GET on them for GetAuthorizers, and apigateway:GET, apigateway:PATCH and apigateway:DELETE on the authorizer for GetAuthorizer, UpdateAuthorizer and DeleteAuthorizer", async () => {
  const { client } = await assumed("auth-denied", []);
  const AuthorizerId = "zzzzzz";
  const authorizers = `arn:aws:apigateway:${region}::/apis/${ApiId}/authorizers`;
  const authorizer = `${authorizers}/${AuthorizerId}`;
  expectError(
    await failure(client.createAuthorizer(jwtInput(ApiId, "denied"))),
    AwsPermissionError,
    denied("apigateway:POST", authorizers),
  );
  expectError(
    await failure(client.getAuthorizers({ ApiId })),
    AwsPermissionError,
    denied("apigateway:GET", authorizers),
  );
  expectError(
    await failure(client.getAuthorizer({ ApiId, AuthorizerId })),
    AwsPermissionError,
    denied("apigateway:GET", authorizer),
  );
  expectError(
    await failure(
      client.updateAuthorizer({ ApiId, AuthorizerId, Name: "denied" }),
    ),
    AwsPermissionError,
    denied("apigateway:PATCH", authorizer),
  );
  expectError(
    await failure(client.deleteAuthorizer({ ApiId, AuthorizerId })),
    AwsPermissionError,
    denied("apigateway:DELETE", authorizer),
  );
});

test("CreateAuthorizer and UpdateAuthorizer with an AuthorizerCredentialsArn need iam:PassRole on the role, and are AccessDeniedException 403 without it, which changes nothing", async () => {
  const { arn, client } = await assumed("auth-pass-role", [
    { Effect: "Allow", Action: "apigateway:*", Resource: "*" },
  ]);
  // The policy can take some seconds to apply to the session.
  const created = await retryDenied(() =>
    client.createAuthorizer(
      requestInput(ApiId, "pass-role", missingFunctionUri(account)),
    ),
  );
  const passRole = denied("iam:PassRole", arn);
  expectError(
    await failure(
      client.createAuthorizer(
        requestInput(ApiId, "pass-role-create", missingFunctionUri(account), {
          AuthorizerCredentialsArn: arn,
        }),
      ),
    ),
    AwsPermissionError,
    passRole,
  );
  expectError(
    await failure(
      client.updateAuthorizer({
        ApiId,
        AuthorizerId: created.AuthorizerId!,
        AuthorizerCredentialsArn: arn,
      }),
    ),
    AwsPermissionError,
    passRole,
  );
  const { Items } = await client.getAuthorizers({ ApiId });
  expect(Items!.map((a) => a.Name)).toEqual(["pass-role"]);
  const read = await client.getAuthorizer({
    ApiId,
    AuthorizerId: created.AuthorizerId!,
  });
  expect(read.AuthorizerCredentialsArn).toBeUndefined();
});

// Calls `call` while the session's new policy hasn't applied yet, or API
// Gateway doesn't yet know the session's credentials, which it answers with
// UnrecognizedClientException.
async function retryDenied<T>(call: () => Promise<T>): Promise<T> {
  const started = Date.now();
  for (;;) {
    try {
      return await call();
    } catch (error) {
      const pending =
        error instanceof AwsPermissionError ||
        (error as { code?: string }).code === "UnrecognizedClientException";
      if (!pending || Date.now() - started > 60_000) {
        throw error;
      }
      await sleep(3000);
    }
  }
}
