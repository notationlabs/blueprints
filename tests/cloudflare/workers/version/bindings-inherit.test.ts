import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  createVersion,
  createWorker,
  expectError,
  failure,
  modules,
  okCode,
  removeWorkers,
  workerName,
} from "../helpers.ts";
import { readVersion, withBindings } from "./bindings-helpers.ts";

// An inherit binding takes a binding of another version of the Worker: by
// default the newest version, whether or not it is deployed. The tests run in
// order.

const name = workerName("bindings-inherit");
const other = workerName("bindings-inherit-other");
let deployed: string;
let otherVersion: string;

const plain = (bindingName: string, text: string) => ({
  type: "plain_text",
  name: bindingName,
  text,
});

beforeAll(async () => {
  await createWorker(name);
  await createWorker(other);
  otherVersion = (
    await createVersion(other, {
      ...modules(okCode),
      bindings: [plain("P", "other")],
    })
  ).id!;
  deployed = (
    await createVersion(name, {
      ...modules(okCode),
      bindings: [plain("P", "deployed"), plain("Q", "q deployed")],
    })
  ).id!;
  // The newest version, which isn't deployed.
  await withBindings(name, [plain("P", "newest"), plain("Q", "q newest")]);
});

afterAll(removeWorkers);

test("an inherit binding takes the binding of the newest version, not of the deployed one", async () => {
  const version = await withBindings(name, [
    { type: "inherit", name: "P" },
    { type: "inherit", name: "Q" },
  ]);
  const expected = [plain("P", "newest"), plain("Q", "q newest")];
  expect(version.bindings).toEqual(expected);
  expect((await readVersion(name, version.id!)).bindings).toEqual(expected);
});

test("an inherit binding with version_id takes the binding of that version", async () => {
  const version = await withBindings(name, [
    { type: "inherit", name: "P", version_id: deployed },
    { type: "inherit", name: "Q" },
  ]);
  const expected = [plain("P", "deployed"), plain("Q", "q newest")];
  expect(version.bindings).toEqual(expected);
  expect((await readVersion(name, version.id!)).bindings).toEqual(expected);
});

test("an inherit binding with old_name takes the binding of that name under its own name", async () => {
  const version = await withBindings(name, [
    { type: "inherit", name: "R", old_name: "P" },
    { type: "inherit", name: "S", old_name: "Q", version_id: deployed },
  ]);
  const expected = [plain("R", "deployed"), plain("S", "q deployed")];
  expect(version.bindings).toEqual(expected);
  expect((await readVersion(name, version.id!)).bindings).toEqual(expected);
});

test("an inherit binding with old_name of a name that the version doesn't have is refused", async () => {
  // The newest version has R and S, not P.
  expectError(
    await failure(
      withBindings(name, [{ type: "inherit", name: "T", old_name: "P" }]),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10057",
      status: 400,
      message:
        "inherit binding 'T' is invalid: version '{version_id}' does not have binding named 'P'",
    },
  );
});

test("an inherit binding with version_id of a version that doesn't exist is refused", async () => {
  const missing = "00000000-0000-4000-8000-000000000000";
  expectError(
    await failure(
      withBindings(name, [{ type: "inherit", name: "P", version_id: missing }]),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10057",
      status: 400,
      message: `inherit binding 'P' is invalid: version '${missing}' does not exist`,
    },
  );
});

test("an inherit binding with version_id of another Worker's version is refused as a version that doesn't exist", async () => {
  expectError(
    await failure(
      withBindings(name, [
        { type: "inherit", name: "P", version_id: otherVersion },
      ]),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10057",
      status: 400,
      message: `inherit binding 'P' is invalid: version '${otherVersion}' does not exist`,
    },
  );
});

test("an inherit binding with a version_id that isn't a version id is refused", async () => {
  expectError(
    await failure(
      withBindings(name, [{ type: "inherit", name: "P", version_id: "nope" }]),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10057",
      status: 400,
      message:
        "inherit binding 'P' is invalid: 'version_id' value 'nope' is invalid, expected a UUID, UUID prefix (minimum length 8), or the literal 'latest'",
    },
  );
});
