import { test, expect, beforeAll, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  all,
  createDeployment,
  createVersion,
  createWorker,
  getDeployment,
  modules,
  okCode,
  removeWorkers,
  workerName,
  workers,
} from "./helpers.ts";

// Each test starts from a Worker made with the Workers API, which has no
// versions and no deployments, and versions made without deploy.

afterAll(removeWorkers);

const name = workerName("dep-read");
let versionId: string;

beforeAll(async () => {
  await createWorker(name);
  versionId = (await createVersion(name, modules(okCode), { deploy: false }))
    .id;
});

test("a Worker made with the Workers API has no deployments", async () => {
  const fresh = workerName("dep-none");
  await createWorker(fresh);
  expect(
    await workers.listDeployments({
      account_id: accountId,
      script_name: fresh,
    }),
  ).toEqual({
    result: { deployments: [] },
    result_info: {
      page: 1,
      per_page: 10,
      count: 0,
      total_count: 0,
      total_pages: 0,
    },
  });
});

test("creating a deployment answers with only its id", async () => {
  const answer = await call(
    "POST /accounts/{account_id}/workers/scripts/{script_name}/deployments",
    {
      path: { account_id: accountId, script_name: name },
      body: { strategy: "percentage", versions: all(versionId) },
    },
  );
  expect(answer).toEqual({
    success: true,
    errors: [],
    messages: [],
    result: { id: expect.stringMatching(/^[0-9a-f-]{36}$/) },
  });
});

test("getDeployment and listDeployments read a new deployment at once, without author_email when an API token made it", async () => {
  const { id } = await createDeployment(name, all(versionId));
  const expected = {
    id,
    source: "api",
    strategy: "percentage",
    versions: [{ version_id: versionId, percentage: 100 }],
    annotations: { "workers/triggered_by": "deployment" },
    created_on: expect.stringMatching(/^\d{4}-\d\d-\d\dT[\d:.]+Z$/),
  };
  const read = await getDeployment(name, id);
  expect(read).toEqual(expected);
  const { result } = await workers.listDeployments({
    account_id: accountId,
    script_name: name,
  });
  expect(result.deployments[0]).toEqual(read);
});

test("listDeployments lists the latest deployment first, and pages with page and per_page", async () => {
  const worker = workerName("dep-pages");
  await createWorker(worker);
  const version = await createVersion(worker, modules(okCode), {
    deploy: false,
  });
  const ids: string[] = [];
  for (let i = 0; i < 3; i++) {
    ids.push((await createDeployment(worker, all(version.id))).id);
  }
  const page = (n: number) =>
    workers.listDeployments({
      account_id: accountId,
      script_name: worker,
      page: n,
      per_page: 2,
    });
  const first = await page(1);
  expect(first.result.deployments.map((d) => d.id)).toEqual([ids[2], ids[1]]);
  expect(first.result_info).toEqual({
    page: 1,
    per_page: 2,
    count: 2,
    total_count: 3,
    total_pages: 2,
  });
  const second = await page(2);
  expect(second.result.deployments.map((d) => d.id)).toEqual([ids[0]]);
  expect(second.result_info).toEqual({
    page: 2,
    per_page: 2,
    count: 1,
    total_count: 3,
    total_pages: 2,
  });
});
