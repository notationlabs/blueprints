import { afterAll, expect, test } from "vitest";
import {
  CloudflareAlreadyExistsError,
  CloudflareInvalidInputError,
  call,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  expectError,
  failure,
  kv,
  listed,
  makeNamespace,
  removeNamespaces,
  title,
} from "./helpers.ts";

afterAll(removeNamespaces);

const alreadyExists = {
  kind: "already exists",
  code: "10014",
  status: 400,
  message: "a namespace with this account ID and title already exists",
};

const titleRequired = {
  kind: "invalid input",
  code: "10019",
  status: 400,
  message: "title is required",
};

const tooLong = {
  kind: "invalid input",
  code: "10010",
  status: 400,
  message: "{reason}",
};

// A PUT with a body that the client doesn't send, such as one without
// `title`.
function rawPut(namespace_id: string, body: unknown) {
  return call(
    "PUT /accounts/{account_id}/storage/kv/namespaces/{namespace_id}",
    { path: { account_id: accountId, namespace_id }, body },
  );
}

test("a PUT renames the namespace, keeps its id, and the next GET and the list show the new title", async () => {
  const namespace = await makeNamespace("upd-rename");
  const item = { account_id: accountId, namespace_id: namespace.id };
  const renamed = title("upd-renamed");

  expect(await kv.updateNamespace({ ...item, title: renamed })).toEqual({
    id: namespace.id,
    title: renamed,
    supports_url_encoding: true,
  });
  expect(await kv.getNamespace(item)).toEqual({
    id: namespace.id,
    title: renamed,
    supports_url_encoding: true,
  });
  expect((await listed(namespace.id))?.title).toBe(renamed);
});

test("a PUT to the namespace's current title succeeds and changes nothing", async () => {
  const namespace = await makeNamespace("upd-same");
  const item = { account_id: accountId, namespace_id: namespace.id };

  expect(await kv.updateNamespace({ ...item, title: namespace.title })).toEqual(
    {
      id: namespace.id,
      title: namespace.title,
      supports_url_encoding: true,
    },
  );
  expect(await kv.getNamespace(item)).toEqual(namespace);
});

test("a PUT to the title of another namespace is refused with 400 10014 and changes nothing", async () => {
  const namespace = await makeNamespace("upd-dup-a");
  const other = await makeNamespace("upd-dup-b");
  const item = { account_id: accountId, namespace_id: namespace.id };

  const error = await failure(
    kv.updateNamespace({ ...item, title: other.title }),
  );
  expectError(error, CloudflareAlreadyExistsError, alreadyExists);
  expect(error.message).toBe(alreadyExists.message);
  expect(await kv.getNamespace(item)).toEqual(namespace);
});

test("a PUT without a title, or with an empty or null one, is refused with 400 10019 'title is required' and changes nothing", async () => {
  const namespace = await makeNamespace("upd-empty");
  const item = { account_id: accountId, namespace_id: namespace.id };

  for (const body of [{}, { title: "" }, { title: null }]) {
    const error = await failure(rawPut(namespace.id, body));
    expect(error.status, JSON.stringify(body)).toBe(400);
    expect(error.code).toBe("10019");
    expect(error.message).toBe("title is required");
  }
  // The client's own call matches the blueprint's entry.
  expectError(
    await failure(kv.updateNamespace({ ...item, title: "" })),
    CloudflareInvalidInputError,
    titleRequired,
  );
  expect(await kv.getNamespace(item)).toEqual(namespace);
});

test("a PUT with a title of 513 characters is refused with 400 10010 'title is too long, maximum length is 512', and one of 512 is taken", async () => {
  const namespace = await makeNamespace("upd-long");
  const item = { account_id: accountId, namespace_id: namespace.id };
  const prefix = title("upd-long-");

  const error = await failure(
    kv.updateNamespace({ ...item, title: prefix.padEnd(513, "x") }),
  );
  expectError(error, CloudflareInvalidInputError, tooLong);
  expect(error.message).toBe("title is too long, maximum length is 512");
  expect(await kv.getNamespace(item)).toEqual(namespace);

  const longest = prefix.padEnd(512, "x");
  expect((await kv.updateNamespace({ ...item, title: longest })).title).toBe(
    longest,
  );
  expect((await kv.getNamespace(item)).title).toBe(longest);
});

test("a PUT with a title that isn't a string is taken: the answer echoes the value, and GET and the list show its JSON text", async () => {
  const namespace = await makeNamespace("upd-nonstring");
  const item = { account_id: accountId, namespace_id: namespace.id };
  const n = Number.parseInt(namespace.id.slice(0, 8), 16);

  // A number, unique so it can't clash with another namespace's title.
  expect(await kv.updateNamespace({ ...item, title: n as never })).toEqual({
    id: namespace.id,
    title: n,
    supports_url_encoding: true,
  });
  expect(await kv.getNamespace(item)).toEqual({
    id: namespace.id,
    title: String(n),
    supports_url_encoding: true,
  });
  expect((await listed(namespace.id))?.title).toBe(String(n));

  // An object is stored as its JSON text too.
  const object = { t: namespace.id };
  const answer = await rawPut(namespace.id, { title: object });
  expect(answer.result).toEqual({
    id: namespace.id,
    title: object,
    supports_url_encoding: true,
  });
  expect((await kv.getNamespace(item)).title).toBe(JSON.stringify(object));
});
