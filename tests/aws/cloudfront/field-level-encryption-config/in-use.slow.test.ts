import { afterAll, expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { distributions, minimalConfig } from "../distribution/helpers.ts";
import {
  cloudfront,
  configOf,
  destroyConfig,
  failure,
  profiles,
  read,
  update,
} from "./helpers.ts";

// Vitest runs the afterAll hooks in the reverse order of registration: the
// distribution is deleted first, then the config, then the profile and key.
const profile = profiles();
let configId: string | undefined;
afterAll(async () => {
  if (configId) await destroyConfig(configId);
});
const distribution = distributions();

// Slow, as deleting the distribution waits until it is deployed.
test("DeleteFieldLevelEncryptionConfig of a config that a distribution's cache behavior names is refused with FieldLevelEncryptionConfigInUse, the config stays, and UpdateFieldLevelEncryptionConfig still changes it", async () => {
  const created = await cloudfront.createFieldLevelEncryptionConfig({
    FieldLevelEncryptionConfig: configOf(profile()[0]!),
  });
  const { Id, FieldLevelEncryptionConfig } = created.FieldLevelEncryption;
  configId = Id;
  await distribution({
    DefaultCacheBehavior: {
      ...minimalConfig().DefaultCacheBehavior,
      FieldLevelEncryptionId: Id,
    },
  });
  const error = await failure(
    cloudfront.deleteFieldLevelEncryptionConfig({ Id, IfMatch: created.ETag }),
  );
  expectError(error, AwsPreconditionError, {
    kind: "refused",
    code: "FieldLevelEncryptionConfigInUse",
    status: 409,
    message:
      "The field level encryption config is currently associated with a cache behavior. Please disassociate the config before deleting.",
  });
  expect((await read(Id)).ETag).toBe(created.ETag);
  const updated = await update({
    Id,
    IfMatch: created.ETag,
    FieldLevelEncryptionConfig: {
      ...FieldLevelEncryptionConfig,
      Comment: "in use",
    },
  });
  expect(updated.FieldLevelEncryption.FieldLevelEncryptionConfig.Comment).toBe(
    "in use",
  );
});
