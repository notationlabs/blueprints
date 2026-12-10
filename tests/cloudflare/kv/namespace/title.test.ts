import { test, expect, afterAll } from "vitest";
import {
  CloudflareInvalidInputError,
  call,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createNamespace,
  expectError,
  failure,
  kv,
  listedWithTitle,
  removeNamespaces,
  title,
} from "./helpers";

afterAll(removeNamespaces);

const required = {
  kind: "invalid input",
  code: "10019",
  status: 400,
  message: "title is required",
};

const tooLong = {
  kind: "invalid input",
  code: "10010",
  status: 400,
  message: "title is too long, maximum length is 512",
};

// The 10010 entry of the blueprint, which matches any message.
const reason = {
  kind: "invalid input",
  code: "10010",
  status: 400,
  message: "{reason}",
} as const;

// The 10054 entry of the blueprint.
const invalidJson = {
  kind: "invalid input",
  code: "10054",
  status: 400,
  message: "Invalid JSON body",
} as const;

const create = (body: Record<string, unknown>) =>
  kv.createNamespace({ account_id: accountId, ...body } as never);

// A fresh title padded with `fill` to `length` characters.
const padded = (label: string, fill: string, length: number) => {
  const start = title(label);
  return start + fill.repeat(length - start.length);
};

test("a POST without a title, with an empty title, or with a number as title is refused with 400 10019 title is required", async () => {
  for (const body of [{}, { title: "" }, { title: 5 }]) {
    expectError(
      await failure(create(body)),
      CloudflareInvalidInputError,
      required,
    );
  }
});

test("a title of 512 characters is accepted and one of 513 is refused with 400 10010 title is too long", async () => {
  const name = padded("512", "a", 512);
  expect(name).toHaveLength(512);
  const created = await createNamespace({ title: name });
  expect(created.title).toBe(name);

  const longer = padded("513", "a", 513);
  expectError(
    await failure(create({ title: longer })),
    CloudflareInvalidInputError,
    tooLong,
  );
  expect(await listedWithTitle(longer)).toEqual([]);
});

test("the title limit counts characters, not bytes: 512 é (over 1000 bytes) are accepted and 513 refused", async () => {
  const name = padded("e512", "é", 512);
  expect(name).toHaveLength(512);
  expect(Buffer.byteLength(name)).toBeGreaterThan(1000);
  const created = await createNamespace({ title: name });
  expect(created.title).toBe(name);

  const longer = padded("e513", "é", 513);
  expectError(
    await failure(create({ title: longer })),
    CloudflareInvalidInputError,
    tooLong,
  );
});

test("leading and trailing whitespace and a newline in a title are kept as sent", async () => {
  const name = `  ${title("space")}\n `;
  const created = await createNamespace({ title: name });
  expect(created.title).toBe(name);
  const item = await kv.getNamespace({
    account_id: accountId,
    namespace_id: created.id,
  });
  expect(item.title).toBe(name);
});

test("titles that differ only by case are both accepted, as two namespaces", async () => {
  const name = title("case");
  const lower = await createNamespace({ title: name });
  const upper = await createNamespace({ title: name.toUpperCase() });
  expect(upper.id).not.toBe(lower.id);
  expect(upper.title).toBe(name.toUpperCase());
});

// Sends `raw` as the body of a POST, with `type` as its Content-Type. The
// call has the blueprint's 10010 entry.
const postRaw = (type: string, raw: string) =>
  failure(
    call(
      "POST /accounts/{account_id}/storage/kv/namespaces",
      {
        path: { account_id: accountId },
        header: { "Content-Type": type },
        raw,
      },
      { errors: [reason, invalidJson] },
    ),
  );

test("a POST whose Content-Type isn't application/json is refused with 400 10010 could not parse Namespace, ensure your Content-Type, even when the body is JSON", async () => {
  const name = title("ctype");
  for (const raw of ["not json", JSON.stringify({ title: name })]) {
    expectError(await postRaw("text/plain", raw), CloudflareInvalidInputError, {
      ...reason,
      message:
        "could not parse Namespace from request body, ensure your Content-Type is set to application/json",
    });
  }
  expect(await listedWithTitle(name)).toEqual([]);
});

test("a POST as application/json whose body isn't JSON is refused with 400 10054 Invalid JSON body", async () => {
  for (const raw of ["not json", ""]) {
    expectError(
      await postRaw("application/json", raw),
      CloudflareInvalidInputError,
      invalidJson,
    );
  }
});

test("a POST whose JSON body isn't an object is refused with 400 10010 could not parse Namespace from request body", async () => {
  expectError(
    await postRaw("application/json", JSON.stringify("x")),
    CloudflareInvalidInputError,
    { ...reason, message: "could not parse Namespace from request body" },
  );
});
