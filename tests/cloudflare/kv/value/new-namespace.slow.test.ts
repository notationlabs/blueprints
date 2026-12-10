import { afterAll, expect, test } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  bytes,
  expectError,
  kv,
  makeNamespace,
  removeNamespaces,
  settle,
  sleep,
} from "./helpers.ts";

// A new namespace refuses key calls rarely and in bursts, so the test makes
// many namespaces, in rounds of namespaces made at the same time, and makes
// a key call as soon as each create answers. A run in which no namespace
// refuses a call fails, because it doesn't show the behaviour. Some runs
// have no refusals, so the test is a slow test and runs only when asked.

afterAll(removeNamespaces);

type Kind = "put" | "bulk" | "get" | "list";
const kinds: Kind[] = ["put", "bulk", "get", "list"];

// One key call of the kind on the namespace. GET reads a key that no call
// wrote, so the answer of a GET that isn't refused is 404 10009.
function keyCall(kind: Kind, namespace_id: string) {
  const ns = { account_id: accountId, namespace_id };
  switch (kind) {
    case "put":
      return settle(kv.putValue({ ...ns, key_name: "k", value: bytes("x") }));
    case "bulk":
      return settle(
        kv.putValues({ ...ns, body: [{ key: "b", value: bytes("x") }] }),
      );
    case "get":
      return settle(kv.getValue({ ...ns, key_name: "missing" }));
    case "list":
      return settle(kv.listKeys(ns));
  }
}

interface Refusal {
  kind: Kind;
  // How long after the create's answer the refusal came, in ms.
  ms: number;
}

interface Run {
  round: number;
  first: Kind;
  // How long after the create's answer the first call of `first` that
  // wasn't refused came, in ms.
  acceptedMs: number;
  refusals: Refusal[];
}

// Makes a key call and returns the refusal when it is refused with 404
// 10013. Any other error fails the test, except GET's 404 10009.
async function attempt(
  kind: Kind,
  namespace_id: string,
  created: number,
): Promise<Refusal | undefined> {
  const outcome = await keyCall(kind, namespace_id);
  const ms = Date.now() - created;
  if (outcome.ok) return undefined;
  if (kind === "get" && outcome.error.code === "10009") return undefined;
  expectError(outcome.error, CloudflareNotFoundError, {
    kind: "not found",
    code: "10013",
    status: 404,
    message:
      kind === "bulk"
        ? "namespace not found"
        : "get namespace: 'namespace not found'",
  });
  return { kind, ms };
}

// Creates a namespace and makes a key call of `first` as soon as the create
// answers, then again every 100 ms while it is refused, for up to a minute.
// Then makes one call of each other kind.
async function probe(round: number, first: Kind): Promise<Run> {
  const namespace_id = await makeNamespace("value-new", false);
  const created = Date.now();
  const refusals: Refusal[] = [];
  for (;;) {
    const refusal = await attempt(first, namespace_id, created);
    if (!refusal) break;
    refusals.push(refusal);
    expect(refusal.ms).toBeLessThan(60_000);
    await sleep(100);
  }
  const acceptedMs = Date.now() - created;
  for (const other of kinds.filter((k) => k !== first)) {
    const refusal = await attempt(other, namespace_id, created);
    if (refusal) refusals.push(refusal);
  }
  return { round, first, acceptedMs, refusals };
}

const ROUNDS = 10;
const SIZE = 20;

test("a new namespace can refuse the key calls with 404 10013 for up to about 21 seconds after its create: PUT, GET and the key list with 'get namespace: 'namespace not found'', a bulk PUT with 'namespace not found'", async () => {
  const runs: Run[] = [];
  for (let round = 0; round < ROUNDS; round++) {
    try {
      runs.push(
        ...(await Promise.all(
          Array.from({ length: SIZE }, (_, i) =>
            probe(round, kinds[i % kinds.length]!),
          ),
        )),
      );
    } finally {
      await removeNamespaces();
    }
  }
  const refused = runs.filter((run) => run.refusals.length > 0);
  const refusals = refused.flatMap((run) => run.refusals);
  const longest = (kind: Kind) =>
    Math.max(0, ...refusals.filter((r) => r.kind === kind).map((r) => r.ms));
  console.log(
    JSON.stringify(
      {
        namespaces: runs.length,
        refusedNamespaces: refused.length,
        refusedByRound: Object.fromEntries(
          Array.from({ length: ROUNDS }, (_, round) => [
            round,
            refused.filter((run) => run.round === round).length,
          ]),
        ),
        refusedByFirstKind: Object.fromEntries(
          kinds.map((k) => [k, refused.filter((r) => r.first === k).length]),
        ),
        lastRefusalMs: Object.fromEntries(kinds.map((k) => [k, longest(k)])),
        refused: refused.map(({ round, first, acceptedMs, refusals }) => ({
          round,
          first,
          acceptedMs,
          refusals: refusals.length,
          kinds: [...new Set(refusals.map((r) => r.kind))],
        })),
      },
      null,
      2,
    ),
  );
  expect(refusals.length).toBeGreaterThan(0);
  for (const refusal of refusals) expect(refusal.ms).toBeLessThan(30_000);
});
