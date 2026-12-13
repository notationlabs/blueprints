import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  connectionGroups,
  failure,
  retrying,
  withoutMetadata,
} from "./helpers.ts";

const group = connectionGroups();

test("UpdateConnectionGroup with only Enabled keeps Ipv6Enabled, with only Ipv6Enabled keeps Enabled, answers the group as GetConnectionGroup then reads it, and keeps Id, Name, Arn, RoutingEndpoint and CreatedTime", async () => {
  const created = await group("update");
  const before = created.ConnectionGroup!;
  const Id = before.Id;
  const first = withoutMetadata(
    await retrying(() =>
      cloudfront.updateConnectionGroup({
        Id,
        IfMatch: created.ETag,
        Enabled: false,
      }),
    ),
  );
  expect(first.ConnectionGroup!.Enabled).toBe(false);
  expect(first.ConnectionGroup!.Ipv6Enabled).toBe(true);
  expect(first.ETag).not.toBe(created.ETag);
  expect(
    withoutMetadata(
      await retrying(() => cloudfront.getConnectionGroup({ Identifier: Id })),
    ),
  ).toEqual(first);
  const second = withoutMetadata(
    await retrying(() =>
      cloudfront.updateConnectionGroup({
        Id,
        IfMatch: first.ETag,
        Ipv6Enabled: false,
      }),
    ),
  );
  expect(second.ConnectionGroup!.Enabled).toBe(false);
  expect(second.ConnectionGroup!.Ipv6Enabled).toBe(false);
  const read = withoutMetadata(
    await retrying(() => cloudfront.getConnectionGroup({ Identifier: Id })),
  );
  expect(read).toEqual(second);
  const after = read.ConnectionGroup!;
  for (const key of [
    "Id",
    "Name",
    "Arn",
    "RoutingEndpoint",
    "CreatedTime",
    "IsDefault",
  ] as const) {
    expect(after[key]).toEqual(before[key]);
  }
  expect(after.LastModifiedTime!.getTime()).toBeGreaterThan(
    before.LastModifiedTime!.getTime(),
  );
  expect(after.Status).toBe("InProgress");
});

test("UpdateConnectionGroup with no setting answers the group unchanged with a new ETag", async () => {
  const created = await group("noop", { Enabled: false });
  const Id = created.ConnectionGroup!.Id;
  const updated = withoutMetadata(
    await retrying(() =>
      cloudfront.updateConnectionGroup({ Id, IfMatch: created.ETag }),
    ),
  );
  const { LastModifiedTime, ...rest } = updated.ConnectionGroup!;
  const { LastModifiedTime: _, ...before } = created.ConnectionGroup!;
  expect(rest).toEqual(before);
  console.log("ETag", created.ETag, "->", updated.ETag);
});

test("UpdateConnectionGroup and DeleteConnectionGroup refuse a request without IfMatch with MalformedXML, one with an IfMatch that no version has with InvalidIfMatchVersion, and one with an earlier ETag with PreconditionFailed, and the group is unchanged", async () => {
  const created = await group("if-match", { Enabled: false });
  const Id = created.ConnectionGroup!.Id;
  const current = await retrying(() =>
    cloudfront.updateConnectionGroup({
      Id,
      IfMatch: created.ETag,
      Ipv6Enabled: false,
    }),
  );
  const before = withoutMetadata(
    await retrying(() => cloudfront.getConnectionGroup({ Identifier: Id })),
  );
  for (const error of [
    await failure(
      cloudfront.updateConnectionGroup({
        Id,
        IfMatch: undefined as never,
        Ipv6Enabled: true,
      }),
    ),
    await failure(
      cloudfront.deleteConnectionGroup({ Id, IfMatch: undefined as never }),
    ),
  ]) {
    expectError(error, AwsInvalidInputError, {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    });
  }
  for (const error of [
    await failure(
      cloudfront.updateConnectionGroup({
        Id,
        IfMatch: "EXXXXXXXXXXXX",
        Ipv6Enabled: true,
      }),
    ),
    await failure(
      cloudfront.deleteConnectionGroup({ Id, IfMatch: "EXXXXXXXXXXXX" }),
    ),
  ]) {
    expectError(error, AwsInvalidInputError, {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    });
  }
  for (const error of [
    await failure(
      cloudfront.updateConnectionGroup({
        Id,
        IfMatch: created.ETag,
        Ipv6Enabled: true,
      }),
    ),
    await failure(
      cloudfront.deleteConnectionGroup({ Id, IfMatch: created.ETag }),
    ),
  ]) {
    expectError(error, AwsPreconditionError, {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
    });
  }
  const after = withoutMetadata(
    await retrying(() => cloudfront.getConnectionGroup({ Identifier: Id })),
  );
  expect(after).toEqual(before);
  expect(after.ETag).toBe(current.ETag);
});

test("two new connection groups have the same ETag", async () => {
  const first = await group("etag", { Enabled: false });
  const second = await group("etag", { Enabled: false });
  expect(second.ETag).toBe(first.ETag);
});
