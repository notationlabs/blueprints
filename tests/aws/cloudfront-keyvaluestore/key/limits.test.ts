import { CloudFrontKeyValueStore as Sdk } from "@aws-sdk/client-cloudfront-keyvaluestore";
import { expect, test } from "vitest";
import { AwsQuotaExceededError } from "../../../../blueprints/aws/cloudfront-keyvaluestore/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  etagOf,
  failure,
  keys,
  pairs,
  put,
  region,
  resources,
} from "../helpers.ts";

const { store, objects } = resources();
const MIB = 1024 * 1024;
const exceeds = async (call: Promise<unknown>, limit: string) =>
  expectError(await failure(call), AwsQuotaExceededError, {
    code: "ServiceQuotaExceededException",
    status: 402,
    message: "Limit exceeded: " + limit,
  });

test.concurrent(
  "Keys have up to 512 and values up to 1,024 UTF-16 code units, in single and batch writes",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    let IfMatch = await etagOf(KvsARN);
    const writes = [
      (Key: string, Value: string) =>
        keys.putKey({ KvsARN, Key, Value, IfMatch }),
      (Key: string, Value: string) =>
        keys.updateKeys({ KvsARN, IfMatch, Puts: [{ Key, Value }] }),
    ];
    for (const write of writes) {
      let size = 0;
      // In UTF-8, é has two bytes and the emoji four. In UTF-16, they have
      // one code unit and two.
      for (const [character, units] of [
        ["a", 1],
        ["é", 1],
        ["😀", 2],
      ] as const) {
        const longest = character.repeat(512 / units);
        const value = character.repeat(1024 / units);
        const answer = await write(longest, value);
        IfMatch = answer.ETag;
        size += 512 + 1024;
        expect(answer.TotalSizeInBytes).toBe(size);
        await exceeds(
          write(longest + character, ""),
          "Maximum size of a key in a key value pair",
        );
        await exceeds(
          write("k", value + character),
          "Maximum size of the value in a key value pair",
        );
      }
      const Deletes = ["a", "é", "😀"].map((c) => ({
        Key: c.repeat(512 / c.length),
      }));
      ({ ETag: IfMatch } = await keys.updateKeys({ KvsARN, IfMatch, Deletes }));
    }
    expect(await pairs(KvsARN)).toEqual({});
  },
);

test.concurrent(
  "UpdateKeys takes 50 puts and deletes in total, and refuses 51 without applying any",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    const some = (count: number, label: string) =>
      Array.from({ length: count }, (_, i) => ({ Key: label + i, Value: "" }));
    const { ETag: IfMatch, ItemCount } = await keys.updateKeys({
      KvsARN,
      IfMatch: await etagOf(KvsARN),
      Puts: some(50, "p"),
    });
    expect(ItemCount).toBe(50);
    const limit =
      "Maximum key values pairs that you can update in a single API request";
    const Deletes = some(25, "p").map(({ Key }) => ({ Key }));
    await exceeds(
      keys.updateKeys({ KvsARN, IfMatch, Puts: some(51, "q") }),
      limit,
    );
    await exceeds(
      keys.updateKeys({ KvsARN, IfMatch, Puts: some(26, "q"), Deletes }),
      limit,
    );
    const { ItemCount: after } = await keys.updateKeys({
      KvsARN,
      IfMatch,
      Puts: some(25, "q"),
      Deletes,
    });
    expect(after).toBe(50);
  },
);

test.concurrent(
  "UpdateKeys accepts a request body over the documented 3 MB",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    const padded = new Sdk({ region });
    let sent = 0;
    padded.middlewareStack.add(
      (next) => async (args) => {
        const request = args.request as {
          body: string | Uint8Array;
          headers: Record<string, string>;
        };
        // Whitespace after the JSON makes the body longer, not its pairs.
        const body = Buffer.alloc(3 * MIB + 1, " ");
        body.set(Buffer.from(request.body));
        request.body = body;
        request.headers["content-length"] = String(body.length);
        sent = body.length;
        return next(args);
      },
      { step: "build", priority: "low" },
    );
    const { ItemCount } = await padded.updateKeys({
      KvsARN,
      IfMatch: await etagOf(KvsARN),
      Puts: [{ Key: "a", Value: "1" }],
    });
    expect(sent).toBeGreaterThan(3 * MIB);
    expect(ItemCount).toBe(1);
  },
);

test.concurrent(
  "A store has up to 5,242,880 UTF-16 code units of keys and values, counted after a batch's deletes",
  { tags: ["cost"] },
  async () => {
    // Two bytes each in UTF-8, so that a limit in bytes would show.
    const Value = "é".repeat(1024);
    const key = (i: number) => String(i).padStart(7, "k00000");
    const entries = Array.from({ length: 2450 }, (_, i) => ({
      key: key(i),
      value: Value,
    }));
    const { arns } = await objects({ full: JSON.stringify({ data: entries }) });
    const { ARN: KvsARN } = await store({
      ImportSource: { SourceType: "S3", SourceARN: arns.full },
    });
    let { ETag: IfMatch, TotalSizeInBytes: size } =
      await keys.describeKeyValueStore({ KvsARN });
    const update = async (input: object) => {
      const answer = await keys.updateKeys({
        KvsARN,
        IfMatch,
        ...input,
      } as never);
      ({ ETag: IfMatch, TotalSizeInBytes: size } = answer);
      return size;
    };
    const max = 5 * MIB;
    for (let next = entries.length; max - size > 1031 + 7;) {
      const count = Math.min(50, Math.floor((max - size - 7) / 1031));
      const Puts = Array.from({ length: count }, () => ({
        Key: key(next++),
        Value,
      }));
      await update({ Puts });
    }
    const limit = "Maximum size of an individual key value store";
    const last = (extra: number) => ({
      Key: "last",
      Value: "v".repeat(max - size - 4 + extra),
    });
    await exceeds(update({ Puts: [last(1)] }), limit);
    await exceeds(keys.putKey({ KvsARN, IfMatch, ...last(1) }), limit);
    expect(await update({ Puts: [last(0)] })).toBe(max);
    const swap = (from: number, extra = "") => ({
      Puts: [{ Key: "swapped".slice(0, 6) + from + extra, Value }],
      Deletes: [{ Key: key(from) }],
    });
    expect(await update(swap(0))).toBe(max);
    await exceeds(update(swap(1, "x")), limit);
    await update({ Deletes: [{ Key: key(2) }] });
    await update({ Puts: [{ Key: "x", Value: "" }] });
    expect((await keys.getKey({ KvsARN, Key: key(1) })).Value).toBe(Value);
  },
);
