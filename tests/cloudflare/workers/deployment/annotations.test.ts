import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  all,
  createDeployment,
  createVersion,
  createWorker,
  deploymentsOf,
  expectError,
  failure,
  getDeployment,
  modules,
  okCode,
  removeWorkers,
  workerName,
} from "./helpers.ts";

afterAll(removeWorkers);

const name = workerName("dep-notes");
let versionId: string;

beforeAll(async () => {
  await createWorker(name);
  versionId = (await createVersion(name, modules(okCode), { deploy: false }))
    .id;
});

// Creates a deployment with the message and reads back its annotations.
async function annotated(annotations: Record<string, string>) {
  const { id } = await createDeployment(name, all(versionId), { annotations });
  return (await getDeployment(name, id)).annotations;
}

test("workers/message is stored and returned beside workers/triggered_by", async () => {
  expect(await annotated({ "workers/message": "hello" })).toEqual({
    "workers/message": "hello",
    "workers/triggered_by": "deployment",
  });
});

test("a workers/triggered_by that the request sends is refused", async () => {
  const before = await deploymentsOf(name);
  expectError(
    await failure(
      createDeployment(name, all(versionId), {
        annotations: { "workers/triggered_by": "mine" },
      }),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10210",
      status: 400,
      message:
        'Invalid deployment: Invalid annotations: "workers/triggered_by" is not supported - check the request details and try again.',
    },
  );
  expect(await deploymentsOf(name)).toEqual(before);
});

test("a workers/message of 1000 bytes is kept whole", async () => {
  const message = "a".repeat(1000);
  expect(
    (await annotated({ "workers/message": message }))!["workers/message"],
  ).toBe(message);
});

test("a workers/message over 1000 bytes is cut to 997 bytes and `...`", async () => {
  expect(
    (await annotated({ "workers/message": "a".repeat(1001) }))![
      "workers/message"
    ],
  ).toBe("a".repeat(997) + "...");
});

test("a workers/message over 1000 bytes is cut at a character, so that it may come back shorter than 1000 bytes", async () => {
  // Each é is 2 bytes in UTF-8. 498 of them and `...` are 999 bytes.
  expect(
    (await annotated({ "workers/message": "é".repeat(600) }))![
      "workers/message"
    ],
  ).toBe("é".repeat(498) + "...");
});
