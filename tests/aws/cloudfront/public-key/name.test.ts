import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  failure,
  invalidArgument,
  keyConfig,
  publicKeys,
} from "./helpers.ts";

const key = publicKeys();

// Every key of the account, from every page of ListPublicKeys.
async function allKeys() {
  const items = [];
  let Marker: string | undefined;
  do {
    const { PublicKeyList } = await cloudfront.listPublicKeys({ Marker });
    items.push(...(PublicKeyList!.Items ?? []));
    Marker = PublicKeyList!.NextMarker;
  } while (Marker);
  return items;
}

const alreadyExists = {
  kind: "already exists",
  code: "PublicKeyAlreadyExists",
  status: 409,
};

test("CreatePublicKey with the Name of another key is refused with PublicKeyAlreadyExists, and the Name can be used again at once after that key is deleted", async () => {
  const first = await key();
  const Name = first.PublicKey!.PublicKeyConfig.Name;
  const error = await failure(
    cloudfront.createPublicKey({ PublicKeyConfig: keyConfig({ Name }) }),
  );
  expectError(error, AwsAlreadyExistsError, alreadyExists);
  expect(error.message).toBe(
    "The name that you are using to create a CloudFront public key is associated with another public key in your account.",
  );
  await key.destroy(first.PublicKey!.Id);
  const again = await key({ Name });
  expect(again.PublicKey!.PublicKeyConfig.Name).toBe(Name);
  await key.destroy(again.PublicKey!.Id);
});

test("CreatePublicKey with the same input as another key is refused with PublicKeyAlreadyExists of the name, and with that key's CallerReference and another Name with PublicKeyAlreadyExists of the caller reference", async () => {
  const first = await key();
  const config = first.PublicKey!.PublicKeyConfig;
  const same = await failure(
    cloudfront.createPublicKey({ PublicKeyConfig: config }),
  );
  expectError(same, AwsAlreadyExistsError, alreadyExists);
  expect(same.message).toBe(
    "The name that you are using to create a CloudFront public key is associated with another public key in your account.",
  );
  const other = await failure(
    cloudfront.createPublicKey({
      PublicKeyConfig: { ...config, Name: name("pk") },
    }),
  );
  expectError(other, AwsAlreadyExistsError, alreadyExists);
  expect(other.message).toBe(
    "The caller reference that you are using to create a CloudFront public key is associated with another public key in your account.",
  );
  await key.destroy(first.PublicKey!.Id);
});

test("a Name of 1 to 128 characters of a-z A-Z 0-9 - _ is accepted, and a longer one, an empty one, or one with another character is refused with InvalidArgument", async () => {
  const suffix = name("").slice(-8);
  for (const Name of [`aZ09-_${suffix}`, "n".repeat(120) + suffix, "x"]) {
    const created = await key({ Name });
    expect(created.PublicKey!.PublicKeyConfig.Name).toBe(Name);
    await key.destroy(created.PublicKey!.Id);
  }
  expectError(
    await failure(
      cloudfront.createPublicKey({
        PublicKeyConfig: keyConfig({ Name: "n".repeat(129) }),
      }),
    ),
    AwsInvalidInputError,
    { ...invalidArgument, message: "The parameter PublicKeyName is too big." },
  );
  expectError(
    await failure(
      cloudfront.createPublicKey({ PublicKeyConfig: keyConfig({ Name: "" }) }),
    ),
    AwsInvalidInputError,
    {
      ...invalidArgument,
      message: "The parameter PublicKeyName is too small or empty.",
    },
  );
  for (const character of [".", " ", "/", "@"]) {
    expectError(
      await failure(
        cloudfront.createPublicKey({
          PublicKeyConfig: keyConfig({ Name: `a${character}${suffix}` }),
        }),
      ),
      AwsInvalidInputError,
      {
        ...invalidArgument,
        message: "The parameter PublicKey:Name contains illegal characters.",
      },
    );
  }
});

test("a CallerReference of 128 characters is accepted, and 129 or an empty one is refused with InvalidArgument, and the refused creates make no key", async () => {
  const CallerReference = "r".repeat(120) + name("").slice(-8);
  const created = await key({ CallerReference });
  expect(created.PublicKey!.PublicKeyConfig.CallerReference).toBe(
    CallerReference,
  );
  await key.destroy(created.PublicKey!.Id);
  const tooBig = keyConfig({ CallerReference: "r".repeat(129) });
  expectError(
    await failure(cloudfront.createPublicKey({ PublicKeyConfig: tooBig })),
    AwsInvalidInputError,
    {
      ...invalidArgument,
      message: "The parameter CallerReference is too big.",
    },
  );
  const empty = keyConfig({ CallerReference: "" });
  expectError(
    await failure(cloudfront.createPublicKey({ PublicKeyConfig: empty })),
    AwsInvalidInputError,
    {
      ...invalidArgument,
      message: "The parameter CallerReference is too small or empty.",
    },
  );
  // ListPublicKeys leaves out the CallerReference, so the keys are looked for
  // by their EncodedKey, which no other key has.
  const keys = await allKeys();
  for (const config of [tooBig, empty]) {
    expect(keys.map((item) => item.EncodedKey)).not.toContain(
      config.EncodedKey,
    );
  }
});

test("CreatePublicKey without CallerReference, Name or EncodedKey is refused with MalformedXML that the member must not be null", async () => {
  for (const [member, path] of [
    ["CallerReference", "callerReference"],
    ["Name", "name"],
    ["EncodedKey", "encodedKey"],
  ] as const) {
    const { [member]: _, ...config } = keyConfig();
    const error = await failure(
      cloudfront.createPublicKey({ PublicKeyConfig: config as never }),
    );
    expectError(error, AwsInvalidInputError, {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
    });
    expect(error.message).toBe(
      `1 validation error detected: Value null at 'publicKeyConfig.${path}' failed to satisfy constraint: Member must not be null`,
    );
  }
});
