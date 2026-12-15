import { expect, test } from "vitest";
import { CloudFront } from "../../../../blueprints/aws/cloudfront/index.ts";
import { retryThrottled } from "../function/helpers.ts";
import { credentials } from "../helpers.ts";
import { connectionFunctions } from "./helpers.ts";

const create = connectionFunctions();

test("DescribeConnectionFunction from eu-west-2 reads the connection function created from us-east-1", async () => {
  const { ConnectionFunctionSummary, ETag } = await create();
  const client = new CloudFront({ region: "eu-west-2", credentials });
  const described = await retryThrottled(() =>
    client.describeConnectionFunction({
      Identifier: ConnectionFunctionSummary.Id,
      Stage: "DEVELOPMENT",
    }),
  );

  expect(described.ConnectionFunctionSummary).toMatchObject({
    Id: ConnectionFunctionSummary.Id,
    ConnectionFunctionArn: ConnectionFunctionSummary.ConnectionFunctionArn,
  });
  expect(described.ETag).toBe(ETag);
});
