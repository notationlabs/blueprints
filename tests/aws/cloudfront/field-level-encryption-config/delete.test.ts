import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  configNotFound,
  configOf,
  configs,
  failure,
  invalidArgument,
  profiles,
  update,
} from "./helpers.ts";

const profile = profiles();
const config = configs(profile);

test("after DeleteFieldLevelEncryptionConfig, GetFieldLevelEncryption and GetFieldLevelEncryptionConfig refuse the config at once with NoSuchFieldLevelEncryptionConfig, and ListFieldLevelEncryptionConfigs leaves it out", async () => {
  const created = await config();
  const { Id } = created.FieldLevelEncryption;
  await cloudfront.deleteFieldLevelEncryptionConfig({
    Id,
    IfMatch: created.ETag,
  });
  for (const call of [
    () => cloudfront.getFieldLevelEncryption({ Id }),
    () => cloudfront.getFieldLevelEncryptionConfig({ Id }),
  ]) {
    const error = await failure(call());
    expectError(error, AwsNotFoundError, configNotFound);
    expect(error.message).toBe(
      "The specified field level encryption config does not exist.",
    );
  }
  const { FieldLevelEncryptionList } =
    await cloudfront.listFieldLevelEncryptionConfigs({});
  expect((FieldLevelEncryptionList.Items ?? []).map((i) => i.Id)).not.toContain(
    Id,
  );
});

test("GetFieldLevelEncryption, GetFieldLevelEncryptionConfig, UpdateFieldLevelEncryptionConfig and DeleteFieldLevelEncryptionConfig of a config that doesn't exist are refused with NoSuchFieldLevelEncryptionConfig", async () => {
  // A config that existed: the Id has the right form.
  const created = await config();
  const { Id } = created.FieldLevelEncryption;
  await cloudfront.deleteFieldLevelEncryptionConfig({
    Id,
    IfMatch: created.ETag,
  });
  for (const call of [
    () => cloudfront.getFieldLevelEncryption({ Id }),
    () => cloudfront.getFieldLevelEncryptionConfig({ Id }),
    () =>
      update({
        Id,
        IfMatch: created.ETag,
        FieldLevelEncryptionConfig:
          created.FieldLevelEncryption.FieldLevelEncryptionConfig,
      }),
    () =>
      cloudfront.deleteFieldLevelEncryptionConfig({
        Id,
        IfMatch: created.ETag,
      }),
  ]) {
    const error = await failure(call());
    expectError(error, AwsNotFoundError, configNotFound);
    expect(error.message).toBe(
      "The specified field level encryption config does not exist.",
    );
  }
});

test("an Id of the wrong form is refused with 'Id format is invalid': with NoSuchFieldLevelEncryptionConfig by GetFieldLevelEncryption, GetFieldLevelEncryptionConfig and DeleteFieldLevelEncryptionConfig, and with InvalidArgument by UpdateFieldLevelEncryptionConfig", async () => {
  const Id = "not-an-id";
  const IfMatch = "E23ZP02F085DFQ";
  for (const call of [
    () => cloudfront.getFieldLevelEncryption({ Id }),
    () => cloudfront.getFieldLevelEncryptionConfig({ Id }),
    () => cloudfront.deleteFieldLevelEncryptionConfig({ Id, IfMatch }),
  ]) {
    const error = await failure(call());
    expectError(error, AwsNotFoundError, configNotFound);
    expect(error.message).toBe("Id format is invalid");
  }
  const error = await failure(
    update({
      Id,
      IfMatch,
      FieldLevelEncryptionConfig: configOf(profile()[0]!),
    }),
  );
  expectError(error, AwsInvalidInputError, invalidArgument);
  expect(error.message).toBe("Id format is invalid");
});
