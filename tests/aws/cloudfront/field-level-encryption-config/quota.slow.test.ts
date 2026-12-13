import { expect, test } from "vitest";
import { AwsQuotaExceededError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, configOf, configs, failure, profiles } from "./helpers.ts";

const profile = profiles();
const config = configs(profile);

// Slow, as it fails when another test makes a config at the same time.
test("an account can have 10 configs: the 11th CreateFieldLevelEncryptionConfig is refused with TooManyFieldLevelEncryptionConfigs", async () => {
  const { FieldLevelEncryptionList } =
    await cloudfront.listFieldLevelEncryptionConfigs({});
  expect(FieldLevelEncryptionList.NextMarker).toBeUndefined();
  for (let count = FieldLevelEncryptionList.Quantity; count < 10; count++) {
    await config();
  }
  const error = await failure(
    cloudfront.createFieldLevelEncryptionConfig({
      FieldLevelEncryptionConfig: configOf(profile()[0]!),
    }),
  );
  expectError(error, AwsQuotaExceededError, {
    kind: "quota",
    code: "TooManyFieldLevelEncryptionConfigs",
    status: 400,
    message:
      "Processing your request will cause you to exceed the maximum number of field level encryption configs allowed.",
  });
});
