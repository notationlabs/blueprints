import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  createWorker,
  expectError,
  failure,
  removeWorkers,
  workerName,
} from "../helpers.ts";
import { readVersion, withBindings } from "./bindings-helpers.ts";

const name = workerName("bindings-names");

beforeAll(() => createWorker(name));

afterAll(removeWorkers);

const plain = (bindingName: string, text = "x") => ({
  type: "plain_text",
  name: bindingName,
  text,
});

const nameInUse = {
  kind: "invalid input",
  code: "10053",
  status: 400,
  message:
    "Binding name 'P' already in use. Please use a different name and try again.",
};

test("two bindings with the same name are refused", async () => {
  expectError(
    await failure(withBindings(name, [plain("P", "a"), plain("P", "b")])),
    CloudflareInvalidInputError,
    nameInUse,
  );
});

test("two bindings of different kinds with the same name are refused", async () => {
  expectError(
    await failure(
      withBindings(name, [plain("P"), { type: "json", name: "P", json: 1 }]),
    ),
    CloudflareInvalidInputError,
    nameInUse,
  );
});

test("a binding without a name is refused", async () => {
  expectError(
    await failure(withBindings(name, [plain("")])),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10052",
      status: 400,
      message: "Binding at index 0 must have a name.",
    },
  );
});

test("binding names that aren't JavaScript identifiers are accepted", async () => {
  const version = await withBindings(name, [
    plain("1a"),
    plain("a b"),
    plain("a-b"),
  ]);
  const expected = [plain("1a"), plain("a b"), plain("a-b")];
  expect(version.bindings).toEqual(expected);
  expect((await readVersion(name, version.id!)).bindings).toEqual(expected);
});
