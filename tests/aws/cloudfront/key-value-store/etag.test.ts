import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  failure,
  malformed,
  stores,
  waitReady,
  withoutMetadata,
} from "./helpers.ts";

const store = stores();

test("UpdateKeyValueStore and DeleteKeyValueStore without IfMatch are refused with MalformedXML, with a value that isn't an ETag with InvalidIfMatchVersion, and with an earlier ETag with PreconditionFailed, and the store is unchanged", async () => {
  const created = await store({ Comment: "first" });
  const { Name } = created.KeyValueStore;
  const { answer: ready } = await waitReady(Name);
  const updated = await cloudfront.updateKeyValueStore({
    Name,
    IfMatch: ready.ETag,
    Comment: "second",
  });
  const before = withoutMetadata(
    await cloudfront.describeKeyValueStore({ Name }),
  );

  const missing = [
    () => cloudfront.updateKeyValueStore({ Name, Comment: "third" } as never),
    () => cloudfront.deleteKeyValueStore({ Name } as never),
  ];
  for (const call of missing) {
    expectError(await failure(call()), AwsInvalidInputError, {
      ...malformed,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    });
  }
  const invalid = {
    kind: "invalid input",
    code: "InvalidIfMatchVersion",
    status: 400,
    message: "The If-Match version is missing or not valid for the resource.",
  };
  for (const IfMatch of ["not-an-etag", ""]) {
    expectError(
      await failure(
        cloudfront.updateKeyValueStore({ Name, IfMatch, Comment: "third" }),
      ),
      AwsInvalidInputError,
      invalid,
    );
    expectError(
      await failure(cloudfront.deleteKeyValueStore({ Name, IfMatch })),
      AwsInvalidInputError,
      invalid,
    );
  }
  const precondition = {
    kind: "refused",
    code: "PreconditionFailed",
    status: 412,
    message:
      "The request failed because it didn't meet the preconditions in one or more request-header fields.",
  };
  expectError(
    await failure(
      cloudfront.updateKeyValueStore({
        Name,
        IfMatch: ready.ETag,
        Comment: "third",
      }),
    ),
    AwsPreconditionError,
    precondition,
  );
  expectError(
    await failure(
      cloudfront.deleteKeyValueStore({ Name, IfMatch: ready.ETag }),
    ),
    AwsPreconditionError,
    precondition,
  );
  expect(
    withoutMetadata(await cloudfront.describeKeyValueStore({ Name })),
  ).toEqual(before);
  await cloudfront.deleteKeyValueStore({ Name, IfMatch: updated.ETag });
});
