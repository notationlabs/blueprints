import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront-keyvaluestore/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  absentKey,
  describe,
  etagOf,
  failure,
  keys,
  missingMember,
  pairs,
  put,
  resources,
} from "../helpers.ts";

const { store } = resources();

test.concurrent(
  "PutKey adds or replaces a pair, DeleteKey removes it, and each write shows in every read by ARN at once",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    const empty = await keys.describeKeyValueStore({ KvsARN });
    expect(empty).toMatchObject({
      KvsARN,
      ETag: expect.stringMatching(/^KV/),
      ItemCount: 0,
      TotalSizeInBytes: 0,
      Created: expect.any(Date),
      LastModified: expect.any(Date),
      Status: "READY",
    });
    expect(empty).not.toHaveProperty("FailureReason");
    let IfMatch = empty.ETag;
    const check = async (Value: string, TotalSizeInBytes: number) => {
      const [got, listed, described] = await Promise.all([
        keys.getKey({ KvsARN, Key: "k" }),
        keys.listKeys({ KvsARN }),
        keys.describeKeyValueStore({ KvsARN }),
      ]);
      const totals = { ItemCount: 1, TotalSizeInBytes };
      expect(got).toMatchObject({ Key: "k", Value, ...totals });
      expect(listed.Items).toEqual([{ Key: "k", Value }]);
      expect(described).toMatchObject({ ETag: IfMatch, ...totals });
      expect(described.LastModified.getTime()).toBeGreaterThanOrEqual(
        empty.LastModified.getTime(),
      );
    };
    // Repeated, since a lag would show only in some reads.
    for (const Value of ["one", "three", "", ...Array(12).keys()].map(String)) {
      const written = await keys.putKey({ KvsARN, Key: "k", Value, IfMatch });
      expect(written).toMatchObject({
        ETag: expect.any(String),
        ItemCount: 1,
        TotalSizeInBytes: 1 + Value.length,
      });
      IfMatch = written.ETag;
      await check(Value, 1 + Value.length);
    }
    const modified = async () =>
      (await keys.describeKeyValueStore({ KvsARN })).LastModified!.getTime();
    const before = await modified();
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const deleted = await keys.deleteKey({ KvsARN, Key: "k", IfMatch });
    expect(deleted).toMatchObject({ ItemCount: 0, TotalSizeInBytes: 0 });
    expect((await modified()) - before).toBeGreaterThanOrEqual(1500);
    expectError(
      await failure(keys.getKey({ KvsARN, Key: "k" })),
      AwsNotFoundError,
      absentKey,
    );
    expect((await keys.listKeys({ KvsARN })).Items).toEqual([]);
    const again = { KvsARN, Key: "k", Value: "new", IfMatch: deleted.ETag };
    IfMatch = (await keys.putKey(again)).ETag;
    await check("new", 4);
  },
);

test.concurrent(
  "UpdateKeys applies puts and deletes together, and refuses a repeated key without applying the rest",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    let IfMatch = await put(KvsARN, { a: "1", b: "2" });
    const update = async (input: object) => {
      const answer = await keys.updateKeys({
        KvsARN,
        IfMatch,
        ...input,
      } as never);
      IfMatch = answer.ETag;
      return answer;
    };
    const c = { Key: "c", Value: "3" };
    const mixed = await update({ Puts: [c], Deletes: [{ Key: "a" }] });
    expect(mixed).toMatchObject({
      ETag: expect.any(String),
      ItemCount: 2,
      TotalSizeInBytes: 4,
    });
    await update({ Puts: [{ Key: "b", Value: "4" }], Deletes: [] });
    await update({ Deletes: [{ Key: "c" }], Puts: [] });
    expect(await pairs(KvsARN)).toEqual({ b: "4" });
    const before = IfMatch;
    for (const repeated of [
      { Puts: [c, { Key: "x", Value: "1" }, { Key: "x", Value: "1" }] },
      { Puts: [c], Deletes: [{ Key: "b" }, { Key: "b" }] },
      { Puts: [c, { Key: "b", Value: "5" }], Deletes: [{ Key: "b" }] },
    ])
      expectError(await failure(update(repeated)), AwsInvalidInputError, {
        code: "ValidationException",
        status: 400,
        message:
          "Validation error during update keys. Payload contains multiple updates for the same key.",
      });
    for (const nothing of [{}, { Puts: [] }, { Puts: [], Deletes: [] }])
      expectError(await failure(update(nothing)), AwsInvalidInputError, {
        code: "ValidationException",
        status: 400,
        message:
          "Validation error during update keys. Payload does not contain any update.",
      });
    expect(await pairs(KvsARN)).toEqual({ b: "4" });
    expect(await etagOf(KvsARN)).toBe(before);
  },
);

test.concurrent(
  "Deleting an absent key succeeds and keeps the ETag, alone or in a batch",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    const IfMatch = await put(KvsARN, { a: "1" });
    const kept = { ETag: IfMatch, ItemCount: 1, TotalSizeInBytes: 2 };
    expect(
      await keys.deleteKey({ KvsARN, Key: "absent", IfMatch }),
    ).toMatchObject(kept);
    const Deletes = [{ Key: "absent" }];
    expect(await keys.updateKeys({ KvsARN, IfMatch, Deletes })).toMatchObject(
      kept,
    );
    const { ETag } = await keys.updateKeys({
      KvsARN,
      IfMatch,
      Deletes,
      Puts: [{ Key: "b", Value: "2" }],
    });
    expect(ETag).not.toBe(IfMatch);
    expect(await pairs(KvsARN)).toEqual({ a: "1", b: "2" });
  },
);

test.concurrent(
  "Writes refuse a missing key or value",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    const IfMatch = await etagOf(KvsARN);
    const invalid = async (call: Promise<unknown>, message: string) =>
      expectError(await failure(call), AwsInvalidInputError, {
        code: "ValidationException",
        status: 400,
        message,
      });
    const missing = (member: string) =>
      `1 validation error detected: Value at '${member}' failed to satisfy constraint: Member must not be null`;
    const base = { KvsARN, IfMatch };
    await invalid(
      keys.putKey({ ...base, Key: "a" } as never),
      missing("value"),
    );
    await invalid(
      keys.updateKeys({ ...base, Puts: [{ Key: "a" }] } as never),
      missing("puts.{n}.member.value"),
    );
    await invalid(
      keys.updateKeys({ ...base, Puts: [{ Value: "a" }] } as never),
      missingMember("puts.{n}.member.key"),
    );
    await invalid(
      keys.updateKeys({ ...base, Deletes: [{}] } as never),
      missingMember("deletes.{n}.member.key"),
    );
    expect(await etagOf(KvsARN)).toBe(IfMatch);
  },
);

test.concurrent(
  "Writes to keys leave the store's own ETag and LastModifiedTime unchanged",
  { tags: ["cost"] },
  async () => {
    const { Name, ARN: KvsARN } = await store();
    const { ETag, KeyValueStore } = await describe(Name);
    const before = { ETag, KeyValueStore };
    await put(KvsARN, { a: "1" });
    await put(KvsARN, { a: "2" });
    for (let i = 0; i < 5; i++) {
      expect(await describe(Name)).toMatchObject(before);
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  },
);
