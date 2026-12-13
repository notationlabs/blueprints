import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront as kvs,
  stores,
  waitReady,
} from "../key-value-store/helpers.ts";
import {
  ALLOW,
  bytes,
  cloudfront,
  config,
  connectionFunctions,
  failure,
  withoutMetadata,
} from "./helpers.ts";

// Vitest runs the afterAll hooks in reverse order: the functions are deleted
// before the stores that they use.
const store = stores();
const fn = connectionFunctions();

/** A new key value store, once it is READY, and returns its ARN. */
async function readyStore(): Promise<string> {
  const { KeyValueStore } = await store();
  await waitReady(KeyValueStore.Name);
  return KeyValueStore.ARN;
}

const associations = (...arns: string[]) => ({
  Quantity: arns.length,
  Items: arns.map((KeyValueStoreARN) => ({ KeyValueStoreARN })),
});

test("CreateConnectionFunction and UpdateConnectionFunction refuse two key value stores, and one that doesn't exist, with InvalidArgument", async () => {
  const [a, b] = [await readyStore(), await readyStore()];
  const missing = a.replace(/[^/]+$/, "00000000-0000-0000-0000-000000000000");
  const refusals = [
    [[a, b], "Invalid parameter received. KeyValueStoreAssociations"],
    [[missing], "Invalid parameter received. KeyValueStoreAssociationArn"],
  ] as const;

  const created = await fn();
  const { Id } = created.ConnectionFunctionSummary;
  const before = withoutMetadata(
    await cloudfront.describeConnectionFunction({ Identifier: Id }),
  );
  for (const [arns, message] of refusals) {
    const ConnectionFunctionConfig = {
      ...config(),
      KeyValueStoreAssociations: associations(...arns),
    };
    const entry = {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message,
    };
    const Name = name("cfn");
    expectError(
      await failure(
        cloudfront.createConnectionFunction({
          Name,
          ConnectionFunctionConfig,
          ConnectionFunctionCode: bytes(ALLOW),
        }),
      ),
      AwsInvalidInputError,
      entry,
    );
    expectError(
      await failure(
        cloudfront.describeConnectionFunction({ Identifier: Name }),
      ),
      AwsNotFoundError,
      { kind: "not found", code: "EntityNotFound", status: 404 },
    );
    expectError(
      await failure(
        cloudfront.updateConnectionFunction({
          Id,
          IfMatch: created.ETag,
          ConnectionFunctionConfig,
          ConnectionFunctionCode: bytes(ALLOW),
        }),
      ),
      AwsInvalidInputError,
      entry,
    );
  }
  expect(
    withoutMetadata(
      await cloudfront.describeConnectionFunction({ Identifier: Id }),
    ),
  ).toEqual(before);
});

test("UpdateConnectionFunction without KeyValueStoreAssociations, or with Quantity 0 and no Items, removes the key value store", async () => {
  const arn = await readyStore();
  const KeyValueStoreAssociations = associations(arn);
  const created = await fn({
    ConnectionFunctionConfig: { ...config(), KeyValueStoreAssociations },
  });
  const { Id } = created.ConnectionFunctionSummary;
  expect(
    created.ConnectionFunctionSummary.ConnectionFunctionConfig
      .KeyValueStoreAssociations,
  ).toEqual(KeyValueStoreAssociations);
  const read = async () =>
    (await cloudfront.describeConnectionFunction({ Identifier: Id }))
      .ConnectionFunctionSummary.ConnectionFunctionConfig;
  expect((await read()).KeyValueStoreAssociations).toEqual(
    KeyValueStoreAssociations,
  );

  let { ETag } = created;
  for (const removal of [{}, { KeyValueStoreAssociations: { Quantity: 0 } }]) {
    // Associate the store again, then remove it.
    const associated = await cloudfront.updateConnectionFunction({
      Id,
      IfMatch: ETag,
      ConnectionFunctionConfig: { ...config(), KeyValueStoreAssociations },
      ConnectionFunctionCode: bytes(ALLOW),
    });
    expect((await read()).KeyValueStoreAssociations).toEqual(
      KeyValueStoreAssociations,
    );
    const removed = await cloudfront.updateConnectionFunction({
      Id,
      IfMatch: associated.ETag,
      ConnectionFunctionConfig: { ...config(), ...removal },
      ConnectionFunctionCode: bytes(ALLOW),
    });
    expect(
      removed.ConnectionFunctionSummary.ConnectionFunctionConfig,
    ).not.toHaveProperty("KeyValueStoreAssociations");
    expect(await read()).not.toHaveProperty("KeyValueStoreAssociations");
    ETag = removed.ETag;
  }
});

test("DeleteKeyValueStore of a store that a connection function is associated with is refused with CannotDeleteEntityWhileInUse 409, and succeeds once the function leaves it out", async () => {
  const { KeyValueStore } = await store();
  const { Name, ARN } = KeyValueStore;
  await waitReady(Name);
  const created = await fn({
    ConnectionFunctionConfig: {
      ...config(),
      KeyValueStoreAssociations: associations(ARN),
    },
  });
  const before = withoutMetadata(await kvs.describeKeyValueStore({ Name }));
  expectError(
    await failure(kvs.deleteKeyValueStore({ Name, IfMatch: before.ETag })),
    AwsPreconditionError,
    {
      kind: "refused",
      code: "CannotDeleteEntityWhileInUse",
      status: 409,
      message: `Cannot delete KeyValueStore ${Name} because it is associated with a function`,
    },
  );
  expect(withoutMetadata(await kvs.describeKeyValueStore({ Name }))).toEqual(
    before,
  );
  await cloudfront.updateConnectionFunction({
    Id: created.ConnectionFunctionSummary.Id,
    IfMatch: created.ETag,
    ConnectionFunctionConfig: config(),
    ConnectionFunctionCode: bytes(ALLOW),
  });
  await kvs.deleteKeyValueStore({ Name, IfMatch: before.ETag });
});
