import { test, expect, beforeAll, afterAll } from "vitest";
import {
  createVersion,
  createWorker,
  live,
  modules,
  namespaces,
  removeWorkers,
  workerName,
} from "../helpers.ts";
import {
  createBucket,
  createNamespace,
  fetchJson,
  readVersion,
  removeStorage,
} from "./bindings-helpers.ts";

// One version binds each kind of binding that Notation uses, to resources
// that the test makes: a KV namespace, an R2 bucket, and a second Worker that
// hosts a Durable Object class and a named entrypoint. The Worker answers
// with what each binding gives it at runtime.

const name = workerName("bindings");
const host = workerName("bindings-host");
const storage = workerName("bindings");
let kvId: string;
let url: string;

const hostCode = `import { DurableObject, WorkerEntrypoint } from "cloudflare:workers";
export class Counter extends DurableObject {
  fetch() { return new Response("object of " + this.ctx.id.name) }
}
export class Greeter extends WorkerEntrypoint {
  greet(who) { return "hello " + who }
}
export default { fetch() { return new Response("host") } };`;

const consumerCode = `export default {
  async fetch(request, env) {
    await env.KV.put("k", "from kv");
    await env.BUCKET.put("r", "from r2");
    return Response.json({
      P: env.P,
      J: env.J,
      T: env.T,
      KV: await env.KV.get("k"),
      BUCKET: await (await env.BUCKET.get("r")).text(),
      DO: await (await env.DO.get(env.DO.idFromName("x")).fetch("https://x/")).text(),
      SERVICE: await (await env.SERVICE.fetch("https://x/")).text(),
      ENTRYPOINT: await env.ENTRYPOINT.greet("test"),
      LOADER: typeof env.LOADER.get,
    });
  },
};`;

const bindings = () => [
  { type: "plain_text", name: "P", text: "plain" },
  { type: "json", name: "J", json: { a: [1, "two"] } },
  { type: "secret_text", name: "T", text: "secret" },
  { type: "kv_namespace", name: "KV", namespace_id: kvId },
  { type: "r2_bucket", name: "BUCKET", bucket_name: storage },
  {
    type: "durable_object_namespace",
    name: "DO",
    class_name: "Counter",
    script_name: host,
  },
  { type: "service", name: "SERVICE", service: host },
  { type: "service", name: "ENTRYPOINT", service: host, entrypoint: "Greeter" },
  { type: "worker_loader", name: "LOADER" },
];

beforeAll(async () => {
  await createWorker(host);
  await createVersion(host, {
    ...modules(hostCode),
    exports: { Counter: live },
    bindings: [
      {
        type: "durable_object_namespace",
        name: "Counter",
        class_name: "Counter",
      },
    ],
  });
  kvId = await createNamespace(storage);
  await createBucket(storage);
  const worker = await createWorker(name, { subdomain: { enabled: true } });
  url = worker.subdomain.url!;
}, 120_000);

afterAll(async () => {
  await removeWorkers();
  await removeStorage();
});

test("a version takes each kind of binding, and the read gives each back sorted by name, with the secret's text left out", async () => {
  const version = await createVersion(name, {
    ...modules(consumerCode),
    bindings: bindings(),
  });
  const namespaceId = (await namespaces(host))[`${host}:Counter`]!.id;
  const expected = [
    // A Durable Object binding gains the id of the host's namespace.
    {
      type: "durable_object_namespace",
      name: "DO",
      class_name: "Counter",
      script_name: host,
      namespace_id: namespaceId,
    },
    // A service binding gains the environment `production`.
    {
      type: "service",
      name: "ENTRYPOINT",
      service: host,
      entrypoint: "Greeter",
      environment: "production",
    },
    { type: "json", name: "J", json: { a: [1, "two"] } },
    { type: "kv_namespace", name: "KV", namespace_id: kvId },
    { type: "worker_loader", name: "LOADER" },
    { type: "plain_text", name: "P", text: "plain" },
    { type: "r2_bucket", name: "BUCKET", bucket_name: storage },
    {
      type: "service",
      name: "SERVICE",
      service: host,
      environment: "production",
    },
    { type: "secret_text", name: "T" },
  ].sort((a, b) => (a.name < b.name ? -1 : 1));
  expect(version.bindings).toEqual(expected);
  expect((await readVersion(name, version.id!)).bindings).toEqual(expected);
});

test("each binding gives the Worker its value or resource at runtime", async () => {
  const env = await fetchJson<Record<string, unknown>>(
    url,
    (body) => body.P === "plain",
  );
  expect(env).toEqual({
    P: "plain",
    J: { a: [1, "two"] },
    T: "secret",
    KV: "from kv",
    BUCKET: "from r2",
    DO: "object of x",
    SERVICE: "host",
    ENTRYPOINT: "hello test",
    LOADER: "function",
  });
});
