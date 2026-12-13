import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import {
  AwsNotFoundError,
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { region } from "../helpers.ts";
import { connectionGroups, failure } from "./helpers.ts";

// The default user in .env has no CloudFront permissions.
const denied = new CloudFront({ region });

const group = connectionGroups();

test("each call of a user without CloudFront permissions on a group that exists is refused with AccessDenied that names the action", async () => {
  const created = await group("denied", { Enabled: false });
  const { Id, RoutingEndpoint } = created.ConnectionGroup!;
  const IfMatch = created.ETag;
  const calls = {
    CreateConnectionGroup: () =>
      denied.createConnectionGroup({ Name: "bp-denied" }),
    GetConnectionGroup: () => denied.getConnectionGroup({ Identifier: Id }),
    GetConnectionGroupByRoutingEndpoint: () =>
      denied.getConnectionGroupByRoutingEndpoint({ RoutingEndpoint }),
    UpdateConnectionGroup: () =>
      denied.updateConnectionGroup({ Id, IfMatch, Enabled: false }),
    DeleteConnectionGroup: () => denied.deleteConnectionGroup({ Id, IfMatch }),
    ListConnectionGroups: () => denied.listConnectionGroups({}),
  };
  for (const [action, call] of Object.entries(calls)) {
    const error = await failure(call());
    expectError(error, AwsPermissionError, {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
    });
    expect(error.message).toContain(
      `is not authorized to perform: cloudfront:${action} on resource: `,
    );
    await sleep(500);
  }
});

test("GetConnectionGroup and GetConnectionGroupByRoutingEndpoint of a group that doesn't exist answer EntityNotFound to a user without CloudFront permissions, before they check the permission", async () => {
  for (const call of [
    () =>
      denied.getConnectionGroup({
        Identifier: "cg_3NQV3hZYoXxjTZsJuDbs0zad2yo",
      }),
    () =>
      denied.getConnectionGroupByRoutingEndpoint({
        RoutingEndpoint: "d0000000000000.cloudfront.net",
      }),
  ]) {
    expectError(await failure(call()), AwsNotFoundError, {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection group does not exist.",
    });
  }
});
