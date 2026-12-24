import { expect, test } from "vitest";
import {
  AwsNotFoundError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront-keyvaluestore/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  absentId,
  absentStore,
  client,
  describe,
  etagOf,
  failedPrecondition,
  failure,
  keys,
  pairs,
  put,
  resources,
  settled,
  unexpectedState,
  until,
  withSuffix,
} from "../helpers.ts";

const { create, store, objects } = resources();

const pairCalls = (KvsARN: string, IfMatch: string) => [
  () => keys.getKey({ KvsARN, Key: "a" }),
  () => keys.listKeys({ KvsARN }),
  () => keys.putKey({ KvsARN, Key: "a", Value: "1", IfMatch }),
  () => keys.deleteKey({ KvsARN, Key: "a", IfMatch }),
  () => keys.updateKeys({ KvsARN, IfMatch, Puts: [{ Key: "a", Value: "1" }] }),
];

test.concurrent(
  "Every call reports a store that never existed as not found, but a write with a malformed ETag is refused for the ETag first",
  { tags: ["cost"] },
  async () => {
    const { ARN, Name } = await store();
    const IfMatch = await etagOf(ARN);
    for (const absent of [absentId, Name]) {
      const KvsARN = withSuffix(ARN, absent);
      for (const call of pairCalls(KvsARN, IfMatch))
        expectError(await failure(call()), AwsNotFoundError, absentStore);
      const [, , ...writes] = pairCalls(KvsARN, "bogus");
      for (const write of writes)
        expectError(
          await failure(write()),
          AwsPreconditionError,
          failedPrecondition,
        );
      expectError(
        await failure(keys.describeKeyValueStore({ KvsARN })),
        AwsNotFoundError,
        absentStore,
      );
    }
  },
);

test.concurrent(
  "Once its store is deleted, a pair can't be read or written, and DescribeKeyValueStore answers ConflictException for at least a minute",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN, Name } = await store();
    const IfMatch = await put(KvsARN, { a: "1" });
    const { ETag } = await describe(Name);
    await client.deleteKeyValueStore({ Name, IfMatch: ETag });
    expectError(
      await failure(keys.describeKeyValueStore({ KvsARN })),
      AwsPreconditionError,
      unexpectedState,
    );
    for (const call of pairCalls(KvsARN, IfMatch))
      expectError(await failure(call()), AwsNotFoundError, absentStore);
    await new Promise((resolve) => setTimeout(resolve, 60_000));
    expectError(
      await failure(keys.describeKeyValueStore({ KvsARN })),
      AwsPreconditionError,
      unexpectedState,
    );
  },
);

test.concurrent(
  "While a large import runs, every call answers ConflictException",
  { tags: ["cost"] },
  async () => {
    const data = Array.from({ length: 4500 }, (_, i) => ({
      key: "k" + i,
      value: "v".repeat(1000),
    }));
    const IfMatch = await etagOf((await store()).ARN);
    const { arns } = await objects({ large: JSON.stringify({ data }) });
    const { KeyValueStore } = await create({
      ImportSource: { SourceType: "S3", SourceARN: arns.large },
    });
    const { ARN: KvsARN, Name } = KeyValueStore;
    // A store can also be absent from this API for a moment.
    await until(
      () => failure(keys.describeKeyValueStore({ KvsARN })),
      (error) => !(error instanceof AwsNotFoundError),
    );
    for (const call of [
      () => keys.describeKeyValueStore({ KvsARN }),
      ...pairCalls(KvsARN, IfMatch),
    ])
      expectError(await failure(call()), AwsPreconditionError, unexpectedState);
    expect((await describe(Name)).KeyValueStore.Status).toBe("PROVISIONING");
    await settled(Name);
    const { ItemCount } = await keys.describeKeyValueStore({ KvsARN });
    expect(ItemCount).toBe(data.length);
  },
);

test.concurrent(
  "The SDK refuses a KvsARN that isn't the ARN of a KeyValueStore, without a call",
  { tags: ["cost"] },
  async () => {
    for (const KvsARN of ["bogus", "arn:aws:s3:::bucket"])
      for (const call of [
        () => keys.describeKeyValueStore({ KvsARN }),
        ...pairCalls(KvsARN, "bogus"),
      ])
        await expect(call()).rejects.toMatchObject({
          message: expect.stringMatching(/valid (CloudFront Service )?ARN/),
          status: undefined,
        });
  },
);

test.concurrent(
  "A store whose import failed refuses every call on its pairs with ConflictException",
  { tags: ["cost"] },
  async () => {
    const { arns } = await objects({
      bad: JSON.stringify({ data: [{ key: "a", value: "v".repeat(1025) }] }),
    });
    const { ARN: KvsARN } = await store({
      ImportSource: { SourceType: "S3", SourceARN: arns.bad },
    });
    const { ETag, Status } = await keys.describeKeyValueStore({ KvsARN });
    expect(Status).toBe("IMPORT_FAILURE");
    for (const call of pairCalls(KvsARN, ETag))
      expectError(await failure(call()), AwsPreconditionError, unexpectedState);
  },
);

test.concurrent(
  "Pairs can be read and written once DescribeKeyValueStore by ARN is READY, while CloudFront still reports PROVISIONING, with or without an import",
  { tags: ["cost"] },
  async () => {
    const { arns } = await objects({
      small: JSON.stringify({ data: [{ key: "i", value: "imported" }] }),
    });
    const ImportSource = { SourceType: "S3" as const, SourceARN: arns.small };
    for (const [input, initial] of [
      [{}, {}],
      [{ ImportSource }, { i: "imported" }],
    ] as const) {
      const { ARN: KvsARN, Name } = (await create(input)).KeyValueStore;
      const { ETag: IfMatch } = (await until(
        () =>
          keys.describeKeyValueStore({ KvsARN }).catch((error: Error) => {
            // A new store can be missing or not ready.
            if (/NotFound|Precondition/.test(error.name)) return undefined;
            throw error;
          }),
        (read) => read?.Status === "READY",
        { interval: 250 },
      ))!;
      expect(await pairs(KvsARN)).toEqual(initial);
      await keys.putKey({ KvsARN, Key: "a", Value: "1", IfMatch });
      expect((await describe(Name)).KeyValueStore.Status).toBe("PROVISIONING");
      await settled(Name);
      expect(await pairs(KvsARN)).toEqual({ ...initial, a: "1" });
    }
  },
);
