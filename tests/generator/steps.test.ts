import { expect, test } from "vitest";
import type { Operation } from "../../schema/index.d.ts";
import { uniqueSteps } from "../../cli/lib/checks/duplicates.ts";
import {
  dependsOnNamesSteps,
  stepsAreOrdered,
} from "../../cli/lib/checks/operations.ts";
import {
  callsAreUsed,
  referencesResolve,
} from "../../cli/lib/checks/references.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { callErrors } from "../../cli/lib/queries/errors.ts";
import { blueprint, call, file } from "./fixtures.ts";

// Fixture modeled on Secrets Store, which supports both single-item and batch
// deletes.
const DELETE = "DELETE /things/{id}";
const DELETE_MANY = "DELETE /things";
const TAG = "POST /things/{id}/tag";

const things = (operations: Operation[]) =>
  blueprint("cloudflare/fixture/thing", {
    calls: [
      call(DELETE, { sends: [{ path: "id", field: "id", in: "path" }] }),
      call(DELETE_MANY, {
        sends: [
          { path: "ids", type: "list<string>", required: true },
          { path: "ids[]", field: "id" },
        ],
      }),
      call(TAG),
    ],
    operations,
    errors: [{ code: "9", kind: "not found" }],
  });

const checked = (operations: Operation[]) => {
  const subject = toSubject(file(things(operations)));
  return [
    ...callsAreUsed(subject, [subject]),
    ...referencesResolve(subject, [subject]),
    ...uniqueSteps(subject, [subject]),
    ...dependsOnNamesSteps(subject, [subject]),
    ...stepsAreOrdered(subject, [subject]),
  ];
};

const del = (steps: Operation["steps"], parts: Partial<Operation> = {}) => ({
  name: "delete" as const,
  steps,
  notes: [],
  ...parts,
});

test("a step that names a list of calls uses each of them, and a list that names an unknown call is refused", () => {
  expect(
    checked([
      del([{ oneOfCalls: [DELETE, DELETE_MANY] }, { oneOfCalls: [TAG] }]),
    ]),
  ).toEqual([]);
  expect(
    checked([del([{ oneOfCalls: [DELETE] }, { oneOfCalls: [TAG] }])]),
  ).toEqual([`unused call in calls[]: ${DELETE_MANY}`]);
  expect(
    checked([
      del([
        { oneOfCalls: [DELETE, DELETE_MANY, "DELETE /x"] },
        { oneOfCalls: [TAG] },
      ]),
    ]),
  ).toEqual(["operation delete references unknown call: DELETE /x"]);
});

test("a call is a step of an operation once, whether alone or in a step's list", () => {
  expect(
    checked([
      del([
        { oneOfCalls: [DELETE, DELETE_MANY] },
        { oneOfCalls: [DELETE_MANY] },
        { oneOfCalls: [TAG] },
      ]),
    ]),
  ).toEqual([
    `operation delete has more than one step for call: ${DELETE_MANY}`,
  ]);
});

test("dependsOn may name any call of a step's list, and each call of the list depends on the step's dependsOn", () => {
  const proof = { source: "https://example.com" };
  expect(
    checked([
      del([
        { oneOfCalls: [DELETE, DELETE_MANY] },
        { oneOfCalls: [TAG], dependsOn: { calls: [DELETE_MANY], proof } },
      ]),
    ]),
  ).toEqual([]);
  expect(
    checked([
      del([
        {
          oneOfCalls: [DELETE, DELETE_MANY],
          dependsOn: { calls: [TAG], proof },
        },
        { oneOfCalls: [TAG], dependsOn: { calls: [DELETE_MANY], proof } },
      ]),
    ]),
  ).toEqual([
    `operation delete has steps that depend on each other: ${TAG} -> ${DELETE_MANY} -> ${TAG}`,
  ]);
});

test("an operation's onCreateIfExists error applies to each call of a step's list", () => {
  const b = things([
    {
      name: "create",
      steps: [{ oneOfCalls: [DELETE, DELETE_MANY] }],
      onCreateIfExists: {
        error: { code: "9", kind: "not found", message: "gone" },
      },
      notes: [],
    },
  ]);
  const messages = (name: string) =>
    callErrors(
      b,
      b.calls.find((c) => c.name === name)!,
    ).map((e) => e.message);
  expect(messages(DELETE)).toEqual(["gone", undefined]);
  expect(messages(DELETE_MANY)).toEqual(["gone", undefined]);
  expect(messages(TAG)).toEqual([undefined]);
});
