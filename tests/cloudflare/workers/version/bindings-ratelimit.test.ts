import { randomInt } from "node:crypto";
import { test, expect, beforeAll, afterAll } from "vitest";
import { createWorker, removeWorkers, workerName } from "../helpers.ts";
import { readVersion, withBindings } from "./bindings-helpers.ts";

// A ratelimit binding names a namespace of counters by a number that the
// account picks. The versions aren't deployed, so nothing counts against the
// namespace; a number that no other run picks keeps it apart all the same.

const name = workerName("bindings-ratelimit");
const namespaceId = () => String(randomInt(900_000_000, 999_999_999));

beforeAll(() => createWorker(name));

afterAll(removeWorkers);

const ratelimit = (limit: number) => ({
  type: "ratelimit",
  name: "LIMITER",
  namespace_id: namespaceId(),
  simple: { limit, period: 60 },
});

test("a ratelimit binding's simple.limit is read back as sent", async () => {
  const binding = ratelimit(100);
  const { id } = await withBindings(name, [binding]);
  const { bindings } = await readVersion(name, id);
  expect(bindings).toEqual([binding]);
});

test("a ratelimit binding's simple.limit with a fraction, such as 1.5, is accepted and read back as sent", async () => {
  const binding = ratelimit(1.5);
  const { id } = await withBindings(name, [binding]);
  const { bindings } = await readVersion(name, id);
  expect(bindings).toEqual([binding]);
});
