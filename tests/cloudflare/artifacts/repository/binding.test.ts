import { randomBytes } from "node:crypto";
import { expect, onTestFinished, test } from "vitest";
import {
  createVersion,
  createWorker,
  modules,
  removeWorkers,
} from "../../workers/helpers.ts";
import {
  artifacts,
  reserveNamespace,
  settle,
  sleep,
  uniqueName,
  until,
} from "../helpers.ts";
import { remoteRepository } from "../remote.ts";

// Answers with the name and status of each repository that the binding lists.
const lister = `export default {
  async fetch(request, env) {
    const page = await env.ARTIFACTS.list({ limit: 100 });
    return Response.json(page.repos.map((r) => [r.name, r.status]));
  },
};`;

test("the list of a Workers binding leaves out a repository while its import runs, and returns only ready", async () => {
  const remote = await remoteRepository({ "a.bin": randomBytes(300_000) });
  const at = reserveNamespace();
  await artifacts.createNamespace(at);
  const name = uniqueName("binding");
  onTestFinished(removeWorkers);
  const worker = await createWorker(name, { subdomain: { enabled: true } });
  await createVersion(name, {
    ...modules(lister),
    bindings: [
      { type: "artifacts", name: "ARTIFACTS", namespace: at.namespace },
    ],
  });
  const list = async () => {
    const response = await fetch(`${worker.subdomain.url}?${Math.random()}`);
    return response.ok ? ((await response.json()) as [string, string][]) : null;
  };
  // A deployment takes a few seconds to reach every location.
  await until(list, (repos) => repos !== null);

  let answered = Infinity;
  const importing = settle(
    artifacts.importRepository({
      ...at,
      name: "imported",
      url: remote.url("slow-15"),
    }),
  ).finally(() => (answered = Date.now()));
  onTestFinished(async () => {
    await importing;
  });
  const during: [string, string][][] = [];
  await sleep(2000);
  while (Date.now() + 2000 < answered) {
    const repos = await list();
    // The import may answer while this list runs.
    if (repos && Date.now() + 1000 < answered) during.push(repos);
    await sleep(500);
  }
  expect((await importing).ok).toBe(true);
  expect(during.length).toBeGreaterThan(5);
  for (const repos of during) expect(repos).toEqual([]);
  expect(await list()).toEqual([["imported", "ready"]]);
});
