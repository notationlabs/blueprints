import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { refusals, without } from "./create-refusals.ts";

const refuse = refusals();

test("CreateDistribution refuses each missing required configuration member with MalformedXML 400", async () => {
  for (const [member, value] of [
    ["CallerReference", "Value null at 'distributionConfig.callerReference'"],
    ["Origins", "Value null at 'distributionConfig.origins'"],
    [
      "DefaultCacheBehavior",
      "Value null at 'distributionConfig.defaultCacheBehavior'",
    ],
    // The message for Comment leaves out "null".
    ["Comment", "Value at 'distributionConfig.comment'"],
    ["Enabled", "Value null at 'distributionConfig.enabled'"],
  ] as const) {
    const error = await refuse(without(member));

    expectError(error, AwsInvalidInputError, {
      code: "MalformedXML",
      status: 400,
    });
    expect(error.message).toBe(
      `1 validation error detected: ${value} failed to satisfy constraint: Member must not be null`,
    );
  }
});
