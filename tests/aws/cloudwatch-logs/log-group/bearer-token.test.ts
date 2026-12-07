import { afterAll, expect, test } from "vitest";
import {
  describe as read,
  destroy,
  failure,
  groupName,
  logs,
  missingGroup,
} from "./helpers.ts";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudwatch-logs/index.ts";
import { expectError } from "../../../helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

test("PutBearerTokenAuthentication turns bearerTokenAuthenticationEnabled on and off, shown at once", async () => {
  const name = groupName("bearer-token");
  names.push(name);
  await logs.createLogGroup({ logGroupName: name });
  expect((await read(name))!.bearerTokenAuthenticationEnabled).toBe(false);
  await logs.putBearerTokenAuthentication({
    logGroupIdentifier: name,
    bearerTokenAuthenticationEnabled: true,
  });
  expect((await read(name))!.bearerTokenAuthenticationEnabled).toBe(true);
  await logs.putBearerTokenAuthentication({
    logGroupIdentifier: name,
    bearerTokenAuthenticationEnabled: false,
  });
  expect((await read(name))!.bearerTokenAuthenticationEnabled).toBe(false);
});

test("PutBearerTokenAuthentication refuses a missing group with ResourceNotFoundException", async () => {
  const name = groupName("bearer-token-missing");
  const error = await failure(
    logs.putBearerTokenAuthentication({
      logGroupIdentifier: name,
      bearerTokenAuthenticationEnabled: true,
    }),
  );
  expectError(error, AwsNotFoundError, missingGroup);
});
