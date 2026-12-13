import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  connectionGroups,
  failure,
  name,
  retrying,
} from "./helpers.ts";

const group = connectionGroups();

// The ID of an Anycast static IP list that doesn't exist. The account's quota
// of lists is 0, so no test can make one.
const missingList = "aip_CCkW6gKrDiBD4n78123ABC";

const listNotFound = {
  kind: "not found",
  code: "EntityNotFound",
  status: 404,
  message: "The specified Anycast IP list does not exist",
};

const fallbackRefused = {
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message:
    "ViewerFallback requires a connection group with an AnycastIpListId.",
};

test("CreateConnectionGroup and UpdateConnectionGroup refuse an AnycastIpListId that no list has with EntityNotFound, and CreateConnectionGroup one that isn't a list ID with InvalidArgument", async () => {
  expectError(
    await failure(
      retrying(() =>
        cloudfront.createConnectionGroup({
          Name: name("anycast"),
          Enabled: false,
          AnycastIpListId: missingList,
        }),
      ),
    ),
    AwsNotFoundError,
    listNotFound,
  );
  await sleep(1_000);
  expectError(
    await failure(
      retrying(() =>
        cloudfront.createConnectionGroup({
          Name: name("anycast"),
          Enabled: false,
          AnycastIpListId: "nope",
        }),
      ),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "AnycastIpListId format is invalid",
    },
  );
  const created = await group("anycast", { Enabled: false });
  expectError(
    await failure(
      retrying(() =>
        cloudfront.updateConnectionGroup({
          Id: created.ConnectionGroup!.Id,
          IfMatch: created.ETag,
          AnycastIpListId: missingList,
        }),
      ),
    ),
    AwsNotFoundError,
    listNotFound,
  );
});

test("CreateConnectionGroup and UpdateConnectionGroup refuse a ViewerFallback with a DistributionId for a group without an AnycastIpListId with InvalidArgument, and take an empty ViewerFallback, which reads leave out", async () => {
  expectError(
    await failure(
      retrying(() =>
        cloudfront.createConnectionGroup({
          Name: name("fallback"),
          Enabled: false,
          ViewerFallback: { DistributionId: "E3E7ZRLCI070JS" },
        }),
      ),
    ),
    AwsInvalidInputError,
    fallbackRefused,
  );
  const created = await group("fallback", {
    Enabled: false,
    ViewerFallback: {},
  });
  expect(created.ConnectionGroup).not.toHaveProperty("ViewerFallback");
  expectError(
    await failure(
      retrying(() =>
        cloudfront.updateConnectionGroup({
          Id: created.ConnectionGroup!.Id,
          IfMatch: created.ETag,
          ViewerFallback: { DistributionId: "E3E7ZRLCI070JS" },
        }),
      ),
    ),
    AwsInvalidInputError,
    fallbackRefused,
  );
});

test("UpdateConnectionGroup takes an empty AnycastIpListId for a group without a list, and reads still leave it out", async () => {
  const created = await group("anycast-empty", { Enabled: false });
  const updated = await retrying(() =>
    cloudfront.updateConnectionGroup({
      Id: created.ConnectionGroup!.Id,
      IfMatch: created.ETag,
      AnycastIpListId: "",
    }),
  );
  expect(updated.ConnectionGroup).not.toHaveProperty("AnycastIpListId");
});

test("ListConnectionGroups refuses an AssociationFilter whose AnycastIpListId isn't a list ID with InvalidArgument, a Marker that it didn't give with EntityNotFound, and answers no groups to MaxItems 0", async () => {
  expectError(
    await failure(
      retrying(() =>
        cloudfront.listConnectionGroups({
          AssociationFilter: { AnycastIpListId: "nope" },
        }),
      ),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The association filter id is invalid.",
    },
  );
  expectError(
    await failure(
      retrying(() => cloudfront.listConnectionGroups({ Marker: "garbage" })),
    ),
    AwsNotFoundError,
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection group does not exist.",
    },
  );
  const empty = await retrying(() =>
    cloudfront.listConnectionGroups({ MaxItems: 0 }),
  );
  expect(empty.ConnectionGroups ?? []).toEqual([]);
});
