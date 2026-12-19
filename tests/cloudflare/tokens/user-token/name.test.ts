import { afterAll, expect, test } from "vitest";
import {
  create,
  deleteTokens,
  hour,
  kvReadPolicy,
  listAll,
  makeToken,
  raw,
  read,
  refusal,
  refusedPut,
  time,
  tokenName,
  tokens,
  update,
} from "./helpers.ts";

afterAll(deleteTokens);

test("names aren't unique, and a name of 120 bytes, also with an emoji, is stored as sent", async () => {
  // é has 2 bytes in UTF-8, and ✅ has 3.
  const name = tokenName("é✅").padEnd(117, "x");
  expect(Buffer.byteLength(name)).toBe(120);
  const [a, b] = [
    await makeToken("a", { name }),
    await makeToken("b", { name }),
  ];
  expect(a.id).not.toBe(b.id);
  expect((await read(a.id)).name).toBe(name);
  expect((await read(b.id)).name).toBe(name);
});

test("whitespace around a name is removed, and a name of only whitespace makes a token with the name null", async () => {
  const name = tokenName("trim");
  const trimmed = await makeToken("trim", { name: ` ${name}  ` });
  expect(trimmed.name).toBe(name);
  expect((await read(trimmed.id)).name).toBe(name);
  const { id } = await makeToken("null", { name: "   " });
  expect((await read(id)).name).toBeNull();
  expect((await listAll()).find((t) => t.id === id)!.name).toBeNull();
  // Also after a PUT without a name, or with only whitespace.
  for (const body of [{}, { name: "  " }]) {
    expect((await raw(update, body, id)).name).toBeNull();
    expect((await read(id)).name).toBeNull();
  }
});

test("a PUT with a name of only whitespace keeps the name", async () => {
  const { id, name } = await makeToken("keep");
  const updated = await tokens.updateUserToken({ token_id: id, name: "  " });
  expect(updated.name).toBe(name);
  expect((await read(id)).name).toBe(name);
});

test("a create without a name, or with one that isn't a string of 1 to 120 characters, is refused with 400, code 400, and a PUT refuses null and the other names too, and changes nothing", async () => {
  const before = (await listAll()).length;
  for (const [name, rule] of [
    [undefined, "name must be present"],
    [1, "name must be of type string"],
    ["", "name must have a length between 1 and 120"],
    ["x".repeat(121), "name must have a length between 1 and 120"],
  ]) {
    const error = await refusal(
      raw(create, { name, expires_on: time(hour), policies: [kvReadPolicy()] }),
    );
    expect(error).toMatchObject({ status: 400, code: "400" });
    expect(error.message).toMatch(/^- (These|All of the required) rules must/);
    expect(error.message).toContain(`  - ${rule}`);
  }
  expect(await listAll()).toHaveLength(before);
  const { id } = await makeToken("null");
  const stored = await read(id);
  for (const bad of [null, 1, "", "x".repeat(121)]) {
    expect(await refusedPut(id, { name: bad })).toMatchObject({
      status: 400,
      code: "400",
    });
  }
  expect(await read(id)).toEqual(stored);
});

test("the message of code 400 lists the rules of the request's own members together, and leaves out those of its policies", async () => {
  const { message } = await refusal(
    raw(create, { name: "", expires_on: "x", policies: [{ effect: "x" }] }),
  );
  expect(message).toContain("- name must have a length between 1 and 120");
  expect(message).toContain("- expires_on must be a valid date/time");
  expect(message).not.toContain("effect must be in");
});

test("a name of at most 120 characters that has more than 120 bytes fails with 500, code 500, and creates no token", async () => {
  const before = (await listAll()).length;
  const name = tokenName("é").padEnd(120, "x");
  expect(name).toHaveLength(120);
  expect(await refusal(makeToken("bytes", { name }))).toEqual({
    status: 500,
    code: "500",
    message: "unhandled server error",
  });
  expect(await listAll()).toHaveLength(before);
});
