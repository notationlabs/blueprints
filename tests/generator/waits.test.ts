import { expect, test } from "vitest";
import type { Step } from "../../schema/index.d.ts";
import { waitCallsReturn } from "../../cli/lib/checks/operations.ts";
import { referencesResolve } from "../../cli/lib/checks/references.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

// Fixture modeled on a Containers application, whose GET gives
// `active_rollout_id` while a rollout runs and leaves it out once it ends.
const ROLLOUT = "POST /things/{id}/rollouts";
const GET = "GET /things/{id}";

const things = (wait: Step["wait"]) =>
  blueprint("cloudflare/fixture/thing", {
    fields: [
      field("id"),
      field("active_rollout_id", { role: "output" }),
      field("status", {
        type: "object",
        role: "output",
        fields: [field("ssl")],
      }),
      field("name"),
    ],
    calls: [
      call(ROLLOUT, {
        function: "rollOut",
        sends: [{ path: "id", field: "id", in: "path" }],
      }),
      call(GET, {
        function: "getThing",
        sends: [{ path: "id", field: "id", in: "path" }],
        returns: [
          { path: "result.active_rollout_id", field: "active_rollout_id" },
          { path: "result.status", field: "status" },
        ],
      }),
    ],
    operations: [
      { name: "update", steps: [{ call: ROLLOUT, wait }], notes: [] },
      { name: "read", steps: [{ call: GET }], notes: [] },
    ],
  });

const checked = (wait: Step["wait"]) => {
  const subject = toSubject(file(things(wait)));
  return [
    ...referencesResolve(subject, [subject]),
    ...waitCallsReturn(subject, [subject]),
  ];
};

test("a wait's until is a list of values, or absent, which ends the wait when the poll leaves the field out", () => {
  expect(
    schemaErrors(
      things({
        call: GET,
        field: "active_rollout_id",
        until: { absent: true },
      }),
    ),
  ).toEqual([]);
  expect(
    schemaErrors(things({ call: GET, field: "status.ssl", until: ["active"] })),
  ).toEqual([]);
  for (const until of [{ absent: false }, {}, { absent: true, values: [] }]) {
    expect(
      schemaErrors(
        things({ call: GET, field: "active_rollout_id", until } as never),
      ),
    ).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^operations\[0\]\.steps\[0\]\.wait\.until/),
      ]),
    );
  }
});

test("a wait's call returns the wait's field or a field that it is inside", () => {
  expect(
    checked({ call: GET, field: "active_rollout_id", until: { absent: true } }),
  ).toEqual([]);
  expect(
    checked({ call: GET, field: "status.ssl", until: ["active"] }),
  ).toEqual([]);
  expect(
    checked({ call: GET, field: "name", until: { absent: true } }),
  ).toEqual([
    `operation update step ${ROLLOUT} waits on name, which its wait's call ${GET} doesn't return`,
  ]);
  expect(
    checked({ call: ROLLOUT, field: "active_rollout_id", until: ["x"] }),
  ).toEqual([
    `operation update step ${ROLLOUT} waits on active_rollout_id, which its wait's call ${ROLLOUT} doesn't return`,
  ]);
});
