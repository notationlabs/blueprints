import { test } from "vitest";
import { entity, profiles, publicKey, refusedByBoth } from "./helpers.ts";

const key = publicKey();
const profile = profiles(key);

test("CreateFieldLevelEncryptionProfile and UpdateFieldLevelEncryptionProfile require both quantities, PublicKeyId, ProviderId and FieldPatterns", async () => {
  const { Id } = (await profile()).FieldLevelEncryptionProfile;
  const item = entity(key());
  for (const [path, entities] of [
    ["quantity", { Items: [item] }],
    [
      "items.1.member.publicKeyId",
      { Quantity: 1, Items: [{ ...item, PublicKeyId: undefined }] },
    ],
    [
      "items.1.member.providerId",
      { Quantity: 1, Items: [{ ...item, ProviderId: undefined }] },
    ],
    [
      "items.1.member.fieldPatterns",
      { Quantity: 1, Items: [{ ...item, FieldPatterns: undefined }] },
    ],
    [
      "items.1.member.fieldPatterns.quantity",
      { Quantity: 1, Items: [{ ...item, FieldPatterns: { Items: ["a"] } }] },
    ],
  ] as const) {
    await refusedByBoth(
      profile,
      key(),
      Id,
      { EncryptionEntities: entities as never },
      { kind: "invalid input", code: "MalformedXML", status: 400 },
      `1 validation error detected: Value null at 'fieldLevelEncryptionProfileConfig.encryptionEntities.${path}' failed to satisfy constraint: Member must not be null`,
    );
  }
});

test("CreateFieldLevelEncryptionProfile and UpdateFieldLevelEncryptionProfile refuse omitted entity or pattern Items with Quantity 1", async () => {
  const { Id } = (await profile()).FieldLevelEncryptionProfile;
  const error = {
    kind: "invalid input",
    code: "InconsistentQuantities",
    status: 400,
  };
  await refusedByBoth(
    profile,
    key(),
    Id,
    { EncryptionEntities: { Quantity: 1 } as never },
    error,
    [
      "The specified quantity of EncryptionEntities (1) does not match the actual quantity supplied (0).",
      "The specified quantity of EncryptionEntity (1) does not match the actual quantity supplied (0).",
    ],
  );
  await refusedByBoth(
    profile,
    key(),
    Id,
    {
      EncryptionEntities: {
        Quantity: 1,
        Items: [entity(key(), { FieldPatterns: { Quantity: 1 } as never })],
      },
    },
    error,
    "The specified quantity of FieldPatterns (1) does not match the actual quantity supplied (0).",
  );
});
