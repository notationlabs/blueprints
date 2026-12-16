import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  entity,
  failure,
  invalidArgument,
  profileConfig,
  profiles,
  publicKey,
  read,
  refusedByBoth,
  withPatterns,
  type ProfileConfig,
} from "./helpers.ts";

const key = publicKey();
const profile = profiles(key);
// The profile that the updates are refused for.
let Id: string;
beforeAll(async () => {
  Id = (await profile()).FieldLevelEncryptionProfile.Id;
});

// Asserts that CreateFieldLevelEncryptionProfile and
// UpdateFieldLevelEncryptionProfile accept `change`: the create's answer and
// the update's answer have it.
async function acceptedByBoth(change: Partial<ProfileConfig>) {
  const created = await profile(change);
  expect(
    created.FieldLevelEncryptionProfile.FieldLevelEncryptionProfileConfig,
  ).toMatchObject(change);
  const before = await read(Id);
  const config = {
    ...before.FieldLevelEncryptionProfile.FieldLevelEncryptionProfileConfig,
    ...change,
  };
  if (change.Name) config.Name = `${change.Name.slice(0, -1)}u`;
  const updated = await cloudfront.updateFieldLevelEncryptionProfile({
    Id,
    IfMatch: before.ETag!,
    FieldLevelEncryptionProfileConfig: config,
  });
  expect(
    updated.FieldLevelEncryptionProfile.FieldLevelEncryptionProfileConfig,
  ).toEqual(config);
}

const invalid = (change: Partial<ProfileConfig>, message: string) =>
  refusedByBoth(profile, key(), Id, change, invalidArgument, message);

test("a Name of 128 characters of A-Z a-z 0-9 _ - is accepted; 129 characters, an empty Name and a Name with another character are refused with InvalidArgument by CreateFieldLevelEncryptionProfile and UpdateFieldLevelEncryptionProfile", async () => {
  const long = `${name("n_")}-AZ09`.padEnd(128, "x");
  await acceptedByBoth({ Name: long });
  await invalid(
    { Name: `${long}x` },
    "The parameter FieldLevelEncryptionProfileName is too big.",
  );
  await invalid(
    { Name: "" },
    "The parameter FieldLevelEncryptionProfileName is too small or empty.",
  );
  for (const character of [" ", "*", ":", "/"]) {
    await invalid(
      { Name: `${name("n")}${character}x` },
      "The parameter FieldLevelEncryptionProfile:Name contains illegal characters.",
    );
  }
});

test("a Comment of 128 characters is accepted, and 129 is refused with InvalidArgument 'The parameter Comment is too big.' by CreateFieldLevelEncryptionProfile and UpdateFieldLevelEncryptionProfile", async () => {
  await acceptedByBoth({ Comment: "c *:/".padEnd(128, "c") });
  await invalid(
    { Comment: "c".repeat(129) },
    "The parameter Comment is too big.",
  );
});

test("a CallerReference of 128 characters of any kind is accepted, and 129 characters or an empty CallerReference are refused with InvalidArgument by CreateFieldLevelEncryptionProfile", async () => {
  const CallerReference = `${name("r")} */:`.padEnd(128, "r");
  const created = await profile({ CallerReference });
  expect(
    created.FieldLevelEncryptionProfile.FieldLevelEncryptionProfileConfig
      .CallerReference,
  ).toBe(CallerReference);
  for (const [value, message] of [
    [`${CallerReference}r`, "The parameter CallerReference is too big."],
    ["", "The parameter CallerReference is too small or empty."],
  ] as const) {
    const error = await failure(
      cloudfront.createFieldLevelEncryptionProfile({
        FieldLevelEncryptionProfileConfig: profileConfig(key(), {
          CallerReference: value,
        }),
      }),
    );
    expectError(error, AwsInvalidInputError, { ...invalidArgument, message });
    expect(error.message).toBe(message);
  }
});

test("a ProviderId of 128 characters of A-Z a-z 0-9 : _ - is accepted; 129 characters, an empty ProviderId and a ProviderId with another character are refused with InvalidArgument by CreateFieldLevelEncryptionProfile and UpdateFieldLevelEncryptionProfile", async () => {
  const provider = (ProviderId: string) => ({
    EncryptionEntities: { Quantity: 1, Items: [entity(key(), { ProviderId })] },
  });
  const long = "aZ09:_-".padEnd(128, "p");
  await acceptedByBoth(provider(long));
  await invalid(
    provider(`${long}p`),
    "The parameter EncryptionEntity:providerId is too big.",
  );
  await invalid(
    provider(""),
    "The parameter EncryptionEntity:providerId is too small or empty.",
  );
  for (const character of [" ", "*", "/", "."]) {
    await invalid(
      provider(`p${character}p`),
      "The parameter EncryptionEntity:providerId contains illegal characters.",
    );
  }
});

test("10 field patterns and a pattern of 128 characters are accepted; none, 11, an empty pattern, a pattern of 129 characters, a pattern with a character outside A-Z a-z 0-9 [ ] . _ -, a * that isn't the last character, and a pattern that begins with another's prefix are refused by CreateFieldLevelEncryptionProfile and UpdateFieldLevelEncryptionProfile", async () => {
  const ten = [...Array(10).keys()].map((i) => `f${i}`);
  await acceptedByBoth(withPatterns(key(), ten));
  const long = "aZ09[].-_".padEnd(127, "f");
  await acceptedByBoth(withPatterns(key(), [`${long}*`]));
  await invalid(
    withPatterns(key(), []),
    "The parameter FieldPatterns should have at least one value.",
  );
  await refusedByBoth(
    profile,
    key(),
    Id,
    withPatterns(key(), [...ten, "f10"]),
    {
      kind: "quota",
      code: "TooManyFieldLevelEncryptionFieldPatterns",
      status: 400,
    },
    "Processing your request will cause you to exceed the maximum number of field patterns allowed in a field level encryption encryption entity.",
    AwsQuotaExceededError,
  );
  await invalid(
    withPatterns(key(), [""]),
    "The parameter FieldPattern is too small or empty.",
  );
  await invalid(
    withPatterns(key(), [`${long}ff`]),
    "The parameter FieldPattern is too big.",
  );
  for (const pattern of ["a b", "a:b", "a/b", "a*b", "*"]) {
    await invalid(
      withPatterns(key(), [pattern]),
      "The parameter FieldPattern contains illegal characters.",
    );
  }
  for (const patterns of [
    ["ab*", "abc"],
    ["abc", "ab*"],
    ["ab*", "a*"],
  ]) {
    await invalid(
      withPatterns(key(), patterns),
      "The parameter FieldPattern cannot start with a prefix field pattern already present in the encryption entity.",
    );
  }
});

test("a profile has one encryption entity: none is refused with InvalidArgument, and two with TooManyFieldLevelEncryptionEncryptionEntities, by CreateFieldLevelEncryptionProfile and UpdateFieldLevelEncryptionProfile", async () => {
  await invalid(
    { EncryptionEntities: { Quantity: 0, Items: [] } },
    "The parameter EncryptionEntities should have at least one value.",
  );
  await refusedByBoth(
    profile,
    key(),
    Id,
    {
      EncryptionEntities: {
        Quantity: 2,
        Items: [
          entity(key()),
          entity(key(), {
            ProviderId: "bp-second",
            FieldPatterns: { Quantity: 1, Items: ["b"] },
          }),
        ],
      },
    },
    {
      kind: "quota",
      code: "TooManyFieldLevelEncryptionEncryptionEntities",
      status: 400,
    },
    "Processing your request will cause you to exceed the maximum number of encryption entities allowed in a field level encryption profile.",
    AwsQuotaExceededError,
  );
});

test("a Quantity that isn't the number of Items is refused with InconsistentQuantities by CreateFieldLevelEncryptionProfile and UpdateFieldLevelEncryptionProfile", async () => {
  const inconsistent = {
    kind: "invalid input",
    code: "InconsistentQuantities",
    status: 400,
  };
  await refusedByBoth(
    profile,
    key(),
    Id,
    { EncryptionEntities: { Quantity: 2, Items: [entity(key())] } },
    inconsistent,
    [
      "The specified quantity of EncryptionEntities (2) does not match the actual quantity supplied (1).",
      "The specified quantity of EncryptionEntity (2) does not match the actual quantity supplied (1).",
    ],
  );
  await refusedByBoth(
    profile,
    key(),
    Id,
    {
      EncryptionEntities: {
        Quantity: 1,
        Items: [
          entity(key(), { FieldPatterns: { Quantity: 3, Items: ["a"] } }),
        ],
      },
    },
    inconsistent,
    "The specified quantity of FieldPatterns (3) does not match the actual quantity supplied (1).",
  );
});

test("a PublicKeyId that no public key has is refused with NoSuchPublicKey by CreateFieldLevelEncryptionProfile and UpdateFieldLevelEncryptionProfile", async () => {
  for (const PublicKeyId of ["K2VQ9N45P0L70T", "not-a-key"]) {
    await refusedByBoth(
      profile,
      key(),
      Id,
      { EncryptionEntities: { Quantity: 1, Items: [entity(PublicKeyId)] } },
      { kind: "invalid input", code: "NoSuchPublicKey", status: 404 },
      "The specified CloudFront public key does not exist.",
    );
  }
});

test("CreateFieldLevelEncryptionProfile and UpdateFieldLevelEncryptionProfile without Name, CallerReference or EncryptionEntities are refused with MalformedXML", async () => {
  for (const [member, at] of [
    ["Name", "name"],
    ["CallerReference", "callerReference"],
    ["EncryptionEntities", "encryptionEntities"],
  ] as const) {
    await refusedByBoth(
      profile,
      key(),
      Id,
      { [member]: undefined },
      { kind: "invalid input", code: "MalformedXML", status: 400 },
      `1 validation error detected: Value null at 'fieldLevelEncryptionProfileConfig.${at}' failed to satisfy constraint: Member must not be null`,
    );
  }
});
