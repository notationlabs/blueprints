import { afterAll, expect, test } from "vitest";
import {
  CreateLogGroupCommand,
  ListTagsForResourceCommand,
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

const alreadyExists = {
  name: "ResourceAlreadyExistsException",
  message: "The specified log group already exists",
  status: 400,
};

test("creating a log group whose name exists is refused with the same or different input, and the group is unchanged", async () => {
  const name = groupName("create-existing");
  names.push(name);
  await logs.send(
    new CreateLogGroupCommand({ logGroupName: name, tags: { a: "1" } }),
  );
  const before = await read(name);

  expect(
    await caught(() =>
      logs.send(
        new CreateLogGroupCommand({ logGroupName: name, tags: { a: "1" } }),
      ),
    ),
  ).toEqual(alreadyExists);
  expect(
    await caught(() =>
      logs.send(
        new CreateLogGroupCommand({
          logGroupName: name,
          tags: { a: "2" },
          logGroupClass: "INFREQUENT_ACCESS",
          deletionProtectionEnabled: true,
        }),
      ),
    ),
  ).toEqual(alreadyExists);

  const after = await read(name);
  expect(after).toEqual(before);
  expect(after!.logGroupClass).toBe("STANDARD");
  expect(after!.deletionProtectionEnabled).toBe(false);
  const { tags } = await logs.send(
    new ListTagsForResourceCommand({ resourceArn: after!.logGroupArn }),
  );
  expect(tags).toEqual({ a: "1" });
});
