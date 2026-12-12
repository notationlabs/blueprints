import { afterAll, expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import {
  accountId,
  createVersion,
  createWorker,
  modules,
  okCode,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

afterAll(removeWorkers);

test("the POST, the GET, the list, the PATCH and the PUT of a Worker, and the calls of its schedules, subdomain, tail producers and references, answer without the account_id", async () => {
  const name = workerName("never-returned");
  const created = await createWorker(name);
  // A Worker has schedules and references only once a version is deployed.
  await createVersion(name, modules(okCode));
  const script = { account_id: accountId, script_name: name };
  const key = { account_id: accountId, worker_id: created.id };
  const listed = await workers.listWorkers({ account_id: accountId });
  expect(listed.result.length).toBeGreaterThan(0);
  expectLeftOut(
    {
      createWorker: created,
      getWorker: await workers.getWorker(key),
      listWorkers: listed,
      editWorker: await workers.editWorker({ ...key, logpush: true }),
      replaceWorker: await workers.replaceWorker({ ...key, name }),
      updateSchedules: await workers.updateSchedules({
        ...script,
        body: [{ cron: "0 4 * * 1" }],
      }),
      getSchedules: await workers.getSchedules(script),
      getAccountSubdomain: await workers.getAccountSubdomain({
        account_id: accountId,
      }),
      listTailProducers: await workers.listTailProducers(script),
      getScriptReferences: await workers.getScriptReferences(script),
    },
    { account_id: accountId },
  );
});
