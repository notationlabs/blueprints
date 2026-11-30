import { afterAll, expect, test } from "vitest";
import {
  CreateLogGroupCommand,
  PutBearerTokenAuthenticationCommand,
} from "@aws-sdk/client-cloudwatch-logs";
import {
  caught,
  describe as read,
  destroy,
  groupName,
  logs,
} from "./helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

test("PutBearerTokenAuthentication turns bearerTokenAuthenticationEnabled on and off, shown at once", async () => {
  const name = groupName("bearer-token");
  names.push(name);
  await logs.send(new CreateLogGroupCommand({ logGroupName: name }));
  expect((await read(name))!.bearerTokenAuthenticationEnabled).toBe(false);
  await logs.send(
    new PutBearerTokenAuthenticationCommand({
      logGroupIdentifier: name,
      bearerTokenAuthenticationEnabled: true,
    }),
  );
  expect((await read(name))!.bearerTokenAuthenticationEnabled).toBe(true);
  await logs.send(
    new PutBearerTokenAuthenticationCommand({
      logGroupIdentifier: name,
      bearerTokenAuthenticationEnabled: false,
    }),
  );
  expect((await read(name))!.bearerTokenAuthenticationEnabled).toBe(false);
});

test("PutBearerTokenAuthentication refuses a missing group with ResourceNotFoundException", async () => {
  const name = groupName("bearer-token-missing");
  const error = await caught(() =>
    logs.send(
      new PutBearerTokenAuthenticationCommand({
        logGroupIdentifier: name,
        bearerTokenAuthenticationEnabled: true,
      }),
    ),
  );
  expect(error).toEqual({
    name: "ResourceNotFoundException",
    message: "The specified log group does not exist.",
    status: 400,
  });
});
