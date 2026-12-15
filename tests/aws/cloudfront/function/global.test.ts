import { expect, test } from "vitest";
import { CloudFront } from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials } from "../helpers.ts";
import { functions, retryThrottled } from "./helpers.ts";

const create = functions();

test("DescribeFunction from eu-west-2 reads the function created from us-east-1", async () => {
  const { FunctionSummary, ETag } = await create();
  const client = new CloudFront({ region: "eu-west-2", credentials });
  const described = await retryThrottled(() =>
    client.describeFunction({
      Name: FunctionSummary.Name,
      Stage: "DEVELOPMENT",
    }),
  );

  expect(described.FunctionSummary.FunctionMetadata.FunctionARN).toBe(
    FunctionSummary.FunctionMetadata.FunctionARN,
  );
  expect(described.ETag).toBe(ETag);
});
