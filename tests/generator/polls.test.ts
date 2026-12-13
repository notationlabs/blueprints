import { expect, test } from "vitest";
import type { Step } from "../../schema/index.d.ts";
import { pollCallsReturn } from "../../cli/lib/checks/operations.ts";
import { referencesResolve } from "../../cli/lib/checks/references.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

// Fixture modeled on a Containers application, whose GET gives
// `active_rollout_id` while a rollout runs and leaves it out once it ends.
const ROLLOUT = "POST /things/{id}/rollouts";
const GET = "GET /things/{id}";

const things = (poll: Step["poll"]) =>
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
        clientFunction: "rollOut",
        sends: [{ path: "id", field: "id", in: "path" }],
      }),
      call(GET, {
        clientFunction: "getThing",
        sends: [{ path: "id", field: "id", in: "path" }],
        returns: [
          { path: "result.active_rollout_id", field: "active_rollout_id" },
          { path: "result.status", field: "status" },
        ],
      }),
    ],
    operations: [
      { name: "update", steps: [{ oneOfCalls: [ROLLOUT], poll }], notes: [] },
      { name: "read", steps: [{ oneOfCalls: [GET] }], notes: [] },
    ],
  });

const checked = (poll: Step["poll"]) => {
  const subject = toSubject(file(things(poll)));
  return [
    ...referencesResolve(subject, [subject]),
    ...pollCallsReturn(subject, [subject]),
  ];
};

test("a poll's succeedsWhen is a list of values, or absent, which ends the poll when the answer leaves the field out", () => {
  expect(
    schemaErrors(
      things({
        call: GET,
        field: "active_rollout_id",
        succeedsWhen: { absent: true },
      }),
    ),
  ).toEqual([]);
  expect(
    schemaErrors(
      things({ call: GET, field: "status.ssl", succeedsWhen: ["active"] }),
    ),
  ).toEqual([]);
  for (const succeedsWhen of [
    { absent: false },
    {},
    { absent: true, values: [] },
  ]) {
    expect(
      schemaErrors(
        things({
          call: GET,
          field: "active_rollout_id",
          succeedsWhen,
        } as never),
      ),
    ).toEqual(
      expect.arrayContaining([
        expect.stringMatching(
          /^operations\[0\]\.steps\[0\]\.poll\.succeedsWhen/,
        ),
      ]),
    );
  }
});

test("a poll's call returns the poll's field or a field that it is inside", () => {
  expect(
    checked({
      call: GET,
      field: "active_rollout_id",
      succeedsWhen: { absent: true },
    }),
  ).toEqual([]);
  expect(
    checked({ call: GET, field: "status.ssl", succeedsWhen: ["active"] }),
  ).toEqual([]);
  expect(
    checked({ call: GET, field: "name", succeedsWhen: { absent: true } }),
  ).toEqual([
    `operation update step ${ROLLOUT} polls name, which its poll's call ${GET} doesn't return`,
  ]);
  expect(
    checked({ call: ROLLOUT, field: "active_rollout_id", succeedsWhen: ["x"] }),
  ).toEqual([
    `operation update step ${ROLLOUT} polls active_rollout_id, which its poll's call ${ROLLOUT} doesn't return`,
  ]);
});
