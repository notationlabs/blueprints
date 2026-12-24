import { expect, test } from "vitest";
import {
  AwsPermissionError,
  type CloudFrontKeyValueStore,
} from "../../../../blueprints/aws/cloudfront-keyvaluestore/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  accessDenied,
  allow,
  etagOf,
  failure,
  pairs,
  permitted,
  put,
  resources,
  withSuffix,
} from "../helpers.ts";

const { store, role } = resources();
const ACTION = "cloudfront-keyvaluestore:";
const denied = async (call: Promise<unknown>, action: string, on: string) => {
  const error = await failure(call);
  // First, so that a failure shows what AWS answered instead.
  expect(error.message).toContain(
    `perform: ${ACTION}${action} on resource: ${on} because`,
  );
  expectError(error, AwsPermissionError, {
    ...accessDenied,
    code: "AccessDeniedException",
  });
};
const calls = (keys: CloudFrontKeyValueStore, KvsARN: string) => {
  const input = { KvsARN, Key: "a", IfMatch: "none" };
  return {
    DescribeKeyValueStore: () => keys.describeKeyValueStore(input),
    GetKey: () => keys.getKey(input),
    ListKeys: () => keys.listKeys(input),
    PutKey: () => keys.putKey({ ...input, Value: "" }),
    DeleteKey: () => keys.deleteKey(input),
    UpdateKeys: () => keys.updateKeys({ ...input, Deletes: [{ Key: "a" }] }),
  };
};

test.concurrent(
  "Each call needs its own action on the store's ARN with the Id",
  { tags: ["cost"] },
  async () => {
    const { ARN, Name } = await store();
    await put(ARN, { a: "1" });
    const [wrong, right] = await Promise.all([
      role(allow(ACTION + "*", withSuffix(ARN, Name))),
      role(allow(ACTION + "*", ARN)),
    ]);
    for (const [action, call] of Object.entries(calls(wrong.keys, ARN)))
      await denied(call(), action, ARN);
    await permitted(() => right.keys.listKeys({ KvsARN: ARN }));
    const { ETag: IfMatch } = await right.keys.putKey({
      KvsARN: ARN,
      Key: "b",
      Value: "2",
      IfMatch: await etagOf(ARN),
    });
    await right.keys.deleteKey({ KvsARN: ARN, Key: "a", IfMatch });
    expect(await pairs(ARN)).toEqual({ b: "2" });
  },
);

test.concurrent(
  "UpdateKeys puts and deletes pairs for a principal that is denied PutKey and DeleteKey, and can continue from the ETag it returns",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    const initial = await put(KvsARN, { a: "1" });
    const [batch, single] = await Promise.all([
      role(allow(ACTION + "UpdateKeys", KvsARN), {
        Effect: "Deny",
        Action: [ACTION + "PutKey", ACTION + "DeleteKey"],
        Resource: "*",
      }),
      role(allow([ACTION + "PutKey", ACTION + "DeleteKey"], KvsARN)),
    ]);
    const first = await permitted(() =>
      batch.keys.updateKeys({
        KvsARN,
        IfMatch: initial,
        Puts: [{ Key: "b", Value: "2" }],
      }),
    );
    await batch.keys.updateKeys({
      KvsARN,
      IfMatch: first.ETag,
      Deletes: [{ Key: "a" }],
    });
    expect(await pairs(KvsARN)).toEqual({ b: "2" });
    const refused = calls(batch.keys, KvsARN);
    for (const call of [refused.PutKey, refused.DeleteKey]) {
      const error = await failure(call());
      expect(error).toBeInstanceOf(AwsPermissionError);
      expect(error.message).toMatch(/with an explicit deny/);
    }
    await permitted(async () =>
      single.keys.putKey({
        KvsARN,
        Key: "c",
        Value: "3",
        IfMatch: await etagOf(KvsARN),
      }),
    );
    await denied(calls(single.keys, KvsARN).UpdateKeys(), "UpdateKeys", KvsARN);
  },
);
