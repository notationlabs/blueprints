import { afterAll, expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import {
  accountId,
  createVersion,
  createWorker,
  getVersion,
  modules,
  okCode,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";
import { eventually } from "./core-helpers.ts";

afterAll(removeWorkers);

test("the POST, the PATCH, the GETs, the list and the DELETE of versions, and the calls of a Worker's secrets, settings and namespaces, answer without the account_id, the worker_id and the keys of secret_key bindings", async () => {
  const script_name = workerName("ver-never-returned");
  const worker = await createWorker(script_name);
  const at = { account_id: accountId, worker_id: worker.id };
  const key_base64 = Buffer.from("bp-never-returned-key-of-32-byte").toString(
    "base64",
  );
  const key_jwk = { kty: "oct", alg: "HS256", k: "YnAtbmV2ZXItcmV0dXJuZWQ" };
  const created = await createVersion(worker.id, {
    ...modules(okCode),
    bindings: [
      {
        type: "secret_key",
        name: "K",
        algorithm: { name: "HMAC", hash: "SHA-256" },
        format: "raw",
        usages: ["sign"],
        key_base64,
      },
      {
        type: "secret_key",
        name: "J",
        algorithm: { name: "HMAC", hash: "SHA-256" },
        format: "jwk",
        usages: ["sign"],
        key_jwk,
      },
    ],
  });
  await eventually(async () =>
    expect((await workers.getLatestVersion(at)).id).toBe(created.id),
  );
  const script = { account_id: accountId, script_name };
  // The settings can be edited only while the latest version is deployed.
  const edited = await workers.editScriptSettings({
    ...script,
    settings: { compatibility_flags: ["nodejs_compat"] },
  });
  // Neither the newest version nor a deployed one can be deleted, so the patch
  // below makes a version after this one.
  const undeployed = await createVersion(worker.id, modules(okCode), {
    deploy: false,
  });
  await eventually(async () =>
    expect((await workers.getLatestVersion(at)).id).toBe(undeployed.id),
  );
  const listed = await workers.listVersions(at);
  expect(listed.result.length).toBeGreaterThan(0);
  const read = await getVersion(worker.id, created.id);
  expect(JSON.stringify(read)).toContain("secret_key");
  const patched = await workers.patchLatestVersion({
    ...at,
    compatibility_flags: ["nodejs_compat"],
  } as never);
  expectLeftOut(
    {
      createVersion: created,
      getVersion: read,
      getLatestVersion: await workers.getLatestVersion(at),
      listVersions: listed,
      patchLatestVersion: patched,
      listScriptSecrets: await workers.listScriptSecrets(script),
      editScriptSettings: edited,
      listDurableObjectNamespaces: await workers.listDurableObjectNamespaces({
        account_id: accountId,
      }),
      deleteVersion: await workers.deleteVersion({
        ...at,
        version_id: undeployed.id,
      }),
    },
    { ...at, key_base64, key_jwk, k: key_jwk.k },
  );
});
