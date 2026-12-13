import { test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { distributions, minimalConfig } from "../distribution/helpers.ts";
import { failure, functions } from "./helpers.ts";

const fn = functions();
// Deletes a distribution that CloudFront accepts, which the test then fails.
const distribution = distributions();

test("CreateDistribution refuses a cache behavior that uses a function that was never published with InvalidArgument", async () => {
  const created = await fn();
  const { Name, FunctionMetadata } = created.FunctionSummary!;
  const { DefaultCacheBehavior } = minimalConfig();
  expectError(
    await failure(
      distribution({
        DefaultCacheBehavior: {
          ...DefaultCacheBehavior,
          FunctionAssociations: {
            Quantity: 1,
            Items: [
              {
                FunctionARN: FunctionMetadata!.FunctionARN,
                EventType: "viewer-request",
              },
            ],
          },
        },
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: `The parameter FunctionAssociationArn is invalid; ${Name} was not found or is not published.`,
    },
  );
});
