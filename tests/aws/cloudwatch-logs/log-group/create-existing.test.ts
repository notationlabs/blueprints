import { afterAll, expect, test } from "vitest";
import { matchError } from "@notation/blueprints-core";
import {
  describe as read,
  destroy,
  failure,
  groupName,
  logs,
} from "./helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

const alreadyExists = {
  kind: "already exists",
  code: "ResourceAlreadyExistsException",
  status: 400,
  message: "The specified log group already exists",
  callMayHaveApplied: false,
};

test("creating a log group whose name exists is refused with the same or different input, and the group is unchanged", async () => {
  const name = groupName("create-existing");
  names.push(name);
  await logs.createLogGroup({ logGroupName: name, tags: { a: "1" } });
  const before = await read(name);

  expect(
    matchError(
      await failure(
        logs.createLogGroup({ logGroupName: name, tags: { a: "1" } }),
      ),
      logs.createLogGroup,
    ),
  ).toEqual(alreadyExists);
  expect(
    matchError(
      await failure(
        logs.createLogGroup({
          logGroupName: name,
          tags: { a: "2" },
          logGroupClass: "INFREQUENT_ACCESS",
          deletionProtectionEnabled: true,
        }),
      ),
      logs.createLogGroup,
    ),
  ).toEqual(alreadyExists);

  const after = await read(name);
  expect(after).toEqual(before);
  expect(after!.logGroupClass).toBe("STANDARD");
  expect(after!.deletionProtectionEnabled).toBe(false);
  const { tags } = await logs.listTagsForResource({
    resourceArn: after!.logGroupArn,
  });
  expect(tags).toEqual({ a: "1" });
});
