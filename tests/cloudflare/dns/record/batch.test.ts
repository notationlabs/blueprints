import { afterAll, expect, test } from "vitest";
import {
  a,
  at,
  cleanUp,
  dns,
  failure,
  get,
  name,
  zone_id,
} from "../helpers.ts";

afterAll(cleanUp);

const body = (host: string, content = "192.0.2.1") => ({
  type: "A",
  name: host,
  content,
});

test("a batch deletes, patches, puts and posts in that order, and can change a record twice", async () => {
  const old = await a(name("old"));
  const kept = await a(name("kept"), { comment: "one" });
  const answer = await dns.batchRecords({
    zone_id,
    posts: [body(old.name!)],
    puts: [{ id: kept.id, ...body(kept.name!, "192.0.2.7") }],
    patches: [{ id: kept.id, ttl: 120 }],
    deletes: [{ id: old.id }],
  });
  // The new record is identical to the deleted one, so the delete came first.
  expect(answer.deletes).toEqual([old]);
  expect(answer.patches).toMatchObject([
    { id: kept.id, ttl: 120, comment: "one" },
  ]);
  expect(answer.puts).toMatchObject([
    { id: kept.id, ttl: 1, content: "192.0.2.7", comment: null },
  ]);
  expect(answer.posts).toMatchObject([body(old.name!)]);
  expect(await get(kept.id)).toEqual(answer.puts![0]);
  expect((await at(old.name!)).map(({ id }) => id)).toEqual([
    (answer.posts![0] as { id: string }).id,
  ]);
  const one = await dns.batchRecords({ zone_id, deletes: [{ id: kept.id }] });
  expect(one).toMatchObject({ patches: null, puts: null, posts: null });
});

test("a batch with only deletes, patches, puts or posts is accepted", async () => {
  const { id, name: host } = await a(name("alone"));
  const other = body(name("alone"));
  for (const change of [
    { patches: [{ id, ttl: 120 }] },
    { puts: [{ id, ...body(host!) }] },
    { posts: [other] },
    { deletes: [{ id }] },
  ]) {
    const [kind] = Object.keys(change) as ["posts"];
    const answer = await dns.batchRecords({ zone_id, ...change } as never);
    expect(answer[kind], kind).toHaveLength(1);
  }
  expect(await at(host!)).toEqual([]);
  expect(await at(other.name)).toHaveLength(1);
});

test("a batch with one refused change changes nothing", async () => {
  const known = await a(name("known"));
  const fresh = name("fresh");
  expect(
    await failure(
      dns.batchRecords({
        zone_id,
        patches: [{ id: known.id, ttl: 60 }],
        posts: [body(fresh), body(known.name!)],
      }),
    ),
  ).toMatchObject({
    status: 400,
    code: "81058",
    matched: { kind: "already exists", callMayHaveApplied: false },
  });
  expect(await at(fresh)).toEqual([]);
  expect(await get(known.id)).toEqual(known);
});

test("an empty batch, and one that deletes an unknown record, are refused", async () => {
  expect(await failure(dns.batchRecords({ zone_id } as never))).toMatchObject({
    status: 400,
    code: "9207",
  });
  expect(
    await failure(
      dns.batchRecords({ zone_id, deletes: [{ id: "0".repeat(32) }] }),
    ),
  ).toMatchObject({
    status: 404,
    code: "81044",
    matched: { kind: "not found" },
  });
});

test("a batch of 200 changes is accepted, and one of 201 is refused", async () => {
  // The ids are unknown, so neither batch changes a record.
  const deletes = (length: number) =>
    Array.from({ length }, (_, i) => ({
      id: i.toString(16).padStart(32, "0"),
    }));
  const batch = (length: number) =>
    failure(dns.batchRecords({ zone_id, deletes: deletes(length) }));
  expect(await batch(200)).toMatchObject({ status: 404, code: "81044" });
  expect(await batch(201)).toMatchObject({
    status: 400,
    code: "1057",
    matched: { kind: "quota" },
  });
});
