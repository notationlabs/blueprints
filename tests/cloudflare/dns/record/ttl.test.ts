import { afterAll, expect, test } from "vitest";
import { a, cleanUp, name, refusal } from "../helpers.ts";

afterAll(cleanUp);

test("the TTL is 1 or from 60 to 86400, and 0 is stored as 1", async () => {
  for (const [ttl, stored] of [
    [0, 1],
    [1, 1],
    [60, 60],
    [86400, 86400],
  ] as const)
    expect((await a(name("ttl"), { ttl })).ttl).toBe(stored);
  for (const ttl of [2, 30, 59, 86401])
    expect(
      await refusal({
        type: "A",
        name: name("ttl"),
        content: "192.0.2.1",
        ttl,
      }),
      String(ttl),
    ).toEqual([400, "9021", "invalid input"]);
});
