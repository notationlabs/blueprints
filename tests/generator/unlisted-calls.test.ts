import { expect, test } from "vitest";
import type { Blueprint } from "../../schema/index.d.ts";
import { account } from "../../cli/lib/reports/coverage.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { blueprint, call, field } from "./fixtures.ts";

// A service whose model lists GET and DELETE. ME is a call that the model
// doesn't list.
const GET = "GET /accounts/{account_id}/registries";
const DELETE = "DELETE /accounts/{account_id}/registries/{domain}";
const ME = "GET /accounts/{account_id}/me";
const model = [GET, DELETE];

const registry = (unlisted: boolean) =>
  blueprint("cloudflare/fixture/registry", {
    identity: { key: ["account_id"], notes: [] },
    fields: [field("account_id", { readCall: GET })],
    calls: [
      call(GET, {
        function: "listRegistries",
        sends: [{ path: "account_id", field: "account_id", in: "path" }],
      }),
      call(ME, {
        function: "getMe",
        ...(unlisted ? { unlisted: true } : {}),
        sends: [{ path: "account_id", field: "account_id", in: "path" }],
        returns: [{ path: "result.external_account_id", type: "string" }],
      }),
    ],
    operations: [{ name: "read", steps: [{ call: GET }], notes: [] }],
    otherCalls: [{ call: ME, description: "Reads the account." }],
  });

test("the schema takes unlisted: true on a call, and no other value", () => {
  expect(schemaErrors(registry(true))).toEqual([]);
  expect(schemaErrors(registry(false))).toEqual([]);
  const withFalse = registry(true) as Blueprint;
  (withFalse.calls[1] as { unlisted: unknown }).unlisted = false;
  expect(schemaErrors(withFalse)).toEqual([
    expect.stringMatching(/^calls\[1\]\.unlisted/),
  ]);
});

test("coverage accepts an unlisted call that the model lacks", () => {
  const { problems, unaccounted } = account(
    model,
    [{ id: "bp", operations: [GET, ME], unlisted: [ME] }],
    [{ reason: "Deletes.", operations: [DELETE] }],
  );
  expect(problems).toEqual([]);
  expect(unaccounted).toEqual([]);
});

test("coverage reports a call that the model lacks and that isn't unlisted", () => {
  const { problems } = account(
    model,
    [{ id: "bp", operations: [GET, ME], unlisted: [] }],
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
        unlisted: ["DELETE /accounts/{a}/registries/{d}"],
      },
    ],
    [],
  );
  expect(problems).toEqual([
    "bp marks a call unlisted that the provider's list has: DELETE /accounts/{a}/registries/{d}",
  ]);
});

test("an unlisted call of one blueprint excuses only that blueprint's call", () => {
  const { problems } = account(
    model,
    [
      { id: "a", operations: [ME], unlisted: [ME] },
      { id: "b", operations: [ME], unlisted: [] },
    ],
    [],
  );
  expect(problems).toEqual([
    `b calls an operation that the provider's list doesn't have: ${ME}`,
  ]);
});
