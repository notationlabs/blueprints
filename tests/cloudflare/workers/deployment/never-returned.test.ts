import { afterAll, expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import {
  accountId,
  all,
  createDeployment,
  createVersion,
  createWorker,
  deleteDeployment,
  getDeployment,
  modules,
  okCode,
  removeWorkers,
  workerName,
  workers,
} from "./helpers.ts";

afterAll(removeWorkers);

test("the POST, the GET, the list and the DELETE of deployments answer without the account_id, the script_name and the code_update_strategy", async () => {
  const script_name = workerName("dep-never-returned");
  await createWorker(script_name);
  const version = await createVersion(script_name, modules(okCode), {
    deploy: false,
  });
  const code_update_strategy = { mode: "deferred", max_delay: 60 };
  const created = await createDeployment(script_name, all(version.id), {
    code_update_strategy,
  });
  const at = { account_id: accountId, script_name };
  const listed = await workers.listDeployments(at);
  expect(listed.result.deployments.length).toBeGreaterThan(0);
  const read = await getDeployment(script_name, created.id);
  // The latest deployment can't be deleted, so another one replaces it.
  await createDeployment(script_name, all(version.id));
  expectLeftOut(
    {
      createDeployment: created,
      getDeployment: read,
      listDeployments: listed,
      deleteDeployment: await deleteDeployment(script_name, created.id),
    },
    { ...at, code_update_strategy, mode: "deferred", max_delay: 60 },
  );
});
