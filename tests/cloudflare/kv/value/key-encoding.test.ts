import { afterAll, beforeAll, expect, test } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  bytes,
  expectError,
  failure,
  kv,
  listedKeys,
  makeNamespace,
  removeNamespaces,
  settle,
  until,
} from "./helpers.ts";

let namespace_id: string;
beforeAll(async () => {
  namespace_id = await makeNamespace("value-keyenc");
});
afterAll(removeNamespaces);

const at = (key_name: string) => ({
  account_id: accountId,
  namespace_id,
  key_name,
});

const tooLong = {
  kind: "invalid input",
  code: "10030",
  status: 414,
  message:
    "{context}UTF-8 encoded length of {length} exceeds key length limit of 512.{end}",
};

// Expects a PUT of `key` to be refused for a length of `length`.
async function refusedAt(key: string, length: number) {
  const error = await failure(kv.putValue({ ...at(key), value: bytes("x") }));
  expectError(error, CloudflareInvalidInputError, tooLong);
  expect(error.message).toBe(
    `put: 'UTF-8 encoded length of ${length} exceeds key length limit of 512.'`,
  );
}

test("PUT counts a / and a space as 3 bytes each: 509 k and a / or a space is taken, and 510 k and one is refused as 513 bytes", async () => {
  for (const c of ["/", " "]) {
    const fits = "k".repeat(509) + c;
    await kv.putValue({ ...at(fits), value: bytes("x") });
    expect((await kv.getValue(at(fits))).body).toEqual(bytes("x"));
    await refusedAt("k".repeat(510) + c, 513);
  }
});

// The printable ASCII characters that PUT counts as 3 bytes. The client
// percent-encodes each of the others too, such as `+` as `%2B`, but PUT
// counts it as 1.
const escaped = [" ", '"', "#", "%", "/", "<", ">", "?", "\\", "^", "`", "{", "}"];

test("PUT counts a space and \" # % / < > ? \\ ^ ` { } as 3 bytes each and every other printable ASCII character as 1, whatever the client's encoding", async () => {
  const printable = Array.from({ length: 95 }, (_, i) =>
    String.fromCharCode(32 + i),
  );
  const threes: string[] = [];
  for (const c of printable) {
    // 511 bytes of UTF-8: taken when `c` counts as 1, and 513 when it
    // counts as 3.
    const key = "k".repeat(510) + c;
    const put = await settle(kv.putValue({ ...at(key), value: bytes("x") }));
    if (!put.ok) {
      expectError(put.error, CloudflareInvalidInputError, tooLong);
      expect(put.error.message).toMatch(/length of 513 /);
      threes.push(c);
    }
  }
  expect(threes).toEqual(escaped);
  expect(encodeURIComponent("+")).toBe("%2B");
});

test("PUT counts each UTF-8 byte of a non-ASCII character as 3: a 4-byte emoji is 12, so 500 k and one emoji is taken and 501 k and one is refused as 513 bytes", async () => {
  const fits = `${"k".repeat(500)}😀`;
  await kv.putValue({ ...at(fits), value: bytes("x") });
  expect((await kv.getValue(at(fits))).body).toEqual(bytes("x"));
  await refusedAt(`${"k".repeat(501)}😀`, 513);
});

test("a bulk PUT counts a / as 1 byte: it takes 511 k and a /, which GET then refuses as 514 bytes", async () => {
  const key = `${"k".repeat(511)}/`;
  const ns = { account_id: accountId, namespace_id };
  await kv.putValues({ ...ns, body: [{ key, value: bytes("x") }] });
  const error = await failure(kv.getValue(at(key)));
  expectError(error, CloudflareInvalidInputError, tooLong);
  expect(error.message).toMatch(/UTF-8 encoded length of 514 /);
  expect(await kv.getValues({ ...ns, keys: [key] })).toEqual({
    values: { [key]: { value: "x", metadata: null } },
  });
});

test("non-ASCII keys are stored as sent, without Unicode normalisation: é and e with a combining accent are two keys, and a family emoji with ZWJ is read back whole", async () => {
  const composed = "n-é";
  const decomposed = "n-é";
  const family = "n-👨‍👩‍👧";
  await kv.putValue({ ...at(composed), value: bytes("composed") });
  await kv.putValue({ ...at(decomposed), value: bytes("decomposed") });
  await kv.putValue({ ...at(family), value: bytes("family") });
  expect((await kv.getValue(at(composed))).body).toEqual(bytes("composed"));
  expect((await kv.getValue(at(decomposed))).body).toEqual(
    bytes("decomposed"),
  );
  expect((await kv.getValue(at(family))).body).toEqual(bytes("family"));

  const { result } = await until(
    async () => (await listedKeys(namespace_id, "n-")).map((k) => k.name),
    (names) => names.length === 3,
  );
  expect(result).toEqual(expect.arrayContaining([composed, decomposed, family]));
  // A prefix matches the bytes as sent: `n-e` finds the decomposed key and
  // not the composed one.
  expect((await listedKeys(namespace_id, "n-e")).map((k) => k.name)).toEqual([
    decomposed,
  ]);
});
