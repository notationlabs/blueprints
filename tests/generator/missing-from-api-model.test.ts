import { expect, test } from "vitest";
import type { Blueprint } from "../../schema/index.d.ts";
import { account } from "../../cli/lib/reports/coverage.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { blueprint, call, field } from "./fixtures.ts";

// Fixture service whose API model includes GET and DELETE, while ME is
// unlisted.
const GET = "GET /accounts/{account_id}/registries";
const DELETE = "DELETE /accounts/{account_id}/registries/{domain}";
const ME = "GET /accounts/{account_id}/me";
const model = [GET, DELETE];

const registry = (unlisted: boolean) =>
  blueprint("cloudflare/fixture/registry", {
    identity: { fields: ["account_id"], notes: [] },
    fields: [field("account_id", { returnedBy: [GET] })],
    calls: [
      call(GET, {
        clientFunction: "listRegistries",
        sends: [{ path: "account_id", field: "account_id", in: "path" }],
      }),
      call(ME, {
        clientFunction: "getMe",
        ...(unlisted ? { missingFromApiModel: true } : {}),
        sends: [{ path: "account_id", field: "account_id", in: "path" }],
        returns: [{ path: "result.external_account_id", type: "string" }],
      }),
    ],
    operations: [{ name: "read", steps: [{ oneOfCalls: [GET] }], notes: [] }],
    nonLifecycleCalls: [{ call: ME, description: "Reads the account." }],
  });

test("the schema takes missingFromApiModel: true on a call, and no other value", () => {
  expect(schemaErrors(registry(true))).toEqual([]);
  expect(schemaErrors(registry(false))).toEqual([]);
  const withFalse = registry(true) as Blueprint;
  (withFalse.calls[1] as { missingFromApiModel: unknown }).missingFromApiModel =
    false;
  expect(schemaErrors(withFalse)).toEqual([
    expect.stringMatching(/^calls\[1\]\.missingFromApiModel/),
  ]);
});

test("coverage accepts an unlisted call that the model lacks", () => {
  const { problems, unaccounted } = account(
    model,
    [{ id: "bp", operations: [GET, ME], missingFromApiModel: [ME] }],
    [{ reason: "Deletes.", operations: [DELETE] }],
  );
  expect(problems).toEqual([]);
  expect(unaccounted).toEqual([]);
});

test("coverage reports a call that the model lacks and that isn't unlisted", () => {
  const { problems } = account(
    model,
    [{ id: "bp", operations: [GET, ME], missingFromApiModel: [] }],
    [],
  );
  expect(problems).toEqual([
    `bp calls an operation that the provider's list doesn't have: ${ME}`,
  ]);
});

test("coverage reports an unlisted call that the model lists, with path parameters named differently", () => {
  const { problems } = account(
    model,
    [
      {
        id: "bp",
        operations: [GET, "DELETE /accounts/{a}/registries/{d}"],
        missingFromApiModel: ["DELETE /accounts/{a}/registries/{d}"],
      },
    ],
    [],
  );
  expect(problems).toEqual([
    "bp marks a call missingFromApiModel that the provider's list has: DELETE /accounts/{a}/registries/{d}",
  ]);
});

test("an unlisted call of one blueprint excuses only that blueprint's call", () => {
  const { problems } = account(
    model,
    [
      { id: "a", operations: [ME], missingFromApiModel: [ME] },
      { id: "b", operations: [ME], missingFromApiModel: [] },
    ],
    [],
  );
  expect(problems).toEqual([
    `b calls an operation that the provider's list doesn't have: ${ME}`,
  ]);
});
