import { expect, test } from "vitest";
import { AwsAlreadyExistsError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, failure, stores, withoutMetadata } from "./helpers.ts";

const store = stores();

test("CreateKeyValueStore with the name of an existing store is refused with EntityAlreadyExists 409, whether or not its other fields match, and the store is unchanged", async () => {
  const created = await store({ Comment: "first" });
  const { Name } = created.KeyValueStore;
  const before = withoutMetadata(
    await cloudfront.describeKeyValueStore({ Name }),
  );
  for (const Comment of ["first", "second"]) {
    expectError(
      await failure(cloudfront.createKeyValueStore({ Name, Comment })),
      AwsAlreadyExistsError,
      {
        kind: "already exists",
        code: "EntityAlreadyExists",
        status: 409,
        message: "UnknownError",
      },
    );
  }
  const after = withoutMetadata(
    await cloudfront.describeKeyValueStore({ Name }),
  );
  // The store may have become READY in the meantime, which changes its ETag
  // and LastModifiedTime.
  expect(after.KeyValueStore.Id).toBe(before.KeyValueStore.Id);
  expect(after.KeyValueStore.Comment).toBe("first");
});
