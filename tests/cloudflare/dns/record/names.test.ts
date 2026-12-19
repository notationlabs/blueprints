import { afterAll, expect, test } from "vitest";
import { a, cleanUp, name, refusal, run, zoneName } from "../helpers.ts";

afterAll(cleanUp);

test("a name is stored whole, in lower case and Punycode, and a name outside the zone is put below it", async () => {
  const host = name("name");
  const short = host.slice(0, -zoneName.length - 1);
  expect((await a(`short-${short}`)).name).toBe(`short-${host}`);
  expect((await a(`UPPER-${host}`.toUpperCase())).name).toBe(`upper-${host}`);
  expect((await a(`dot-${host}.`)).name).toBe(`dot-${host}`);
  expect((await a(`bücher.${host}`)).name).toBe(`xn--bcher-kva.${host}`);
  expect((await a(`*.${host}`)).name).toBe(`*.${host}`);
  expect((await a(`outside.${run}.example.com`)).name).toBe(
    `outside.${run}.example.com.${zoneName}`,
  );
});

test("a missing name, a label over 63 characters and a space are refused", async () => {
  const body = { type: "A", content: "192.0.2.1" };
  const invalid = [400, "9000", "invalid input"];
  expect(await refusal(body)).toEqual(invalid);
  for (const label of ["a".repeat(64), "a b"])
    expect(await refusal({ ...body, name: name(label) })).toEqual(invalid);
  expect((await a(name("a".repeat(63)))).name).toContain("a".repeat(63));
});
