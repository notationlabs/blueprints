import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  type CreateKeyValueStoreInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError, expectLeftOut } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  destroyFunction,
  failure,
  importBucket,
  importFile,
  invalidArgument,
  malformed,
  readingFunction,
  runFunction,
  stores,
  waitReady,
  withoutMetadata,
} from "./helpers.ts";

const store = stores();
const bucket = importBucket();

test("a store created with ImportSource has the key-value pairs of the S3 object, which a function associated with the store reads", async () => {
  const SourceARN = await bucket.put(
    "seed.json",
    importFile({ a: "imported", b: "other" }),
  );
  const created = await store({
    ImportSource: { SourceType: "S3", SourceARN },
  });
  const { answer, seconds } = await waitReady(created.KeyValueStore.Name);
  console.log(`The imported store became READY after ${seconds} seconds.`);
  expect(answer.KeyValueStore.Status).toBe("READY");
  const fn = await readingFunction(created.KeyValueStore.ARN, "a");
  try {
    const result = await runFunction(fn.Name, fn.ETag);
    expect(result.FunctionErrorMessage).toBe("");
    expect(JSON.parse(result.FunctionOutput!).response.statusDescription).toBe(
      "imported",
    );
  } finally {
    await destroyFunction(fn.Name);
  }
});

test("no call answers the ImportSource that the store was created with", async () => {
  const SourceARN = await bucket.put("unread.json", importFile({ a: "1" }));
  const ImportSource = { SourceType: "S3", SourceARN } as const;
  const created = await store({ ImportSource });
  const { Name } = created.KeyValueStore;
  const { answer: read } = await waitReady(Name);
  const updated = await cloudfront.updateKeyValueStore({
    Name,
    IfMatch: read.ETag,
    Comment: "updated",
  });
  let listed = await cloudfront.listKeyValueStores({});
  while (!listed.KeyValueStoreList!.Items?.some((item) => item.Name === Name)) {
    const Marker = listed.KeyValueStoreList!.NextMarker;
    if (!Marker) throw new Error(`ListKeyValueStores did not return ${Name}`);
    listed = await cloudfront.listKeyValueStores({ Marker });
  }
  expectLeftOut(
    {
      CreateKeyValueStore: withoutMetadata(created),
      DescribeKeyValueStore: withoutMetadata(read),
      UpdateKeyValueStore: withoutMetadata(updated),
      ListKeyValueStores: withoutMetadata(listed),
    },
    { ImportSource, SourceARN, SourceType: "S3" },
  );
});

test("CreateKeyValueStore is refused with InvalidArgument 400 when the object isn't in the import format, has duplicate keys or is larger than 5 MB, when no object has the SourceARN, or when the SourceARN isn't an ARN", async () => {
  const data = Array.from({ length: 5300 }, (_, i) => ({
    key: `k${i}`,
    value: "v".repeat(1000),
  }));
  const cases: [string, string][] = [
    [
      await bucket.put("invalid.json", "not json"),
      "The parameter ImportSource does not satisfy the json schema constraints; Source file is invalid. Check the specifications of the datasource file {details}",
    ],
    [
      await bucket.put(
        "duplicates.json",
        JSON.stringify({
          data: [
            { key: "a", value: "1" },
            { key: "a", value: "2" },
          ],
        }),
      ),
      "The parameter ImportSource does not satisfy the json schema constraints; Source has duplicate keys {details}",
    ],
    [
      await bucket.put("large.json", JSON.stringify({ data })),
      "The parameter ImportSource exceeds the allowed size for import.",
    ],
    [
      bucket.arn("missing.json"),
      "The parameter SourceARN is inaccessible or does not exist.",
    ],
    [
      `arn:aws:s3:::${name("kvs-no-bucket")}/seed.json`,
      "The parameter SourceARN is inaccessible or does not exist.",
    ],
    ["not-an-arn", "The parameter SourceARN is invalid."],
  ];
  for (const [SourceARN, message] of cases) {
    const Name = name("kvs");
    store.track(Name);
    expectError(
      await failure(
        cloudfront.createKeyValueStore({
          Name,
          ImportSource: { SourceType: "S3", SourceARN },
        }),
      ),
      AwsInvalidInputError,
      { ...invalidArgument, message },
    );
  }
});

test("CreateKeyValueStore with an ImportSource without SourceType or SourceARN, or with a SourceType other than S3, is refused with MalformedXML 400", async () => {
  const SourceARN = await bucket.put("valid.json", importFile({ a: "1" }));
  const cases: [unknown, string][] = [
    [
      { SourceARN },
      "1 validation error detected: Value null at 'importSource.sourceType' failed to satisfy constraint: Member must not be null",
    ],
    [
      { SourceType: "S3" },
      "1 validation error detected: Value null at 'importSource.sourceARN' failed to satisfy constraint: Member must not be null",
    ],
    [
      { SourceType: "HTTP", SourceARN },
      "1 validation error detected: Value 'HTTP' at 'importSource.sourceType' failed to satisfy constraint: Member must satisfy enum value set: [S3]",
    ],
  ];
  for (const [ImportSource, message] of cases) {
    const Name = name("kvs");
    store.track(Name);
    const error = await failure(
      cloudfront.createKeyValueStore({
        Name,
        ImportSource: ImportSource as CreateKeyValueStoreInput["ImportSource"],
      }),
    );
    expectError(error, AwsInvalidInputError, malformed);
    expect(error.message).toBe(message);
  }
});

test(
  "CreateKeyValueStore accepts a 5242880-byte S3 object and refuses one extra byte of JSON whitespace with InvalidArgument 400",
  { tags: ["cost"] },
  async () => {
    const body = importFile({ a: "1" }).padEnd(5 * 1024 * 1024);
    const create = async (key: string, content: string) =>
      store({
        ImportSource: {
          SourceType: "S3",
          SourceARN: await bucket.put(key, content),
        },
      });
    const { KeyValueStore } = await create("limit.json", body);
    expect(
      (await waitReady(KeyValueStore.Name)).answer.KeyValueStore.Status,
    ).toBe("READY");
    expectError(
      await failure(create("over.json", body + " ")),
      AwsInvalidInputError,
      {
        ...invalidArgument,
        message:
          "The parameter ImportSource exceeds the allowed size for import.",
      },
    );
  },
);
