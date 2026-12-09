import { test, expect, beforeAll, afterAll } from "vitest";
import {
  CloudflareError,
  CloudflareInvalidInputError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  expectError,
  failure,
  makeSecret,
  patchRaw,
  removeSecret,
  secretName,
  secretsStore,
  theStore,
  type Secret,
} from "./helpers";

let store: string;
let secret: Secret;

beforeAll(async () => {
  store = await theStore();
  secret = await makeSecret(store, secretName("value"));
});

afterAll(async () => {
  if (secret) await removeSecret(store, secret.id);
});

const on = () => ({
  account_id: accountId,
  store_id: store,
  secret_id: secret.id,
});

const invalid = (message: string) => ({
  code: "1001",
  status: 400,
  message,
});

test("a value of 65537 bytes is refused with 400 1001 secret_value_too_long", async () => {
  expectError(
    await failure(
      secretsStore.updateSecret({ ...on(), value: "a".repeat(65537) }),
    ),
    CloudflareInvalidInputError,
    invalid("secret_value_too_long"),
  );
});

test("the limit counts UTF-8 bytes, not characters", async () => {
  // "é" is two bytes in UTF-8.
  await secretsStore.updateSecret({ ...on(), value: "é".repeat(32768) });
  expectError(
    await failure(
      secretsStore.updateSecret({ ...on(), value: "é".repeat(32769) }),
    ),
    CloudflareInvalidInputError,
    invalid("secret_value_too_long"),
  );
});

test("an empty value is refused with 400 1001 secret_value_empty", async () => {
  expectError(
    await failure(secretsStore.updateSecret({ ...on(), value: "" })),
    CloudflareInvalidInputError,
    invalid("secret_value_empty"),
  );
});

test("a value that is a number is refused with 400 1001 invalid_json_body", async () => {
  expectError(
    await failure(patchRaw(store, secret.id, { value: 5 })),
    CloudflareError,
    invalid("invalid_json_body"),
  );
});
