import { generateKeyPairSync } from "node:crypto";
import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  ecKey,
  failure,
  invalidArgument,
  keyConfig,
  publicKeys,
  rsaKey,
} from "./helpers.ts";

const key = publicKeys();

test("an RSA 2048-bit key or an ECDSA P-256 key in PEM, as SubjectPublicKeyInfo, is accepted, and the reads return the PEM as it was sent", async () => {
  for (const EncodedKey of [rsaKey(), ecKey()]) {
    const created = await key({ EncodedKey });
    const Id = created.PublicKey!.Id;
    expect(created.PublicKey!.PublicKeyConfig.EncodedKey).toBe(EncodedKey);
    expect(
      (await cloudfront.getPublicKey({ Id })).PublicKey!.PublicKeyConfig
        .EncodedKey,
    ).toBe(EncodedKey);
    expect(
      (await cloudfront.getPublicKeyConfig({ Id })).PublicKeyConfig!.EncodedKey,
    ).toBe(EncodedKey);
    await key.destroy(Id);
  }
});

test("an RSA 2048-bit key in PEM as PKCS #1 is accepted, and the answers and reads return it as SubjectPublicKeyInfo", async () => {
  const { publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pkcs1 = publicKey.export({ type: "pkcs1", format: "pem" }) as string;
  const spki = publicKey.export({ type: "spki", format: "pem" }) as string;
  const created = await key({ EncodedKey: pkcs1 });
  const Id = created.PublicKey!.Id;
  expect(created.PublicKey!.PublicKeyConfig.EncodedKey).toBe(spki);
  expect(
    (await cloudfront.getPublicKey({ Id })).PublicKey!.PublicKeyConfig
      .EncodedKey,
  ).toBe(spki);
  expect(
    (await cloudfront.getPublicKeyConfig({ Id })).PublicKeyConfig!.EncodedKey,
  ).toBe(spki);
  await key.destroy(Id);
});

test("CreatePublicKey refuses with InvalidArgument an RSA key of 1024, 3072 or 4096 bits, an ECDSA P-384 key, a key without its PEM armour, and a PEM with spaces before it", async () => {
  const pem = rsaKey();
  const bare = pem
    .split("\n")
    .filter((line) => !line.startsWith("-----"))
    .join("");
  for (const EncodedKey of [
    rsaKey(1024),
    rsaKey(3072),
    rsaKey(4096),
    ecKey("secp384r1"),
    bare,
    `  ${pem}`,
    "",
  ]) {
    expectError(
      await failure(
        cloudfront.createPublicKey({
          PublicKeyConfig: keyConfig({ EncodedKey }),
        }),
      ),
      AwsInvalidInputError,
      {
        ...invalidArgument,
        message:
          "Your request contains empty/invalid/out of limits RSA Encoded Key",
      },
    );
  }
});

test("two keys can have the same EncodedKey", async () => {
  const EncodedKey = rsaKey();
  const a = await key({ EncodedKey });
  const b = await key({ EncodedKey });
  expect(b.PublicKey!.Id).not.toBe(a.PublicKey!.Id);
  expect(b.PublicKey!.PublicKeyConfig.EncodedKey).toBe(EncodedKey);
  await key.destroy(a.PublicKey!.Id);
  await key.destroy(b.PublicKey!.Id);
});

test("CreatePublicKey accepts a PEM with a newline before it, or with spaces or newlines after it, and the answers and reads return the PEM without them", async () => {
  const pem = rsaKey();
  for (const EncodedKey of [`\n${pem}`, `${pem}  `, `${pem}\n\n`]) {
    const created = await key({ EncodedKey });
    const Id = created.PublicKey!.Id;
    expect(created.PublicKey!.PublicKeyConfig.EncodedKey).toBe(pem);
    expect(
      (await cloudfront.getPublicKey({ Id })).PublicKey!.PublicKeyConfig
        .EncodedKey,
    ).toBe(pem);
    expect(
      (await cloudfront.getPublicKeyConfig({ Id })).PublicKeyConfig!.EncodedKey,
    ).toBe(pem);
    await key.destroy(Id);
  }
});
