import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  destroyFunction,
  failure,
  readingFunction,
  stores,
  waitReady,
  withoutMetadata,
} from "./helpers.ts";

const store = stores();

test("DeleteKeyValueStore of a store that a function is associated with is refused with CannotDeleteEntityWhileInUse 409, and the store is kept", async () => {
  const created = await store();
  const { Name, ARN } = created.KeyValueStore;
  await waitReady(Name);
  const fn = await readingFunction(ARN);
  try {
    const before = withoutMetadata(
      await cloudfront.describeKeyValueStore({ Name }),
    );
    expectError(
      await failure(
        cloudfront.deleteKeyValueStore({ Name, IfMatch: before.ETag }),
      ),
      AwsPreconditionError,
      {
        kind: "refused",
        code: "CannotDeleteEntityWhileInUse",
        status: 409,
        message: `Cannot delete KeyValueStore ${Name} because it is associated with a function`,
      },
    );
    expect(
      withoutMetadata(await cloudfront.describeKeyValueStore({ Name })),
    ).toEqual(before);
  } finally {
    await destroyFunction(fn.Name);
  }
  const { ETag } = await cloudfront.describeKeyValueStore({ Name });
  await cloudfront.deleteKeyValueStore({ Name, IfMatch: ETag });
});

test("a function can't be associated with a store until the store is READY", async () => {
  const created = await store();
  const { Name, ARN } = created.KeyValueStore;
  let refused: { name?: string; message?: string } | undefined;
  try {
    const fn = await readingFunction(ARN);
    await destroyFunction(fn.Name);
  } catch (error) {
    refused = error as { name?: string; message?: string };
  }
  // The store must still have been PROVISIONING for the test to show the
  // refusal.
  expect(refused?.name).toBe("InvalidArgument");
  expect(refused?.message).toBe(
    `The parameter KeyValueStoreAssociationArn is invalid; ${ARN} cannot be associated before the resource is provisioned.`,
  );
  await waitReady(Name);
  const fn = await readingFunction(ARN);
  await destroyFunction(fn.Name);
});
