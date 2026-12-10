import { test, expect, afterAll } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createVersion,
  createWorker,
  expectError,
  failure,
  modules,
  okCode,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";
import { deployments, eventually } from "./core-helpers.ts";

afterAll(removeWorkers);

const secretNames = async (name: string) =>
  (
    await workers.listScriptSecrets({
      account_id: accountId,
      script_name: name,
    })
  )
    .map((secret) => secret.name)
    .sort();

test("listScriptSecrets lists the secrets of the newest version, not the deployed one", async () => {
  const name = workerName("core-secrets");
  await createWorker(name);
  const deployed = await createVersion(name, {
    ...modules(okCode),
    bindings: [{ type: "secret_text", name: "S", text: "s" }],
  });
  await eventually(async () => expect(await secretNames(name)).toEqual(["S"]));

  await createVersion(
    name,
    {
      ...modules(okCode),
      bindings: [{ type: "secret_text", name: "T", text: "t" }],
    },
    { deploy: false },
  );
  await eventually(async () => expect(await secretNames(name)).toEqual(["T"]));
  // The deployed version, which has S and not T, still serves the Worker.
  const [latest] = await deployments(name);
  expect(latest!.versions).toEqual([
    { version_id: deployed.id, percentage: 100 },
  ]);
});

test("listScriptSecrets on a Worker without versions says that the Worker doesn't exist", async () => {
  const name = workerName("core-secrets-empty");
  await createWorker(name);
  expectError(
    await failure(
      workers.listScriptSecrets({ account_id: accountId, script_name: name }),
    ),
    CloudflareNotFoundError,
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
  );
});
