import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, functions, name, roles } from "../helpers.ts";

// The tests' user may not create an S3 bucket, so these tests prove only the
// refusals of a bucket that doesn't exist.
const role = roles();
const createFunction = functions();

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "InvalidParameterValueException",
  status: 400,
  message,
});

test("CreateFunction refuses code in a bucket that doesn't exist with InvalidParameterValueException (400) that gives S3's NoSuchBucket, from GetObject, or from GetObjectVersion when S3ObjectVersion is given", async () => {
  const Role = await role("s3-missing");
  const refusal = (Code: object) =>
    failure(createFunction("s3-missing", Role, { Code }));
  const noSuchBucket = (call: string) =>
    invalid(
      `Error occurred while ${call}. S3 Error Code: NoSuchBucket. S3 Error Message: The specified bucket does not exist`,
    );
  const S3Bucket = name("missing");
  expectError(
    await refusal({ S3Bucket, S3Key: "code.zip" }),
    AwsInvalidInputError,
    noSuchBucket("GetObject"),
  );
  expectError(
    await refusal({ S3Bucket, S3Key: "code.zip", S3ObjectStorageMode: "COPY" }),
    AwsInvalidInputError,
    noSuchBucket("GetObject"),
  );
  expectError(
    await refusal({ S3Bucket, S3Key: "code.zip", S3ObjectVersion: "abc" }),
    AwsInvalidInputError,
    noSuchBucket("GetObjectVersion"),
  );
});

test("CreateFunction with S3ObjectStorageMode REFERENCE refuses code in a bucket that doesn't exist with InvalidParameterValueException (400) 'The specified S3 object does not exist: s3://<bucket>/<key>. ...'", async () => {
  const Role = await role("s3-reference");
  const S3Bucket = name("missing");
  const error = await failure(
    createFunction("s3-reference", Role, {
      Code: { S3Bucket, S3Key: "code.zip", S3ObjectStorageMode: "REFERENCE" },
    }),
  );
  expectError(
    error,
    AwsInvalidInputError,
    invalid(
      "The specified S3 object does not exist: s3://{bucket}/{key}. Verify the object exists in the bucket.",
    ),
  );
  expect(error.message).toContain(`s3://${S3Bucket}/code.zip.`);
});
