import { expect, test } from "vitest";
import { lambda, withoutMetadata } from "../helpers.ts";
import { accountId, resources } from "./helpers.ts";

const { createFunction } = resources();

test("AddPermission for s3.amazonaws.com with SourceArn and SourceAccount answers the statement with Principal {Service}, the function's ARN as Resource, and conditions StringEquals AWS:SourceAccount and ArnLike AWS:SourceArn; GetPolicy reads it at once with a RevisionId", async () => {
  const account = await accountId();
  const { FunctionName, FunctionArn } = await createFunction("perm-s3");
  const SourceArn = "arn:aws:s3:::bp-perm-some-bucket";

  const output = withoutMetadata(
    await lambda.addPermission({
      FunctionName: FunctionName!,
      StatementId: "s3",
      Action: "lambda:InvokeFunction",
      Principal: "s3.amazonaws.com",
      SourceArn,
      SourceAccount: account,
    }),
  );
  expect(Object.keys(output)).toEqual(["Statement"]);
  const statement = {
    Sid: "s3",
    Effect: "Allow",
    Principal: { Service: "s3.amazonaws.com" },
    Action: "lambda:InvokeFunction",
    Resource: FunctionArn,
    Condition: {
      StringEquals: { "AWS:SourceAccount": account },
      ArnLike: { "AWS:SourceArn": SourceArn },
    },
  };
  // The answer is a JSON string with the keys in this order.
  expect(output.Statement).toBe(JSON.stringify(statement));

  const read = withoutMetadata(
    await lambda.getPolicy({ FunctionName: FunctionName! }),
  );
  expect(Object.keys(read).sort()).toEqual(["Policy", "RevisionId"]);
  expect(read.Policy).toBe(
    JSON.stringify({
      Version: "2012-10-17",
      Id: "default",
      Statement: [statement],
    }),
  );
  expect(read.RevisionId).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
  );
});
