import fs from "node:fs";
import { expect, test } from "vitest";
import type { Blueprint, Call } from "../../schema/index.d.ts";
import {
  callsAreUsed,
  nonLifecycleCallsStandApart,
  referencesResolve,
  sensitiveIsInNonLifecycleCalls,
} from "../../cli/lib/checks/references.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { clients } from "../../cli/lib/writers/clients.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

// Fixture for a registry read via GET, plus a non-lifecycle MINT call that
// generates credentials.
const GET = "GET /accounts/{account_id}/registries";
const MINT = "POST /accounts/{account_id}/registries/{domain}/credentials";

const get = () =>
  call(GET, {
    clientFunction: "listRegistries",
    sends: [{ path: "account_id", field: "account_id", in: "path" }],
    returns: [{ path: "result[].domain", field: "domain" }],
  });

const mint = (parts: Partial<Call> = {}) =>
  call(MINT, {
    clientFunction: "makeCredentials",
    sends: [
      { path: "account_id", field: "account_id", in: "path" },
      { path: "domain", field: "domain", in: "path" },
      { path: "expiration_minutes", type: "integer", required: true },
    ],
    returns: [
      { path: "result.username", type: "string" },
      { path: "result.password", type: "string", sensitive: true },
    ],
    ...parts,
  });

const registry = (parts: Partial<Blueprint> = {}) =>
  blueprint("cloudflare/fixture/registry", {
    identity: { fields: ["account_id", "domain"], notes: [] },
    fields: [field("account_id"), field("domain", { returnedBy: [GET] })],
    calls: [get(), mint()],
    operations: [{ name: "read", steps: [{ oneOfCalls: [GET] }], notes: [] }],
    nonLifecycleCalls: [{ call: MINT, description: "Makes credentials." }],
    ...parts,
  });

const checked = (b: Blueprint) => {
  const subject = toSubject(file(b));
  return [
    callsAreUsed,
    referencesResolve,
    nonLifecycleCallsStandApart,
    sensitiveIsInNonLifecycleCalls,
  ].flatMap((check) => check(subject, [subject]));
};

test("the schema takes nonLifecycleCalls, and sensitive on an unmapped name in returns but not in sends", () => {
  expect(schemaErrors(registry())).toEqual([]);
  const sentSecret = registry({
    calls: [
      get(),
      mint({
        sends: [
          { path: "account_id", field: "account_id", in: "path" },
          { path: "domain", field: "domain", in: "path" },
          { path: "secret", type: "string", sensitive: true } as never,
        ],
      }),
    ],
  });
  expect(schemaErrors(sentSecret)).toEqual([
    expect.stringMatching(/^calls\[1\]\.sends\[2\]/),
  ]);
  expect(
    schemaErrors(registry({ nonLifecycleCalls: [{ call: MINT } as never] })),
  ).toEqual([expect.stringMatching(/^nonLifecycleCalls\[0\]\.description/)]);
});

test("a blueprint without nonLifecycleCalls still validates, as every blueprint did before", () => {
  const json = JSON.parse(
    fs.readFileSync("blueprints/cloudflare/r2/bucket.json", "utf8"),
  ) as Blueprint;
  expect(json.nonLifecycleCalls).toBeUndefined();
  expect(schemaErrors(json)).toEqual([]);
});

test("a call that only nonLifecycleCalls names is used, and one that nothing names is not", () => {
  expect(checked(registry())).toEqual([]);
  expect(checked(registry({ nonLifecycleCalls: [] }))).toEqual([
    `unused call in calls[]: ${MINT}`,
    `call ${MINT} returns result.password with sensitive, which only a call in nonLifecycleCalls has. Map a secret that the resource stores to a field with sensitive.`,
  ]);
});

test("nonLifecycleCalls refuses an unknown call, a repeated call, a step of an operation, a field's read call, and a call whose returns map a field", () => {
  expect(
    checked(
      registry({
        nonLifecycleCalls: [
          { call: MINT, description: "Makes credentials." },
          { call: "POST /x", description: "Unknown." },
        ],
      }),
    ),
  ).toEqual(["nonLifecycleCalls[1].call references unknown call: POST /x"]);
  expect(
    checked(
      registry({
        nonLifecycleCalls: [
          { call: MINT, description: "Makes credentials." },
          { call: MINT, description: "Again." },
        ],
      }),
    ),
  ).toEqual([`nonLifecycleCalls names the call more than once: ${MINT}`]);
  expect(
    checked(
      registry({
        nonLifecycleCalls: [
          { call: MINT, description: "Makes credentials." },
          { call: GET, description: "Reads." },
        ],
      }),
    ),
  ).toEqual([
    `nonLifecycleCalls names ${GET}, which is the returnedBy of the field domain. A call in nonLifecycleCalls is not part of an operation or a field.`,
    `nonLifecycleCalls names ${GET}, whose returns map result[].domain to the field domain. A call in nonLifecycleCalls returns no field.`,
  ]);
  expect(
    checked(
      registry({
        fields: [field("account_id"), field("domain")],
        operations: [
          { name: "read", steps: [{ oneOfCalls: [GET] }], notes: [] },
        ],
        calls: [
          call(GET, {
            clientFunction: "listRegistries",
            sends: [{ path: "account_id", field: "account_id", in: "path" }],
          }),
          mint(),
        ],
        nonLifecycleCalls: [
          { call: MINT, description: "Makes credentials." },
          { call: GET, description: "Reads." },
        ],
      }),
    ),
  ).toEqual([
    `nonLifecycleCalls names ${GET}, which is a step of the operation read. A call in nonLifecycleCalls is not part of an operation or a field.`,
  ]);
  expect(
    checked(
      registry({
        calls: [
          get(),
          mint({
            returns: [
              { path: "result.domain", field: "domain" },
              { path: "result.password", type: "string", sensitive: true },
            ],
          }),
        ],
      }),
    ),
  ).toEqual([
    `nonLifecycleCalls names ${MINT}, whose returns map result.domain to the field domain. A call in nonLifecycleCalls returns no field.`,
  ]);
});

test("the client has a method for a call in nonLifecycleCalls, which returns its secret as a string", async () => {
  const { generated, failed } = await clients([file(registry())]);
  expect(failed).toEqual(new Map());
  const source = generated
    .get("blueprints/cloudflare/fixture.ts")!
    .replace(/\s+/g, " ");
  expect(source).toContain(
    "export type MakeCredentialsInput = { account_id: string; domain: string; expiration_minutes: number; };",
  );
  expect(source).toContain(
    "export type MakeCredentialsOutput = { username: string; password: string };",
  );
  expect(source).toContain(
    `readonly makeCredentials = method< MakeCredentialsInput, MakeCredentialsOutput, Errors<"makeCredentials"> >( this, ${JSON.stringify(MINT)}`,
  );
});
