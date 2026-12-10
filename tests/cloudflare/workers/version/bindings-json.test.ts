import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  createWorker,
  expectError,
  failure,
  removeWorkers,
  workerName,
} from "../helpers.ts";
import { readVersion, withBindings } from "./bindings-helpers.ts";

// The members of a binding that hold any JSON value, or an object of any
// shape: a json binding's `json`, and a secret_key binding's `algorithm` and
// `key_jwk`.

const name = workerName("bindings-json");

beforeAll(() => createWorker(name));

afterAll(removeWorkers);

const key = "0123456789abcdef0123456789abcdef";
const hmac = { name: "HMAC", hash: "SHA-256" };
const secretKey = (members: Record<string, unknown>) => ({
  type: "secret_key",
  name: "K",
  usages: ["sign", "verify"],
  ...members,
});

test("a json binding's json takes any JSON value, which the read gives back as sent", async () => {
  for (const json of [{ a: [1, "two"] }, [1, 2], "text", 3, true, null]) {
    const version = await withBindings(name, [
      { type: "json", name: "J", json },
    ]);
    const expected = [{ type: "json", name: "J", json }];
    expect(version.bindings).toEqual(expected);
    expect((await readVersion(name, version.id!)).bindings).toEqual(expected);
  }
});

test("a secret_key binding's algorithm and key_jwk take an object of any shape, and the read gives back the algorithm but not the key", async () => {
  const versions = [
    await withBindings(name, [
      secretKey({
        format: "raw",
        algorithm: hmac,
        key_base64: Buffer.from(key).toString("base64"),
      }),
    ]),
    await withBindings(name, [
      secretKey({
        format: "jwk",
        algorithm: { name: "HMAC", hash: { name: "SHA-256" } },
        key_jwk: { kty: "oct", k: Buffer.from(key).toString("base64url") },
      }),
    ]),
  ];
  const expected = [
    [{ ...secretKey({ format: "raw", algorithm: hmac }) }],
    [
      {
        ...secretKey({
          format: "jwk",
          algorithm: { name: "HMAC", hash: { name: "SHA-256" } },
        }),
      },
    ],
  ];
  for (const [i, version] of versions.entries()) {
    expect(version.bindings).toEqual(expected[i]);
    expect((await readVersion(name, version.id!)).bindings).toEqual(
      expected[i],
    );
  }
});

test("a secret_key binding's algorithm or key_jwk that isn't an object is refused", async () => {
  const notAnObject = (member: string) => ({
    kind: "invalid input",
    code: "10021",
    status: 400,
    message: `json: cannot unmarshal string into Go struct field SecretKeyBinding.${member} of type map[string]interface {}`,
  });
  expectError(
    await failure(
      withBindings(name, [
        secretKey({
          format: "raw",
          algorithm: "HMAC",
          key_base64: Buffer.from(key).toString("base64"),
        }),
      ]),
    ),
    CloudflareInvalidInputError,
    notAnObject("algorithm"),
  );
  expectError(
    await failure(
      withBindings(name, [
        secretKey({
          format: "jwk",
          algorithm: hmac,
          key_jwk: JSON.stringify({ kty: "oct", k: key }),
        }),
      ]),
    ),
    CloudflareInvalidInputError,
    notAnObject("key_jwk"),
  );
});

test("a secret_key binding with format raw, pkcs8 or spki without key_base64 is refused", async () => {
  const ecdsa = { name: "ECDSA", namedCurve: "P-256" };
  for (const members of [
    { format: "raw", algorithm: hmac },
    { format: "pkcs8", algorithm: ecdsa, usages: ["sign"] },
    { format: "spki", algorithm: ecdsa, usages: ["verify"] },
  ]) {
    expectError(
      await failure(withBindings(name, [secretKey(members)])),
      CloudflareInvalidInputError,
      {
        kind: "invalid input",
        code: "10021",
        status: 400,
        message: "key binding K must have key_base64 or key_jwk",
      },
    );
  }
});

test("a secret_key binding without algorithm is refused", async () => {
  expectError(
    await failure(
      withBindings(name, [
        secretKey({
          format: "raw",
          key_base64: Buffer.from(key).toString("base64"),
        }),
      ]),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10021",
      status: 400,
      message:
        "Uncaught TypeError: Cannot initialize ImportKeyAlgorithm with required members from an undefined or null value.\n",
    },
  );
});
