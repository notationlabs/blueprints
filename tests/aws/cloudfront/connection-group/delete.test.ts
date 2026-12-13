import { expect, test } from "vitest";
import {
  AwsNotFoundError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, connectionGroups, failure, retrying } from "./helpers.ts";

const group = connectionGroups();

const notFound = {
  kind: "not found",
  code: "EntityNotFound",
  status: 404,
  message: "The specified connection group does not exist.",
};

test("DeleteConnectionGroup refuses an enabled group with ResourceNotDisabled, deletes it once UpdateConnectionGroup disables it, while its Status is still InProgress, and the group is gone from GetConnectionGroup, GetConnectionGroupByRoutingEndpoint and ListConnectionGroups at once", async () => {
  const created = await group("delete");
  const { Id, RoutingEndpoint, Name } = created.ConnectionGroup!;
  expectError(
    await failure(
      cloudfront.deleteConnectionGroup({ Id, IfMatch: created.ETag }),
    ),
    AwsPreconditionError,
    {
      kind: "refused",
      code: "ResourceNotDisabled",
      status: 409,
      message:
        "You must disable the specified connection group before you can delete it.",
    },
  );
  const disabled = await retrying(() =>
    cloudfront.updateConnectionGroup({
      Id,
      IfMatch: created.ETag,
      Enabled: false,
    }),
  );
  expect(disabled.ConnectionGroup!.Status).toBe("InProgress");
  await retrying(() =>
    cloudfront.deleteConnectionGroup({ Id, IfMatch: disabled.ETag }),
  );
  for (const Identifier of [Id, Name]) {
    expectError(
      await failure(cloudfront.getConnectionGroup({ Identifier })),
      AwsNotFoundError,
      notFound,
    );
  }
  expectError(
    await failure(
      cloudfront.getConnectionGroupByRoutingEndpoint({ RoutingEndpoint }),
    ),
    AwsNotFoundError,
    notFound,
  );
  const listed = [];
  let Marker: string | undefined;
  do {
    const page = await retrying(() =>
      cloudfront.listConnectionGroups({ Marker }),
    );
    listed.push(...(page.ConnectionGroups ?? []));
    Marker = page.NextMarker;
  } while (Marker);
  expect(listed.map((item) => item.Id)).not.toContain(Id);
});

test("a deleted connection group's Name can be used again at once, by a group with another Id and RoutingEndpoint", async () => {
  const first = await group("reuse", { Enabled: false });
  const { Id, Name, RoutingEndpoint } = first.ConnectionGroup!;
  await retrying(() =>
    cloudfront.deleteConnectionGroup({ Id, IfMatch: first.ETag }),
  );
  const second = await group("reuse", { Name, Enabled: false });
  expect(second.ConnectionGroup!.Name).toBe(Name);
  expect(second.ConnectionGroup!.Id).not.toBe(Id);
  expect(second.ConnectionGroup!.RoutingEndpoint).not.toBe(RoutingEndpoint);
});

test("GetConnectionGroup, GetConnectionGroupByRoutingEndpoint, UpdateConnectionGroup and DeleteConnectionGroup of a group that doesn't exist are refused with EntityNotFound", async () => {
  const Id = "cg_3NQV3hZYoXxjTZsJuDbs0zad2yo";
  const IfMatch = "E23ZP02F085DFQ";
  for (const call of [
    () => cloudfront.getConnectionGroup({ Identifier: Id }),
    () => cloudfront.getConnectionGroup({ Identifier: "bp-no-such-group" }),
    () =>
      cloudfront.getConnectionGroupByRoutingEndpoint({
        RoutingEndpoint: "d0000000000000.cloudfront.net",
      }),
    () => cloudfront.updateConnectionGroup({ Id, IfMatch, Enabled: false }),
    () => cloudfront.deleteConnectionGroup({ Id, IfMatch }),
  ]) {
    expectError(await failure(call()), AwsNotFoundError, notFound);
  }
});
