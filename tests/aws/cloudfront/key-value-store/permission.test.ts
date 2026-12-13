import { expect, test } from "vitest";
import {
  AwsNotFoundError,
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name, region } from "../helpers.ts";
import { entityNotFound, failure, FIRST_ETAG, stores } from "./helpers.ts";

const store = stores();

// The default user of the test account, which has no CloudFront permissions.
const denied = new CloudFront({
  region,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

const accessDenied = {
  kind: "permission",
  code: "AccessDenied",
  status: 403,
  message:
    "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
};

test("each key value store call made with credentials that CloudFront doesn't allow is refused with AccessDenied 403", async () => {
  const { Name } = (await store()).KeyValueStore;
  const IfMatch = FIRST_ETAG;
  for (const [action, call] of [
    [
      "CreateKeyValueStore",
      () => denied.createKeyValueStore({ Name: name("kvs") }),
    ],
    ["DescribeKeyValueStore", () => denied.describeKeyValueStore({ Name })],
    [
      "UpdateKeyValueStore",
      () => denied.updateKeyValueStore({ Name, IfMatch, Comment: "" }),
    ],
    [
      "DeleteKeyValueStore",
      () => denied.deleteKeyValueStore({ Name, IfMatch }),
    ],
    ["ListKeyValueStores", () => denied.listKeyValueStores({})],
  ] as const) {
    const error = await failure(call());
    expectError(error, AwsPermissionError, accessDenied);
    expect(error.message).toContain(`cloudfront:${action}`);
  }
});

test("DescribeKeyValueStore, UpdateKeyValueStore and DeleteKeyValueStore of a name that no store has, made with credentials that CloudFront doesn't allow, are refused with EntityNotFound 404, not AccessDenied", async () => {
  const Name = name("kvs-missing");
  const IfMatch = FIRST_ETAG;
  for (const call of [
    () => denied.describeKeyValueStore({ Name }),
    () => denied.updateKeyValueStore({ Name, IfMatch, Comment: "" }),
    () => denied.deleteKeyValueStore({ Name, IfMatch }),
  ]) {
    expectError(await failure(call()), AwsNotFoundError, entityNotFound);
  }
});
