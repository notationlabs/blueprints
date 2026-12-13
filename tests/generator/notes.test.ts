import { expect, test } from "vitest";
import type { Note } from "../../schema/index.d.ts";
import { noteTargetsExist } from "../../cli/lib/checks/proofs.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { blueprint, field, file } from "./fixtures.ts";

const proof: Note["proof"] = { source: "https://example.com/docs" };

const thing = (note: Partial<Note>) =>
  blueprint("cloudflare/fixture/thing", {
    fields: [
      field("id", {
        constraints: "1 to 10 characters.",
        notes: [{ behaviour: "It does.", ...note } as Note],
      }),
    ],
  });

const errors = (note: Partial<Note>) =>
  schemaErrors(thing(note)).filter((error) => error.startsWith("fields[0]"));

test("a note says whether it is verified, assumed or unverified", () => {
  expect(errors({ status: "verified", proof })).toEqual([]);
  expect(errors({ status: "assumed", proof })).toEqual([]);
  expect(
    errors({
      status: "unverified",
      testBlockedBy: "needs-long-wait",
      testBlockReason: "It takes a month.",
    }),
  ).toEqual([]);
  expect(errors({ proof })).not.toEqual([]);
});

test("a verified or assumed note needs a proof", () => {
  for (const status of ["verified", "assumed"] as const) {
    expect(errors({ status })).toEqual([
      "fields[0].notes[0]: A `verified` or `assumed` note must include `proof`.",
    ]);
  }
});

test("an unverified note says what blocks its test, and has no proof", () => {
  const message =
    "fields[0].notes[0]: An `unverified` note must include `testBlockedBy` and `testBlockReason`, and cannot include `appliesTo` or `proof`.";
  const blocked = {
    status: "unverified",
    testBlockedBy: "needs-long-wait",
    testBlockReason: "It takes a month.",
  } as const;
  expect(errors({ status: "unverified" })).toEqual([message]);
  expect(errors({ ...blocked, proof })).toEqual([message]);
  expect(errors({ ...blocked, appliesTo: "constraints" })).toEqual([message]);
});

test("a note's appliesTo names a property beside the note", () => {
  const problems = (appliesTo: string) => {
    const subject = toSubject(
      file(thing({ appliesTo, status: "verified", proof })),
    );
    return noteTargetsExist(subject, [subject]);
  };
  expect(problems("constraints")).toEqual([]);
  expect(problems("values")).toEqual([
    "fields[0]: note's appliesTo does not exist: values",
  ]);
});
