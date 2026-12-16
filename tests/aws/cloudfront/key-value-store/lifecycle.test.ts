import { expect, test } from "vitest";
import {
  AwsNotFoundError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  entityNotFound,
  failure,
  FIRST_ETAG,
  stores,
  waitReady,
  withoutMetadata,
} from "./helpers.ts";

const store = stores();

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

test("CreateKeyValueStore answers the store with Status PROVISIONING, a UUID Id, its ARN, its Location and the ETag ETVPDKIKX0DER, and without Comment when none was sent, and DescribeKeyValueStore answers the same", async () => {
  const created = withoutMetadata(await store());
  const { Name, Id, ARN } = created.KeyValueStore;
  expect(Id).toMatch(UUID);
  expect(ARN).toMatch(
    new RegExp(`^arn:aws:cloudfront::\\d{12}:key-value-store/${Id}$`),
  );
  expect(created).toEqual({
    KeyValueStore: {
      Name,
      Id,
      ARN,
      Status: "PROVISIONING",
      LastModifiedTime: expect.any(Date),
    },
    ETag: FIRST_ETAG,
    Location: `https://cloudfront.amazonaws.com/2020-05-31/key-value-store/${ARN}`,
  });
  const read = withoutMetadata(
    await cloudfront.describeKeyValueStore({ Name }),
  );
  expect(read).toEqual({
    KeyValueStore: {
      Name,
      Id,
      ARN,
      Status: "PROVISIONING",
      LastModifiedTime: expect.any(Date),
    },
    ETag: FIRST_ETAG,
  });
});

test("the store becomes READY without a call, which changes its ETag and LastModifiedTime, so that the ETag that CreateKeyValueStore answered is refused with PreconditionFailed", async () => {
  const created = await store({ Comment: "ready" });
  const { Name, Id, ARN, LastModifiedTime } = created.KeyValueStore;
  const { answer, seconds } = await waitReady(Name);
  console.log(`The store became READY after ${seconds} seconds.`);
  expect(answer.KeyValueStore).toEqual({
    Name,
    Id,
    ARN,
    Comment: "ready",
    Status: "READY",
    LastModifiedTime: expect.any(Date),
  });
  expect(answer.KeyValueStore.LastModifiedTime.getTime()).toBeGreaterThan(
    LastModifiedTime.getTime(),
  );
  expect(answer.ETag).not.toBe(created.ETag);
  expectError(
    await failure(
      cloudfront.updateKeyValueStore({
        Name,
        IfMatch: created.ETag,
        Comment: "stale",
      }),
    ),
    AwsPreconditionError,
    { kind: "refused", code: "PreconditionFailed", status: 412 },
  );
  expect(
    withoutMetadata(await cloudfront.describeKeyValueStore({ Name })),
  ).toEqual(withoutMetadata(answer));
});

test("UpdateKeyValueStore sets Comment and answers it with a new ETag and LastModifiedTime, keeps Name, Id and Arn, and Comment '' leaves an empty Comment that the reads return", async () => {
  const created = await store({ Comment: "first" });
  const { Name, Id, ARN } = created.KeyValueStore;
  const { answer: ready } = await waitReady(Name);

  const updated = withoutMetadata(
    await cloudfront.updateKeyValueStore({
      Name,
      IfMatch: ready.ETag,
      Comment: "second",
    }),
  );
  expect(updated).toEqual({
    KeyValueStore: {
      Name,
      Id,
      ARN,
      Comment: "second",
      Status: "READY",
      LastModifiedTime: expect.any(Date),
    },
    ETag: expect.any(String),
  });
  expect(updated.ETag).not.toBe(ready.ETag);
  expect(updated.KeyValueStore.LastModifiedTime.getTime()).toBeGreaterThan(
    ready.KeyValueStore.LastModifiedTime.getTime(),
  );
  // The reads can answer a LastModifiedTime some milliseconds after the one
  // that UpdateKeyValueStore answered.
  const readUpdated = withoutMetadata(
    await cloudfront.describeKeyValueStore({ Name }),
  );
  expect(readUpdated).toEqual({
    ...updated,
    KeyValueStore: {
      ...updated.KeyValueStore,
      LastModifiedTime: expect.any(Date),
    },
  });
  expect(
    readUpdated.KeyValueStore.LastModifiedTime.getTime(),
  ).toBeGreaterThanOrEqual(updated.KeyValueStore.LastModifiedTime.getTime());

  const cleared = withoutMetadata(
    await cloudfront.updateKeyValueStore({
      Name,
      IfMatch: updated.ETag,
      Comment: "",
    }),
  );
  expect(cleared.KeyValueStore).toEqual({
    ...updated.KeyValueStore,
    Comment: "",
    LastModifiedTime: expect.any(Date),
  });
  expect(cleared.ETag).not.toBe(updated.ETag);
  expect(
    withoutMetadata(await cloudfront.describeKeyValueStore({ Name })),
  ).toEqual({
    ...cleared,
    KeyValueStore: {
      ...cleared.KeyValueStore,
      LastModifiedTime: expect.any(Date),
    },
  });
});

test("UpdateKeyValueStore and DeleteKeyValueStore accept a store that is still PROVISIONING", async () => {
  const created = await store();
  const { Name } = created.KeyValueStore;
  const updated = await cloudfront.updateKeyValueStore({
    Name,
    IfMatch: created.ETag,
    Comment: "while provisioning",
  });
  expect(updated.KeyValueStore.Status).toBe("PROVISIONING");
  expect(updated.KeyValueStore.Comment).toBe("while provisioning");
  const read = await cloudfront.describeKeyValueStore({ Name });
  expect(read.KeyValueStore.Status).toBe("PROVISIONING");
  await cloudfront.deleteKeyValueStore({ Name, IfMatch: read.ETag });
  expectError(
    await failure(cloudfront.describeKeyValueStore({ Name })),
    AwsNotFoundError,
    entityNotFound,
  );
});

test("DeleteKeyValueStore deletes the store, after which DescribeKeyValueStore is refused with EntityNotFound and a new store can take the name at once, with a new Id", async () => {
  const Name = name("kvs");
  const first = await store({ Name });
  const { answer } = await waitReady(Name);
  const deleted = await cloudfront.deleteKeyValueStore({
    Name,
    IfMatch: answer.ETag,
  });
  expect(withoutMetadata(deleted)).toEqual({});
  expectError(
    await failure(cloudfront.describeKeyValueStore({ Name })),
    AwsNotFoundError,
    entityNotFound,
  );
  const second = await store({ Name });
  expect(second.KeyValueStore.Name).toBe(Name);
  expect(second.KeyValueStore.Id).not.toBe(first.KeyValueStore.Id);
  expect(second.ETag).toBe(FIRST_ETAG);
});
