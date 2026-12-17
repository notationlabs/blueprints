import fs from "node:fs";
import { expect, test } from "vitest";
import type { Blueprint } from "../../schema/index.d.ts";
import { uniqueErrors } from "../../cli/lib/checks/duplicates.ts";
import { errorsAreMatchable } from "../../cli/lib/checks/errors.ts";
import { referencesResolve } from "../../cli/lib/checks/references.ts";
import { schemaErrors } from "../../cli/lib/checks/schema.ts";
import { toSubject } from "../../cli/lib/checks/subject.ts";
import { callErrors } from "../../cli/lib/queries/errors.ts";
import { blueprint, call, field, file } from "./fixtures.ts";

const CREATE = "POST /things";
const UPDATE = "PATCH /things/{id}";
const GET = "GET /things/{id}";

const invalid = {
  code: "1",
  kind: "invalid input",
  status: 400,
  message: "Invalid: {reason}",
} as const;

const fixture = (fields: Parameters<typeof field>[1][]) =>
  blueprint("cloudflare/fixture/thing", {
    fields: fields.map((parts, i) =>
      field(`f${i}`, {
        setOnCreateBy: [CREATE],
        updatedBy: [UPDATE],
        ...parts,
      }),
    ),
    calls: [call(CREATE), call(UPDATE), call(GET)],
    errors: [invalid],
  });

const messages = (b: ReturnType<typeof fixture>, name: string) =>
  callErrors(
    b,
    b.calls.find((c) => c.name === name)!,
  ).map((e) => e.message);

test("a rejected input's message comes before the entry in errors, with the entry's status", () => {
  const b = fixture([
    {
      rejectedInputs: [
        {
          valueOrPattern: "x",
          error: { code: "1", kind: "invalid input", message: "Invalid: x" },
        },
      ],
    },
  ]);
  expect(callErrors(b, b.calls[0]!)).toEqual([
    { kind: "invalid input", code: "1", status: 400, message: "Invalid: x" },
    invalid,
  ]);
});

test("a rejected input without calls applies to the calls that set the field, and a rejected input with calls to those calls", () => {
  const b = fixture([
    {
      rejectedInputs: [
        {
          valueOrPattern: "x",
          error: { code: "1", kind: "invalid input", message: "Invalid: x" },
        },
        {
          valueOrPattern: "y",
          calls: [UPDATE],
          error: { code: "1", kind: "invalid input", message: "Invalid: y" },
        },
      ],
    },
  ]);
  expect(messages(b, CREATE)).toEqual(["Invalid: x", invalid.message]);
  expect(messages(b, UPDATE)).toEqual([
    "Invalid: x",
    "Invalid: y",
    invalid.message,
  ]);
  expect(messages(b, GET)).toEqual([invalid.message]);
});

test("a rejected input, uniqueBy rule or whenMissing of a nested field without setting calls applies to the calls that set the field it is inside", () => {
  const error = (message: string) => ({
    code: "1",
    kind: "invalid input" as const,
    message,
  });
  const b = fixture([
    {
      type: "list<object>",
      setOnCreateBy: undefined,
      updatedBy: [UPDATE],
      fields: [
        field("name", {
          rejectedInputs: [{ valueOrPattern: "x", error: error("Invalid: x") }],
          references: {
            resource: "other",
            field: "id",
            whenMissing: { result: "refused", error: error("Invalid: gone") },
          },
        }),
        field("entries", {
          type: "list<object>",
          fields: [field("id")],
          uniqueBy: [{ fields: ["id"], error: error("Invalid: twice") }],
        }),
      ],
    },
  ]);
  expect(messages(b, UPDATE)).toEqual([
    "Invalid: x",
    "Invalid: gone",
    "Invalid: twice",
    invalid.message,
  ]);
  expect(messages(b, CREATE)).toEqual([invalid.message]);
  expect(messages(b, GET)).toEqual([invalid.message]);
});

test("a reference applies only to the calls that its entry in errors lists", () => {
  const b = fixture([
    {
      rejectedInputs: [
        {
          valueOrPattern: "x",
          error: { code: "1", kind: "invalid input", message: "Invalid: x" },
        },
      ],
    },
  ]);
  b.errors = [{ ...invalid, calls: [UPDATE] }];
  expect(messages(b, CREATE)).toEqual([]);
  expect(messages(b, UPDATE)).toEqual(["Invalid: x", invalid.message]);
});

test("a reference without a message, or with the message of its entry, adds no entry", () => {
  const b = fixture([
    {
      requiredBy: [
        { call: CREATE, error: { code: "1", kind: "invalid input" } },
      ],
      rejectedInputs: [{ valueOrPattern: "x", error: { ...invalid } }],
    },
  ]);
  expect(messages(b, CREATE)).toEqual([invalid.message]);
});

test("the same message from two references gives one entry", () => {
  const ref = {
    code: "1",
    kind: "invalid input",
    message: "Invalid: x",
  } as const;
  const b = fixture([
    { rejectedInputs: [{ valueOrPattern: "x", error: ref }] },
    { uniqueBy: [{ fields: ["a"], error: ref }] },
  ]);
  expect(messages(b, CREATE)).toEqual(["Invalid: x", invalid.message]);
});

test("required, uniqueBy, precondition and whenMissing errors apply to their calls", () => {
  const ref = (message: string) =>
    ({ code: "1", kind: "invalid input", message }) as const;
  const b = fixture([
    { requiredBy: [{ call: UPDATE, error: ref("required") }] },
    { uniqueBy: [{ fields: ["a"], error: ref("unique") }] },
    { precondition: { calls: [UPDATE], error: ref("precondition") } },
    {
      references: {
        resource: "cloudflare/fixture/other",
        field: "id",
        whenMissing: { result: "refused", error: ref("missing") },
      },
    },
  ]);
  expect(messages(b, CREATE)).toEqual(["unique", "missing", invalid.message]);
  expect(messages(b, UPDATE)).toEqual([
    "required",
    "unique",
    "precondition",
    "missing",
    invalid.message,
  ]);
});

test("a call's notFound error, the create operation's onCreateIfExists and reuseDelay errors, and a limit's error apply to their calls", () => {
  const notFound = { code: "2", kind: "not found", status: 404 } as const;
  const exists = { code: "3", kind: "already exists", status: 409 } as const;
  const b = blueprint("cloudflare/fixture/thing", {
    identity: {
      fields: ["id"],
      notes: [],
      reuseDelay: {
        seconds: 60,
        error: { code: "3", kind: "already exists", message: "reused" },
      },
    },
    calls: [
      call(CREATE),
      call(GET, {
        notFound: { error: { code: "2", kind: "not found", message: "gone" } },
      }),
    ],
    operations: [
      {
        name: "create",
        steps: [{ oneOfCalls: [CREATE] }],
        onCreateIfExists: {
          error: { code: "3", kind: "already exists", message: "taken" },
        },
        notes: [],
      },
    ],
    limits: [
      {
        scope: "resource",
        measure: "things",
        max: "1",
        error: { code: "1", kind: "invalid input", message: "too many" },
      },
    ],
    errors: [invalid, notFound, exists],
  });
  const [create, get] = b.calls as [
    ReturnType<typeof call>,
    ReturnType<typeof call>,
  ];
  expect(callErrors(b, create).map((e) => e.message)).toEqual([
    "taken",
    "reused",
    "too many",
    invalid.message,
    undefined,
    undefined,
  ]);
  expect(callErrors(b, get)).toEqual([
    { ...notFound, message: "gone" },
    { ...invalid, message: "too many" },
    invalid,
    notFound,
    exists,
  ]);
});

test("an entry has callMayHaveApplied when its error in errors gives it, and a rejected input's entry has its error's", () => {
  const b = blueprint("cloudflare/fixture/thing", {
    fields: [
      field("f0", {
        setOnCreateBy: [CREATE],
        rejectedInputs: [
          {
            valueOrPattern: "x",
            error: { code: "1", kind: "invalid input", message: "Invalid: x" },
          },
        ],
      }),
    ],
    calls: [call(CREATE)],
    errors: [
      { ...invalid, callMayHaveApplied: { value: false } },
      {
        code: "2",
        kind: "retry",
        status: 500,
        callMayHaveApplied: { value: true },
      },
      { code: "3", kind: "quota", status: 400 },
    ],
  });
  const entries = callErrors(b, b.calls[0]!);
  expect(entries).toEqual([
    { ...invalid, message: "Invalid: x", callMayHaveApplied: false },
    { ...invalid, callMayHaveApplied: false },
    { code: "2", kind: "retry", status: 500, callMayHaveApplied: true },
    { code: "3", kind: "quota", status: 400 },
  ]);
  expect("callMayHaveApplied" in JSON.parse(JSON.stringify(entries[3]))).toBe(
    false,
  );
});

test("two entries with the same code, status and message are refused on a call that both apply to, also when their kinds differ", () => {
  const conflict = { code: "2", status: 409, message: "Busy." } as const;
  const errorsOn = (retryCalls?: [string, ...string[]]) =>
    uniqueErrors(
      toSubject(
        file(
          blueprint("cloudflare/fixture/thing", {
            calls: [call(CREATE), call(UPDATE)],
            errors: [
              { ...conflict, kind: "retry", calls: retryCalls },
              { ...conflict, kind: "refused", calls: [UPDATE] },
            ],
          }),
        ),
      ),
      [],
    );
  const error = `error 2 with message "Busy." has more than one entry, of the kinds "refused" (status 409), "retry" (status 409), on the calls ${UPDATE}`;
  expect(errorsOn()).toEqual([error]);
  expect(errorsOn([CREATE, UPDATE])).toEqual([error]);
  expect(errorsOn([CREATE])).toEqual([]);
});

test("an entry that a reference gives a message of its own is refused when another entry of its calls has the same code, status and message, once for all those calls", () => {
  const b = fixture([
    {
      rejectedInputs: [
        {
          valueOrPattern: "x",
          error: { code: "1", kind: "invalid input", message: "Invalid: x" },
        },
      ],
    },
  ]);
  b.errors.push({
    code: "1",
    kind: "refused",
    status: 400,
    message: "Invalid: x",
  });
  expect(uniqueErrors(toSubject(file(b)), [])).toEqual([
    `error 1 with message "Invalid: x" has more than one entry, of the kinds "invalid input" (status 400), "refused" (status 400), on the calls ${CREATE}, ${UPDATE}`,
  ]);
});

test("an entry without a status is refused beside an entry with the same code and message, whatever its status", () => {
  const errorsOn = (status: number | undefined) =>
    uniqueErrors(
      toSubject(
        file(
          blueprint("cloudflare/fixture/thing", {
            calls: [call(CREATE)],
            errors: [
              { code: "2", kind: "retry", status: 409, message: "Busy." },
              { code: "2", kind: "refused", status, message: "Busy." },
            ],
          }),
        ),
      ),
      [],
    );
  expect(errorsOn(undefined)).toEqual([
    `error 2 with message "Busy." has more than one entry, of the kinds "refused" (any status), "retry" (status 409), on the calls ${CREATE}`,
  ]);
  expect(errorsOn(429)).toEqual([]);
});

test("two entries without a code that are the same apart from their calls are refused", () => {
  const busy = { kind: "retry", status: 409, message: "Busy." } as const;
  expect(
    uniqueErrors(
      toSubject(
        file(
          blueprint("cloudflare/fixture/thing", {
            calls: [call(CREATE), call(UPDATE)],
            errors: [busy, { ...busy, calls: [UPDATE] }],
          }),
        ),
      ),
      [],
    ),
  ).toEqual([
    `error without a code with message "Busy." has more than one entry, of the kinds "retry" (status 409), "retry" (status 409), on the calls ${UPDATE}`,
  ]);
});

test("two entries with the same code and kind are reported once", () => {
  const busy = { code: "2", kind: "retry", message: "Busy." } as const;
  expect(
    uniqueErrors(
      toSubject(
        file(
          blueprint("cloudflare/fixture/thing", {
            calls: [call(CREATE)],
            errors: [busy, { ...busy, status: 409 }],
          }),
        ),
      ),
      [],
    ),
  ).toEqual(['error 2 has more than one entry of the kind "retry"']);
});

test("different calls can return the same code and kind with different messages", () => {
  const b = fixture([
    {
      rejectedInputs: [
        {
          valueOrPattern: "x",
          calls: [UPDATE],
          error: {
            code: "1",
            kind: "invalid input",
            message: "Invalid change: x",
          },
        },
      ],
    },
  ]);
  b.errors = [
    { ...invalid, calls: [CREATE] },
    {
      ...invalid,
      calls: [UPDATE],
      status: 422,
      message: "Invalid change: {reason}",
    },
  ];
  const subject = toSubject(file(b));
  expect(uniqueErrors(subject, [subject])).toEqual([]);
  expect(messages(b, CREATE)).toEqual([invalid.message]);
  expect(messages(b, GET)).toEqual([]);
  expect(callErrors(b, b.calls[1]!)).toEqual([
    { ...invalid, status: 422, message: "Invalid change: x" },
    { ...invalid, status: 422, message: "Invalid change: {reason}" },
  ]);
});

test("repeated error codes of one kind need distinct messages and disjoint calls", () => {
  for (const second of [
    { ...invalid, message: "Bad change" },
    { ...invalid, calls: [UPDATE, CREATE], message: "Bad change" },
    { ...invalid, calls: [UPDATE], message: undefined },
    { ...invalid, calls: [UPDATE] },
  ] satisfies Blueprint["errors"]) {
    const b = fixture([]);
    b.errors = [{ ...invalid, calls: [CREATE] }, second];
    const subject = toSubject(file(b));
    expect(uniqueErrors(subject, [subject])).toEqual([
      'error 1 has more than one entry of the kind "invalid input"',
    ]);
  }
});

test("a requiredWhen error applies to the calls that set the field, or to those that set the field it is inside", () => {
  const ref = (message: string) =>
    ({ code: "1", kind: "invalid input", message }) as const;
  const when = { field: "f1[].kind", is: ["a"] };
  const b = fixture([
    { requiredWhen: { ...when, error: ref("top") }, updatedBy: undefined },
    {
      type: "list<object>",
      setOnCreateBy: undefined,
      fields: [
        field("kind"),
        field("name", { requiredWhen: { ...when, error: ref("nested") } }),
      ],
    },
  ]);
  expect(messages(b, CREATE)).toEqual(["top", invalid.message]);
  expect(messages(b, UPDATE)).toEqual(["nested", invalid.message]);
  expect(messages(b, GET)).toEqual([invalid.message]);
});

test("a requiredWhen error must name an entry in errors", () => {
  const checked = (code: string) => {
    const b = fixture([
      { type: "object", fields: [field("kind")] },
      {
        requiredWhen: {
          field: "f0.kind",
          is: ["a"],
          error: { code, kind: "invalid input" },
        },
      },
    ]);
    b.identity.fields = ["f0"];
    const subject = toSubject(file(b));
    return referencesResolve(subject, [subject]);
  };
  expect(checked("1")).toEqual([]);
  expect(checked("2")).toEqual([
    "field f1.requiredWhen.error references unknown error: 2 invalid input",
  ]);
});

test("the schema takes an error on requiredWhen, and not on acceptedWhen", () => {
  const withCondition = (key: "requiredWhen" | "acceptedWhen") => {
    const json = JSON.parse(
      fs.readFileSync("blueprints/cloudflare/r2/bucket.json", "utf8"),
    ) as Blueprint;
    json.fields[0]![key] = {
      field: json.fields[1]!.name,
      set: true,
      error: { code: "1", kind: "invalid input" },
    };
    return json;
  };
  expect(schemaErrors(withCondition("requiredWhen"))).toEqual([]);
  expect(schemaErrors(withCondition("acceptedWhen"))).toEqual([
    expect.stringMatching(/^fields\[0\]\.acceptedWhen: Unrecognized key/),
  ]);
});

test("two entries with only the same status are refused on a call that both apply to, and entries with other statuses are not", () => {
  const errorsOn = (statuses: number[], calls?: [string, ...string[]]) =>
    uniqueErrors(
      toSubject(
        file(
          blueprint("cloudflare/fixture/thing", {
            calls: [call(CREATE), call(UPDATE)],
            errors: [
              { kind: "retry", status: 503 },
              ...statuses.map((status) => ({
                kind: "unknown" as const,
                status,
                calls,
              })),
            ],
          }),
        ),
      ),
      [],
    );
  expect(errorsOn([503], [UPDATE])).toEqual([
    `error with status 503 and neither a code nor a message has more than one entry, of the kinds "retry" (status 503), "unknown" (status 503), on the calls ${UPDATE}`,
  ]);
  expect(errorsOn([500])).toEqual([]);
  expect(
    uniqueErrors(
      toSubject(
        file(
          blueprint("cloudflare/fixture/thing", {
            calls: [call(CREATE)],
            errors: [
              { kind: "retry", status: 503 },
              { kind: "unknown", status: 503 },
              { kind: "retry", status: 500 },
              { kind: "unknown", status: 500 },
            ],
          }),
        ),
      ),
      [],
    ),
  ).toEqual([
    `error with status 503 and neither a code nor a message has more than one entry, of the kinds "retry" (status 503), "unknown" (status 503), on the calls ${CREATE}`,
    `error with status 500 and neither a code nor a message has more than one entry, of the kinds "retry" (status 500), "unknown" (status 500), on the calls ${CREATE}`,
  ]);
});

test("an entry with only a status is not refused beside an entry with a code or a message and the same status", () => {
  expect(
    uniqueErrors(
      toSubject(
        file(
          blueprint("cloudflare/fixture/thing", {
            calls: [call(CREATE)],
            errors: [
              { kind: "retry", status: 503 },
              { kind: "quota", code: "3", status: 503 },
              { kind: "unknown", status: 503, message: "Down." },
            ],
          }),
        ),
      ),
      [],
    ),
  ).toEqual([]);
});

test("an entry with none of code, message and status is refused", () => {
  const errorsOf = (entry: object) =>
    errorsAreMatchable(
      toSubject(
        file(
          blueprint("cloudflare/fixture/thing", {
            calls: [call(CREATE)],
            errors: [invalid, { kind: "refused", reason: "No.", ...entry }],
          }),
        ),
      ),
      [],
    );
  expect(errorsOf({})).toEqual([
    "errors[1] (refused) has none of code, message and status, so no error matches it",
  ]);
  for (const entry of [{ code: "3" }, { message: "No." }, { status: 409 }]) {
    expect(errorsOf(entry)).toEqual([]);
  }
});
