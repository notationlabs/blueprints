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

test("CreatePublicKey with the CallerReference of another key is refused with PublicKeyAlreadyExists, even when the rest of the input is the same", async () => {
  const first = await key();
  const config = first.PublicKey!.PublicKeyConfig;
  // The same input, which a retry of the request would send, is refused with
  // the message of the name, and another name with the message of the
  // caller reference.
  const same = await failure(
    cloudfront.createPublicKey({ PublicKeyConfig: config }),
  );
  expectError(same, AwsAlreadyExistsError, alreadyExists);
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

test("a CallerReference of 128 characters is accepted, and 129 or an empty one is refused with InvalidArgument", async () => {
  const CallerReference = "r".repeat(120) + name("").slice(-8);
  const created = await key({ CallerReference });
  expect(created.PublicKey!.PublicKeyConfig.CallerReference).toBe(
    CallerReference,
  );
  await key.destroy(created.PublicKey!.Id);
  expectError(
    await failure(
      cloudfront.createPublicKey({
        PublicKeyConfig: keyConfig({ CallerReference: "r".repeat(129) }),
      }),
    ),
    AwsInvalidInputError,
    {
      ...invalidArgument,
      message: "The parameter CallerReference is too big.",
    },
  );
  expectError(
    await failure(
      cloudfront.createPublicKey({
        PublicKeyConfig: keyConfig({ CallerReference: "" }),
      }),
    ),
    AwsInvalidInputError,
    {
      ...invalidArgument,
      message: "The parameter CallerReference is too small or empty.",
    },
  );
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
