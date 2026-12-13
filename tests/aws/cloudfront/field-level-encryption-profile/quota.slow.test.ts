import { expect, test } from "vitest";
import { AwsQuotaExceededError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  failure,
  profileConfig,
  profiles,
  publicKey,
} from "./helpers.ts";

const key = publicKey();
const profile = profiles(key);

// Slow, as it fails when another test makes a profile at the same time.
test("an account can have 10 profiles: the 11th CreateFieldLevelEncryptionProfile is refused with TooManyFieldLevelEncryptionProfiles", async () => {
  const { FieldLevelEncryptionProfileList } =
    await cloudfront.listFieldLevelEncryptionProfiles({});
  const existing = FieldLevelEncryptionProfileList.Quantity;
  expect(FieldLevelEncryptionProfileList.NextMarker).toBeUndefined();
  for (let count = existing; count < 10; count++) await profile();
  const error = await failure(
    cloudfront.createFieldLevelEncryptionProfile({
      FieldLevelEncryptionProfileConfig: profileConfig(key()),
    }),
  );
  expectError(error, AwsQuotaExceededError, {
    kind: "quota",
    code: "TooManyFieldLevelEncryptionProfiles",
    status: 400,
    message:
      "Processing your request will cause you to exceed the maximum number of field level encryption profiles allowed.",
  });
});
