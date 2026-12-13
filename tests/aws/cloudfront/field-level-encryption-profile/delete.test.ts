import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  failure,
  invalidArgument,
  profileConfig,
  profileNotFound,
  profiles,
  publicKey,
} from "./helpers.ts";

const key = publicKey();
const profile = profiles(key);

async function listed(Id: string) {
  let Marker: string | undefined;
  do {
    const page = await cloudfront.listFieldLevelEncryptionProfiles({ Marker });
    const items = page.FieldLevelEncryptionProfileList.Items ?? [];
    if (items.some((entry) => entry.Id === Id)) return true;
    Marker = page.FieldLevelEncryptionProfileList.NextMarker;
  } while (Marker);
  return false;
}

test("after DeleteFieldLevelEncryptionProfile, GetFieldLevelEncryptionProfile and GetFieldLevelEncryptionProfileConfig refuse the profile at once with NoSuchFieldLevelEncryptionProfile, and ListFieldLevelEncryptionProfiles leaves it out", async () => {
  for (let round = 0; round < 3; round++) {
    const created = await profile();
    const { Id } = created.FieldLevelEncryptionProfile;
    expect(await listed(Id)).toBe(true);
    await cloudfront.deleteFieldLevelEncryptionProfile({
      Id,
      IfMatch: created.ETag!,
    });
    for (const call of [
      () => cloudfront.getFieldLevelEncryptionProfile({ Id }),
      () => cloudfront.getFieldLevelEncryptionProfileConfig({ Id }),
    ]) {
      expectError(await failure(call()), AwsNotFoundError, {
        ...profileNotFound,
        message: "The specified field level encryption profile does not exist.",
      });
    }
    expect(await listed(Id)).toBe(false);
  }
});

test("GetFieldLevelEncryptionProfile, GetFieldLevelEncryptionProfileConfig, UpdateFieldLevelEncryptionProfile and DeleteFieldLevelEncryptionProfile of a profile that doesn't exist are refused with NoSuchFieldLevelEncryptionProfile", async () => {
  const Id = "P2VQ9N45P0L70T";
  for (const call of calls(Id, profileConfig(key()))) {
    const error = await failure(call());
    expectError(error, AwsNotFoundError, {
      ...profileNotFound,
      message: "The specified field level encryption profile does not exist.",
    });
  }
});

test("an Id of the wrong form is refused with 'Id format is invalid': with NoSuchFieldLevelEncryptionProfile by GetFieldLevelEncryptionProfile, GetFieldLevelEncryptionProfileConfig and DeleteFieldLevelEncryptionProfile, and with InvalidArgument by UpdateFieldLevelEncryptionProfile", async () => {
  const [get, getConfig, update, remove] = calls(
    "not-an-id",
    profileConfig(key()),
  );
  for (const call of [get!, getConfig!, remove!]) {
    const error = await failure(call());
    expectError(error, AwsNotFoundError, profileNotFound);
    expect(error.message).toBe("Id format is invalid");
  }
  const error = await failure(update!());
  expectError(error, AwsInvalidInputError, invalidArgument);
  expect(error.message).toBe("Id format is invalid");
});

// The calls that take a profile's Id, of the profile `Id`.
function calls(Id: string, config: ReturnType<typeof profileConfig>) {
  return [
    () => cloudfront.getFieldLevelEncryptionProfile({ Id }),
    () => cloudfront.getFieldLevelEncryptionProfileConfig({ Id }),
    () =>
      cloudfront.updateFieldLevelEncryptionProfile({
        Id,
        IfMatch: "E23ZP02F085DFQ",
        FieldLevelEncryptionProfileConfig: config,
      }),
    () =>
      cloudfront.deleteFieldLevelEncryptionProfile({
        Id,
        IfMatch: "E23ZP02F085DFQ",
      }),
  ];
}
