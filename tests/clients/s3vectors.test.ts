import { expectTypeOf, test } from "vitest";
import type {
  CreateIndexInput,
  CreateVectorBucketInput,
  GetIndexInput,
  GetIndexOutput,
  PutVectorBucketLoggingInput,
  QueryVectorsInput,
  UpdateMetadataConfigurationInput,
} from "../../blueprints/aws/s3vectors/index.ts";

const byArn = { indexArn: "arn" };
const byName = { vectorBucketName: "bucket", indexName: "index" };

test("clearing logging takes an empty status and enabling it requires all destination fields", () => {
  type Status = PutVectorBucketLoggingInput["vectorBucketLoggingStatus"];
  const destination = { targetBucket: "logs", targetPrefix: "" };
  const partitionedPrefix = { partitionDateSource: "EventTime" } as const;
  expectTypeOf({}).toExtend<Status>();
  expectTypeOf({ loggingEnabled: destination }).not.toExtend<Status>();
  expectTypeOf({
    loggingEnabled: {
      ...destination,
      targetObjectKeyFormat: { partitionedPrefix },
    },
  }).toExtend<Status>();
  expectTypeOf({
    loggingEnabled: {
      ...destination,
      targetObjectKeyFormat: { simplePrefix: {} },
    },
  }).not.toExtend<Status>();
  expectTypeOf({
    vectorBucketName: "books",
  }).not.toExtend<PutVectorBucketLoggingInput>();
});

test("index inputs accept an ARN or a name pair, even when a variable supplies the address", () => {
  const combined = { ...byArn, ...byName };
  expectTypeOf(byArn).toExtend<GetIndexInput>();
  expectTypeOf(byName).toExtend<GetIndexInput>();
  expectTypeOf(combined).not.toExtend<GetIndexInput>();
  expectTypeOf({ indexName: "index" }).not.toExtend<GetIndexInput>();
  expectTypeOf({
    ...byArn,
    vectorBucketName: "bucket",
  }).not.toExtend<GetIndexInput>();
});

test("a metadata update chooses its address and its change independently", () => {
  const change = { textSearchConfigurations: [{ metadataKey: "text" }] };
  const both = { ...byArn, add: change, delete: change };
  expectTypeOf({
    ...byName,
    add: change,
  }).toExtend<UpdateMetadataConfigurationInput>();
  expectTypeOf({
    ...byArn,
    delete: change,
  }).toExtend<UpdateMetadataConfigurationInput>();
  expectTypeOf(both).not.toExtend<UpdateMetadataConfigurationInput>();
  expectTypeOf(byName).not.toExtend<UpdateMetadataConfigurationInput>();
  expectTypeOf({
    ...byName,
    add: {},
  }).not.toExtend<UpdateMetadataConfigurationInput>();
});

test("a hybrid query accepts both search inputs and still needs a complete address", () => {
  const queryVector = { float32: [1, 0] };
  const queryTexts = [{ metadataKey: "title", text: "orchard" }];
  const hybrid = { queryVector, queryTexts, topK: 1 };
  expectTypeOf({ ...byName, ...hybrid }).toExtend<QueryVectorsInput>();
  expectTypeOf({ ...byArn, ...hybrid }).toExtend<QueryVectorsInput>();
  expectTypeOf({ ...byArn, topK: 1 }).not.toExtend<QueryVectorsInput>();
  expectTypeOf(hybrid).not.toExtend<QueryVectorsInput>();
  expectTypeOf({
    ...byName,
    ...byArn,
    ...hybrid,
  }).not.toExtend<QueryVectorsInput>();
});

test("encryption defaults to AES256 inside the configuration and only KMS takes a key", () => {
  type Encryption = NonNullable<CreateIndexInput["encryptionConfiguration"]>;
  expectTypeOf<Encryption>().toEqualTypeOf<
    NonNullable<CreateVectorBucketInput["encryptionConfiguration"]>
  >();
  expectTypeOf({}).toExtend<Encryption>();
  const kms = { sseType: "aws:kms" } as const;
  const key = { kmsKeyArn: "arn" };
  expectTypeOf({ ...kms, ...key }).toExtend<Encryption>();
  expectTypeOf(kms).not.toExtend<Encryption>();
  expectTypeOf(key).not.toExtend<Encryption>();
  expectTypeOf({
    ...key,
    sseType: "AES256",
  } as const).not.toExtend<Encryption>();
  type Stored = GetIndexOutput["index"]["encryptionConfiguration"];
  expectTypeOf<
    Extract<Stored, typeof kms>["kmsKeyArn"]
  >().toEqualTypeOf<string>();
  expectTypeOf<Extract<Stored, { sseType: "AES256" }>>().not.toHaveProperty(
    "kmsKeyArn",
  );
});
