import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError, expectLeftOut } from "../../../helpers.ts";
import {
  client,
  describe,
  failure,
  keys,
  listed,
  missingMember,
  name,
  resources,
  settled,
  violates,
} from "../kv-helpers.ts";

const MIB = 1024 * 1024;
const data = (...entries: unknown[]) => JSON.stringify({ data: entries });
const bodies = {
  good: data({ key: "a", value: "1" }, { key: "b", value: "" }),
  wide: data({ key: "é".repeat(512), value: "é".repeat(1024) }),
  largest: data({ key: "a", value: "1" }).padEnd(5 * MIB),
  tooLarge: data({ key: "a", value: "1" }).padEnd(5 * MIB + 1),
  longKey: data({ key: "a", value: "1" }, { key: "k".repeat(513), value: "" }),
  longValue: data(
    { key: "a", value: "1" },
    { key: "b", value: "v".repeat(1025) },
  ),
  duplicate: data({ key: "a", value: "1" }, { key: "a", value: "2" }),
  empty: data(),
  blank: "",
  truncated: '{"data":[{"key":"a","value":"1"},',
  noData: "{}",
  noValue: data({ key: "a" }),
  numberValue: data({ key: "a", value: 1 }),
  emptyKey: data({ key: "", value: "1" }),
  extraMember: data({ key: "a", value: "1", extra: true }),
  wideEmoji: data({ key: "😀".repeat(256), value: "😀".repeat(512) }),
  longKeyEmoji: data({ key: "😀".repeat(257), value: "" }),
  longValueEmoji: data({ key: "a", value: "😀".repeat(513) }),
  spaceKey: data({ key: " ", value: "1" }),
  invalidUtf8: Buffer.concat([
    Buffer.from('{"data":[{"key":"a","value":"'),
    Buffer.from([0xff]),
    Buffer.from('"}]}'),
  ]),
  removed: data({ key: "a", value: "1" }),
};
const { create, store, objects } = resources();
let uploaded: ReturnType<typeof objects<keyof typeof bodies>> | undefined;
/** Uploads the bodies for the first test that needs them. */
const uploads = () => (uploaded ??= objects(bodies));
const from = async (key: keyof typeof bodies) => ({
  ImportSource: {
    SourceType: "S3" as const,
    SourceARN: (await uploads()).arns[key],
  },
});
const pairsOf = async (KvsARN: string) =>
  Object.fromEntries(
    (await keys.listKeys({ KvsARN })).Items.map(({ Key, Value }) => [
      Key,
      Value,
    ]),
  );
const refused = async (
  call: Promise<unknown>,
  message: string,
  code = "InvalidArgument",
) =>
  expectError(await failure(call), AwsInvalidInputError, {
    code,
    status: 400,
    message,
  });
const reason =
  "The format of the provided data source isn't valid. Verify the format and try again. For more information, see https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/kvs-with-functions-create-s3-kvp.html.";

test.concurrent(
  "An import copies the pairs of an S3 object of up to 5 MiB, with keys of 512 and values of 1,024 UTF-16 code units",
  { tags: ["cost"] },
  async () => {
    const [good, wide, largest] = await Promise.all([
      from("good").then(store),
      from("wide").then(store),
      from("largest").then(store),
    ]);
    expect(await pairsOf(good.ARN)).toEqual({ a: "1", b: "" });
    expect(await pairsOf(wide.ARN)).toEqual({
      ["é".repeat(512)]: "é".repeat(1024),
    });
    expect(await pairsOf(largest.ARN)).toEqual({ a: "1" });
    const emoji = await from("wideEmoji").then(store);
    expect(await pairsOf(emoji.ARN)).toEqual({
      ["😀".repeat(256)]: "😀".repeat(512),
    });
  },
);

test.concurrent(
  "No store call returns the import source or the tags sent on create",
  { tags: ["cost"] },
  async () => {
    const Tags = { Items: [{ Key: "tag-key", Value: "tag-value" }] };
    const created = await create({ ...(await from("good")), Tags });
    const { Name } = created.KeyValueStore;
    const described = await settled(Name);
    const updated = await client.updateKeyValueStore({
      Name,
      Comment: "changed",
      IfMatch: described.ETag,
    });
    const { Id } = created.KeyValueStore;
    const pages = await Promise.all([listed(), listed({ Status: "READY" })]);
    const entries = pages.map((items) => items.find((item) => item.Id === Id));
    for (const entry of entries) expect(entry).toMatchObject({ Name, Id });
    expectLeftOut(
      { created, described, updated, entries },
      {
        Tags: undefined,
        ImportSource: undefined,
        SourceARN: (await uploads()).arns.good,
        SourceType: "S3",
        Key: "tag-key",
        Value: "tag-value",
      },
    );
  },
);

test.concurrent(
  "Create refuses an unreadable, oversized or malformed source and leaves the name free",
  { tags: ["cost"] },
  async () => {
    const Name = name();
    const make = (SourceARN: string) =>
      create({ Name, ImportSource: { SourceType: "S3", SourceARN } });
    const source = await uploads();
    const arn = source.arns.good;
    for (const missing of [arn + "-missing", `arn:aws:s3:::${name()}/a`])
      await refused(
        make(missing),
        "The parameter SourceARN is inaccessible or does not exist.",
      );
    for (const invalid of ["bogus", `arn:aws:s3:::${source.Bucket}`])
      await refused(make(invalid), "The parameter SourceARN is invalid.");
    await refused(
      make(source.arns.tooLarge),
      "The parameter ImportSource exceeds the allowed size for import.",
    );
    const format =
      "The parameter ImportSource does not satisfy the json schema constraints; {reason}";
    for (const key of [
      "duplicate",
      "empty",
      "blank",
      "truncated",
      "noData",
      "noValue",
      "numberValue",
      "emptyKey",
      "extraMember",
    ] as const)
      await refused(make(source.arns[key]), format);
    const members = [
      [{ SourceARN: arn }, missingMember("importSource.sourceType")],
      [{ SourceType: "S3" }, missingMember("importSource.sourceARN")],
      [
        { SourceType: "GCS", SourceARN: arn },
        violates(
          "Value 'GCS' at 'importSource.sourceType' failed to satisfy constraint: Member must satisfy enum value set: [S3]",
        ),
      ],
    ] as const;
    for (const [ImportSource, message] of members)
      await refused(
        create({ Name, ImportSource } as never),
        message,
        "MalformedXML",
      );
    const made = await store({ Name, ...(await from("good")) });
    expect(await pairsOf(made.ARN)).toEqual({ a: "1", b: "" });
  },
);

test.concurrent(
  "A source with an oversized key or value is accepted, then the store stays in IMPORT_FAILURE without pairs and keeps its name",
  { tags: ["cost"] },
  async () => {
    for (const key of ["longKey", "longValue"] as const) {
      const { ARN, Name, ETag } = await store({
        ...(await from(key)),
        Comment: "a",
        Tags: { Items: [{ Key: "a", Value: "1" }] },
      });
      const { KeyValueStore } = await describe(Name);
      expect(KeyValueStore.Status).toBe("IMPORT_FAILURE");
      const contents = await keys.describeKeyValueStore({ KvsARN: ARN });
      expect(contents).toMatchObject({
        Status: "IMPORT_FAILURE",
        FailureReason: reason,
        ItemCount: 0,
      });
      expectError(
        await failure(create({ Name, ...(await from("good")) })),
        AwsAlreadyExistsError,
        { code: "EntityAlreadyExists", status: 409, message: "UnknownError" },
      );
      const { Tags } = await client.listTagsForResource({ Resource: ARN });
      expect(Tags.Items).toEqual([{ Key: "a", Value: "1" }]);
      const updated = await client.updateKeyValueStore({
        Name,
        Comment: "b",
        IfMatch: ETag,
      });
      expect(updated.KeyValueStore.Status).toBe("IMPORT_FAILURE");
      const failed = await listed({ Status: "IMPORT_FAILURE" });
      expect(failed.map((item) => item.Id)).toContain(KeyValueStore.Id);
      await client.deleteKeyValueStore({ Name, IfMatch: updated.ETag });
      const replacement = await store({ Name, ...(await from("good")) });
      expect(await pairsOf(replacement.ARN)).toEqual({ a: "1", b: "" });
    }
  },
);

test.concurrent(
  "Removing the source object right after create makes the import fail, and removing it after READY keeps the pairs",
  { tags: ["cost"] },
  async () => {
    const kept = await from("removed").then(store);
    const { KeyValueStore } = await create(await from("removed"));
    await (await uploads()).remove("removed");
    const { Name } = KeyValueStore;
    expect((await settled(Name)).KeyValueStore.Status).toBe("IMPORT_FAILURE");
    expect(await pairsOf(kept.ARN)).toEqual({ a: "1" });
  },
);

test.concurrent(
  "An import counts emoji as two code units, refuses a key of only whitespace, and replaces bytes that aren't UTF-8",
  { tags: ["cost"] },
  async () => {
    const statuses = await Promise.all(
      (["longKeyEmoji", "longValueEmoji", "spaceKey"] as const).map(
        async (key) => {
          const { Name } = await from(key).then(store);
          return (await describe(Name)).KeyValueStore.Status;
        },
      ),
    );
    expect(statuses).toEqual(Array(3).fill("IMPORT_FAILURE"));
    const { ARN } = await from("invalidUtf8").then(store);
    expect(await pairsOf(ARN)).toEqual({ a: "\ufffd" });
  },
);
