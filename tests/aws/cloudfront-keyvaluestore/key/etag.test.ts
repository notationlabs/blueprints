import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront-keyvaluestore/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  etagOf,
  failedPrecondition,
  failure,
  keys,
  missingMember,
  pairs,
  put,
  resources,
} from "../helpers.ts";

const { store } = resources();

test.concurrent(
  "Every write takes the ETag that any write returned, and refuses a missing, malformed, stale or store ETag",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN, ETag: ofStore } = await store();
    const first = await etagOf(KvsARN);
    let n = 0;
    const writes = {
      put: (IfMatch: string) =>
        keys.putKey({ KvsARN, Key: "k" + n++, Value: "", IfMatch }),
      remove: (IfMatch: string) =>
        keys.deleteKey({ KvsARN, Key: "k" + (n - 1), IfMatch }),
      update: (IfMatch: string) =>
        keys.updateKeys({
          KvsARN,
          Puts: [{ Key: "k" + n++, Value: "" }],
          IfMatch,
        }),
    };
    const { put: one, remove, update } = writes;
    let current = first;
    // Each kind of write follows each kind.
    for (const write of [
      one,
      one,
      remove,
      one,
      update,
      update,
      remove,
      update,
      one,
      remove,
    ]) {
      const { ETag } = await write(current);
      expect(ETag).not.toBe(current);
      current = ETag;
    }
    for (const write of Object.values(writes)) {
      expectError(
        await failure(write(undefined as never)),
        AwsInvalidInputError,
        {
          code: "ValidationException",
          status: 400,
          message: missingMember("ifMatch"),
        },
      );
      for (const wrong of ["", "bogus", "*", `"${current}"`, first, ofStore])
        expectError(
          await failure(write(wrong)),
          AwsPreconditionError,
          failedPrecondition,
        );
    }
    expect(await etagOf(KvsARN)).toBe(current);
  },
);

test.concurrent(
  "The ETag covers the whole store, so of concurrent writes to different keys only one is applied",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    const IfMatch = await etagOf(KvsARN);
    const results = await Promise.allSettled(
      ["a", "b", "c"].map((Key) =>
        keys.putKey({ KvsARN, Key, Value: "", IfMatch }),
      ),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    for (const result of results)
      if (result.status === "rejected")
        expectError(result.reason, AwsPreconditionError, failedPrecondition);
    expect(Object.keys(await pairs(KvsARN))).toHaveLength(1);
  },
);

test.concurrent(
  "Writing the same value again with PutKey or UpdateKeys and restoring earlier pairs give new ETags, so a write can't be repeated with its ETag",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    const original = await put(KvsARN, { a: "1" });
    const write = async (Value: string, IfMatch: string) =>
      (await keys.putKey({ KvsARN, Key: "a", Value, IfMatch })).ETag;
    const same = await write("1", original);
    const { ETag: batched } = await keys.updateKeys({
      KvsARN,
      IfMatch: same,
      Puts: [{ Key: "a", Value: "1" }],
    });
    expect(await etagOf(KvsARN)).toBe(batched);
    expect(await pairs(KvsARN)).toEqual({ a: "1" });
    const changed = await write("2", batched);
    const restored = await write("1", changed);
    expect(new Set([original, same, batched, changed, restored]).size).toBe(5);
    for (const stale of [original, same, batched])
      expectError(
        await failure(write("3", stale)),
        AwsPreconditionError,
        failedPrecondition,
      );
    expect(await pairs(KvsARN)).toEqual({ a: "1" });
  },
);

test.concurrent(
  "Two new stores have the same ETag after one batch of different pairs each, and one store accepts the ETag of the other",
  { tags: ["cost"] },
  async () => {
    const [first, second] = await Promise.all([store(), store()]);
    const IfMatch = await put(first.ARN, { a: "1" });
    expect(await put(second.ARN, { b: "2", c: "", d: "" })).toBe(IfMatch);
    await keys.putKey({
      KvsARN: second.ARN,
      Key: "c",
      Value: "3",
      IfMatch,
    });
    expect(await pairs(second.ARN)).toEqual({ b: "2", c: "3", d: "" });
  },
);
