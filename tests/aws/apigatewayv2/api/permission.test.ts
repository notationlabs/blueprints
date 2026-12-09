import { setTimeout as sleep } from "node:timers/promises";
import {
  AssumeRoleCommand,
  GetCallerIdentityCommand,
  STSClient,
} from "@aws-sdk/client-sts";
import { afterAll, beforeAll, expect, test } from "vitest";
import { AwsError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { destroyRole, iam, roleName } from "../../iam/helpers.ts";
import { guardedClient } from "../guard.ts";
import { apiArn, failure, region } from "../helpers.ts";
import { apiFactory } from "./helpers.ts";

const { createApi } = apiFactory();
const sts = new STSClient({ region });

const RoleName = roleName("apigw-denied");
let account: string;
let denied: ReturnType<typeof guardedClient>;

// A session of a role that the test's credentials can assume and that has no
// policy, so it may make no API Gateway call.
beforeAll(async () => {
  const caller = await sts.send(new GetCallerIdentityCommand({}));
  account = caller.Account!;
  await iam.createRole({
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
  // A new role takes a few seconds to become assumable.
  for (let attempt = 0; ; attempt++) {
    try {
      const { Credentials } = await sts.send(
        new AssumeRoleCommand({
          RoleArn: `arn:aws:iam::${account}:role/${RoleName}`,
          RoleSessionName: "bp-denied",
        }),
      );
      denied = guardedClient({
        region,
        credentials: {
          accessKeyId: Credentials!.AccessKeyId!,
          secretAccessKey: Credentials!.SecretAccessKey!,
          sessionToken: Credentials!.SessionToken!,
        },
      });
      return;
    } catch (error) {
      if (attempt >= 20) throw error;
      await sleep(3000);
    }
  }
});

afterAll(async () => {
  await destroyRole(RoleName);
});

// The answer to a caller whose policies don't allow the call.
function expectDenied(error: AwsError, action: string, resource: string) {
  expect(error).toBeInstanceOf(AwsError);
  expect({ code: error.code, status: error.status }).toEqual({
    code: "AccessDeniedException",
    status: 403,
  });
  expect(error.message).toBe(
    `User: arn:aws:sts::${account}:assumed-role/${RoleName}/bp-denied is not authorized to perform: ${action} on resource: ${resource} because no identity-based policy allows the ${action} action`,
  );
}

test("a caller without the apigateway action of the call's HTTP method on its resource is AccessDeniedException; GetTags needs apigateway:GET, and TagResource and UntagResource apigateway:PATCH, on the API itself; each is 403 'User: {principal} is not authorized to perform: apigateway:{method} on resource: {resource} because no identity-based policy allows the apigateway:{method} action'", async () => {
  const { ApiId } = await createApi("denied");
  const api = `arn:aws:apigateway:${region}::/apis/${ApiId}`;
  expectDenied(
    await failure(
      denied.createApi({ Name: "bp-denied", ProtocolType: "HTTP" }),
    ),
    "apigateway:POST",
    `arn:aws:apigateway:${region}::/apis`,
  );
  expectDenied(
    await failure(denied.getApi({ ApiId: ApiId! })),
    "apigateway:GET",
    api,
  );
  expectDenied(
    await failure(denied.updateApi({ ApiId: ApiId!, Description: "x" })),
    "apigateway:PATCH",
    api,
  );
  expectDenied(
    await failure(denied.deleteCorsConfiguration({ ApiId: ApiId! })),
    "apigateway:DELETE",
    `${api}/cors`,
  );
  expectDenied(
    await failure(denied.deleteApi({ ApiId: ApiId! })),
    "apigateway:DELETE",
    api,
  );
  expectDenied(
    await failure(denied.getApis({})),
    "apigateway:GET",
    `arn:aws:apigateway:${region}::/apis`,
  );
  expectDenied(
    await failure(denied.getTags({ ResourceArn: apiArn(ApiId!) })),
    "apigateway:GET",
    api,
  );
  expectDenied(
    await failure(
      denied.tagResource({ ResourceArn: apiArn(ApiId!), Tags: { a: "1" } }),
    ),
    "apigateway:PATCH",
    api,
  );
  expectDenied(
    await failure(
      denied.untagResource({ ResourceArn: apiArn(ApiId!), TagKeys: ["a"] }),
    ),
    "apigateway:PATCH",
    api,
  );
});
