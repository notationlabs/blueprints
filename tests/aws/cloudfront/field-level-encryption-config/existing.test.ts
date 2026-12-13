import { expect, test } from "vitest";
import { AwsAlreadyExistsError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  configs,
  contentType,
  contentTypes,
  destroyConfig,
  profiles,
  queryArgs,
  read,
  settle,
} from "./helpers.ts";

const profile = profiles();
const config = configs(profile);

const exists = {
  kind: "already exists",
  code: "FieldLevelEncryptionConfigAlreadyExists",
  status: 409,
  message:
    "The caller reference that you are using to create a field level encryption config is associated with another field level encryption config in your account.",
} as const;

test("CreateFieldLevelEncryptionConfig with the CallerReference of a config is refused with FieldLevelEncryptionConfigAlreadyExists, with the same or a different input, and the config is unchanged", async () => {
  const [P] = profile() as [string];
  const created = await config({ Comment: "first" });
  const { Id, FieldLevelEncryptionConfig } = created.FieldLevelEncryption;
  const before = await read(Id);
  for (const input of [
    FieldLevelEncryptionConfig,
    {
      ...FieldLevelEncryptionConfig,
      Comment: "second",
      QueryArgProfileConfig: queryArgs([{ QueryArg: "a", ProfileId: P }]),
    },
  ]) {
    const answer = await settle(
      cloudfront.createFieldLevelEncryptionConfig({
        FieldLevelEncryptionConfig: input,
      }),
    );
    if (!(answer instanceof Error))
      config.track(answer.FieldLevelEncryption.Id);
    expectError(answer, AwsAlreadyExistsError, exists);
  }
  expect(await read(Id)).toEqual(before);
});

test("two configs with different CallerReferences can have the same Comment and profiles", async () => {
  const [P] = profile() as [string];
  const same = {
    Comment: "same",
    QueryArgProfileConfig: queryArgs([{ QueryArg: "a", ProfileId: P }]),
    ContentTypeProfileConfig: contentTypes([contentType(P)]),
  };
  const first = await config(same);
  const second = await config(same);
  expect(second.FieldLevelEncryption.Id).not.toBe(
    first.FieldLevelEncryption.Id,
  );
  const { CallerReference, ...rest } =
    second.FieldLevelEncryption.FieldLevelEncryptionConfig;
  expect(rest).toEqual(same);
});

test("the CallerReference of a deleted config can be used again at once", async () => {
  const created = await config();
  const { Id, FieldLevelEncryptionConfig } = created.FieldLevelEncryption;
  await destroyConfig(Id);
  const again = await config(FieldLevelEncryptionConfig);
  expect(again.FieldLevelEncryption.Id).not.toBe(Id);
  expect(
    again.FieldLevelEncryption.FieldLevelEncryptionConfig.CallerReference,
  ).toBe(FieldLevelEncryptionConfig.CallerReference);
});
