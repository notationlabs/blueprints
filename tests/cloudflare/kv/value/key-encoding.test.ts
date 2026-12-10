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
const escaped = [
  " ",
  '"',
  "#",
  "%",
  "/",
  "<",
  ">",
  "?",
  "\\",
  "^",
  "`",
  "{",
  "}",
];

test('PUT counts a space and " # % / < > ? \\ ^ ` { } as 3 bytes each and every other printable ASCII character as 1, such as + which the client sends as %2B', async () => {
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
  expect((await kv.getValue(at(decomposed))).body).toEqual(bytes("decomposed"));
  expect((await kv.getValue(at(family))).body).toEqual(bytes("family"));

  const { result } = await until(
    async () => (await listedKeys(namespace_id, "n-")).map((k) => k.name),
    (names) => names.length === 3,
  );
  expect(result).toEqual(
    expect.arrayContaining([composed, decomposed, family]),
  );
});

// The control characters: 0x00 to 0x1F, and 0x7F.
const controls = [
  ...Array.from({ length: 32 }, (_, i) => String.fromCharCode(i)),
  "\x7f",
];
const hex = (c: string) => c.charCodeAt(0).toString(16).padStart(2, "0");
const refusedByPath = new Set(["\x00", "\n", "\r"]);

test("PUT, GET, GET metadata, DELETE and the key list take a key with a control character other than NUL, LF and CR, and PUT counts the character as 3 bytes: 509 k and one is taken and 510 k and one is refused as 513 bytes", async () => {
  for (const c of controls.filter((c) => !refusedByPath.has(c))) {
    const key = `ctl-${hex(c)}-${c}`;
    await kv.putValue({ ...at(key), value: bytes("x"), metadata: { c: 1 } });
    expect((await kv.getValue(at(key))).body).toEqual(bytes("x"));
    expect(await kv.getMetadata(at(key))).toEqual({ c: 1 });

    const fits = "k".repeat(509) + c;
    await kv.putValue({ ...at(fits), value: bytes("x") });
    expect((await kv.getValue(at(fits))).body).toEqual(bytes("x"));
    await refusedAt("k".repeat(510) + c, 513);
  }
  const { result } = await until(
    async () => (await listedKeys(namespace_id, "ctl-")).map((k) => k.name),
    (names) => names.length === 30,
  );
  expect(result.sort()).toEqual(
    controls
      .filter((c) => !refusedByPath.has(c))
      .map((c) => `ctl-${hex(c)}-${c}`)
      .sort(),
  );
  for (const key of result) await kv.deleteValue(at(key));
  const { result: left } = await until(
    () => listedKeys(namespace_id, "ctl-"),
    (keys) => keys.length === 0,
  );
  expect(left).toEqual([]);
});

const pathCalls = (key: string) => [
  kv.putValue({ ...at(key), value: bytes("x") }),
  kv.getValue(at(key)),
  kv.getMetadata(at(key)),
  kv.deleteValue(at(key)),
];

test("PUT, GET, GET metadata and DELETE refuse a key with a NUL with 400 and an HTML page, and a key with a LF or CR with 404 10055 'Endpoint is unknown'", async () => {
  for (const error of await Promise.all(
    pathCalls("nul-\x00").map((p) => failure(p)),
  )) {
    expectError(error, CloudflareInvalidInputError, {
      kind: "invalid input",
      status: 400,
      message: "{page}",
    });
    expect(error.message).toBe("HTTP 400");
    expect(String(error.body)).toContain("<title>400 Bad Request</title>");
  }
  for (const c of ["\n", "\r"]) {
    for (const error of await Promise.all(
      pathCalls(`line-${c}`).map((p) => failure(p)),
    )) {
      expectError(error, CloudflareInvalidInputError, {
        kind: "invalid input",
        code: "10055",
        status: 404,
        message: "Endpoint is unknown",
      });
    }
  }
});

test("a bulk PUT counts a control character as 1 byte, takes a LF or CR, which bulk/get and bulk/delete then read and delete, and refuses a NUL with 400 10029", async () => {
  const ns = { account_id: accountId, namespace_id };
  for (const c of ["\x01", "\x7f"]) {
    await kv.putValues({
      ...ns,
      body: [{ key: "k".repeat(511) + c, value: bytes("x") }],
    });
    const error = await failure(
      kv.putValues({
        ...ns,
        body: [{ key: "k".repeat(512) + c, value: bytes("x") }],
      }),
    );
    expectError(error, CloudflareInvalidInputError, {
      kind: "invalid input",
      code: "10030",
      status: 414,
      message:
        'could not put value for key "{key_name}": UTF-8 encoded key length of {length} exceeds limit of 512',
    });
    expect(error.message).toMatch(/key length of 513 /);
  }

  const lines = ["bulk-\n", "bulk-\r"];
  await kv.putValues({
    ...ns,
    body: lines.map((key) => ({ key, value: bytes("x") })),
  });
  expect(await kv.getValues({ ...ns, keys: lines })).toEqual({
    values: Object.fromEntries(
      lines.map((key) => [key, { value: "x", metadata: null }]),
    ),
  });
  const { result } = await until(
    async () => (await listedKeys(namespace_id, "bulk-")).map((k) => k.name),
    (names) => names.length === 2,
  );
  expect(result.sort()).toEqual([...lines].sort());
  expect(await kv.deleteValues({ ...ns, body: lines })).toEqual({
    successful_key_count: 2,
    unsuccessful_keys: [],
  });
  const { result: left } = await until(
    () => listedKeys(namespace_id, "bulk-"),
    (keys) => keys.length === 0,
  );
  expect(left).toEqual([]);

  const nul = await failure(
    kv.putValues({ ...ns, body: [{ key: "bulk-\x00", value: bytes("x") }] }),
  );
  expectError(nul, CloudflareInvalidInputError, {
    kind: "invalid input",
    code: "10029",
    status: 400,
    message: "{reason}",
  });
  expect(nul.message).toContain("<title>400 Bad Request</title>");
});
