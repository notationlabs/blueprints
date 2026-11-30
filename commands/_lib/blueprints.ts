import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import type { Blueprint, ErrorRef, Field, Step } from "../../schema/index.d.ts";

// A JSON object of a blueprint, read without its type.
type Json = Record<string, any>;

const BLUEPRINTS_DIR = "blueprints";
const TESTS_DIR = "tests";

function asArray<T>(value: T | T[] | null | undefined): T[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

// Returns the calls of one cycle in the steps' `after` edges, or null when there is none.
function findCycle(steps: Step[]): string[] | null {
  const after = new Map(steps.map((s) => [s.call, s.after?.calls ?? []]));
  const done = new Set<string>();
  const path: string[] = [];
  const visit = (call: string): string[] | null => {
    const index = path.indexOf(call);
    if (index !== -1) return [...path.slice(index), call];
    if (done.has(call) || !after.has(call)) return null;
    path.push(call);
    for (const prev of after.get(call)!) {
      const cycle = visit(prev);
      if (cycle) return cycle;
    }
    path.pop();
    done.add(call);
    return null;
  };
  for (const step of steps) {
    const cycle = visit(step.call);
    if (cycle) return cycle;
  }
  return null;
}

function isValidCalendarDate(dateStr: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

export function walkObjects(
  value: unknown,
  visit: (obj: Json, pointer: string) => void,
  pointer = "",
) {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      walkObjects(item, visit, `${pointer}[${index}]`),
    );
    return;
  }
  visit(value as Json, pointer);
  for (const [key, child] of Object.entries(value)) {
    walkObjects(child, visit, pointer ? `${pointer}.${key}` : key);
  }
}

// Every field, including the fields inside other fields, each with its path, such as `cors.rules[].allowed.origins`.
function fieldPaths(
  fields: Field[],
  prefix = "",
): { path: string; field: Field }[] {
  return fields.flatMap((field) => {
    const fieldPath = prefix + field.name;
    const entries = /^(list|map)</.test(field.type) ? "[]" : "";
    return [
      { path: fieldPath, field },
      ...fieldPaths(field.fields ?? [], `${fieldPath}${entries}.`),
    ];
  });
}

// The names given to `test` or `it` in a test file. The name of a
// `test.each(table)(name, …)` follows the table.
function testNames(testPath: string) {
  const source = fs.readFileSync(testPath, "utf8");
  const call =
    /(?:\b(?:test|it)(?:\.\w+)*|\]\))\(\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
  return new Set(
    [...source.matchAll(call)].map((m) => m[2]!.replace(/\\(.)/g, "$1")),
  );
}

export function listBlueprintFiles(dir = BLUEPRINTS_DIR): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, entry);
    if (fs.statSync(full).isDirectory()) {
      files.push(...listBlueprintFiles(full));
    } else if (entry.endsWith(".json")) {
      files.push(full);
    }
  }
  return files;
}

export function readBlueprints(): Blueprint[] {
  return listBlueprintFiles().map((filePath) =>
    JSON.parse(fs.readFileSync(filePath, "utf8")),
  );
}

function withoutVersionAndDates(bp: Blueprint) {
  return JSON.stringify(bp, (key, value) =>
    key === "version" || key === "verifiedAt" || key === "$schema"
      ? undefined
      : value,
  );
}

// The blueprint as of the last commit, or null for a new file.
function committedBlueprint(filePath: string): Blueprint | null {
  try {
    const raw = execFileSync("git", ["show", `HEAD:${filePath}`], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      maxBuffer: 64 * 1024 * 1024,
    });
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function checkVersionBump(bp: Blueprint, filePath: string): string[] {
  const committed = committedBlueprint(filePath.split(path.sep).join("/"));
  if (!committed || committed.version !== bp.version) return [];
  if (withoutVersionAndDates(committed) === withoutVersionAndDates(bp)) {
    return [];
  }
  return [`changed since the last commit, but version is still ${bp.version}`];
}

function checkBlueprint(filePath: string, staleDays: number | null) {
  const bp: Blueprint = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const errors = checkVersionBump(bp, filePath);
  const pathId = path
    .relative(BLUEPRINTS_DIR, filePath)
    .replace(/\.json$/, "")
    .split(path.sep)
    .join("/");
  if (bp.id !== pathId) {
    errors.push(`id is ${bp.id}, but the file's path gives ${pathId}`);
  }
  const stale: { testPath: string; verifiedAt: string; ageDays: number }[] = [];
  const todayUtc = Date.now();

  const callNames = new Set();
  for (const call of bp.calls) {
    if (callNames.has(call.name)) {
      errors.push(`duplicate call name: ${call.name}`);
    }
    callNames.add(call.name);
  }

  const allFields = fieldPaths(bp.fields);
  const fieldNames = new Set();
  for (const { path: fieldPath } of allFields) {
    if (fieldNames.has(fieldPath)) {
      errors.push(`duplicate field: ${fieldPath}`);
    }
    fieldNames.add(fieldPath);
  }

  const opNames = new Set();
  for (const op of bp.operations) {
    if (opNames.has(op.name)) {
      errors.push(`duplicate operation name: ${op.name}`);
    }
    opNames.add(op.name);
  }

  const hasError = (ref: ErrorRef) =>
    bp.errors.some((e) => e.code === ref.code && e.kind === ref.kind);

  // Entries that share a code differ in kind. At most one of them has no message.
  const kindsByCode = new Map();
  for (const err of bp.errors) {
    if (!err.code) continue;
    const kinds = kindsByCode.get(err.code) ?? [];
    if (kinds.includes(err.kind)) {
      errors.push(
        `error ${err.code} has more than one entry of the kind "${err.kind}"`,
      );
    }
    kinds.push(err.kind);
    kindsByCode.set(err.code, kinds);
  }
  for (const [code, kinds] of kindsByCode) {
    const withoutMessage = bp.errors.filter(
      (e) => e.code === code && !e.message,
    );
    if (kinds.length > 1 && withoutMessage.length > 1) {
      errors.push(
        `error ${code} has ${withoutMessage.length} entries that have no message, and only one entry can have no message`,
      );
    }
  }

  if (
    bp.identity.reuseDelay?.error &&
    !hasError(bp.identity.reuseDelay.error)
  ) {
    errors.push(
      `identity.reuseDelay.error references unknown error: ${bp.identity.reuseDelay.error.code} ${bp.identity.reuseDelay.error.kind}`,
    );
  }

  // identity.key -> fields
  for (const key of asArray(bp.identity.key)) {
    if (!fieldNames.has(key)) {
      errors.push(`identity.key references unknown field: ${key}`);
    }
  }

  // related <-> fields.references
  const relatedIds = new Set();
  for (const related of bp.related) {
    if (relatedIds.has(related.id)) {
      errors.push(`duplicate related id: ${related.id}`);
    }
    relatedIds.add(related.id);
  }
  const referencedIds = new Set();
  for (const { path: fieldPath, field } of allFields) {
    if (!field.references) continue;
    referencedIds.add(field.references.resource);
    if (!relatedIds.has(field.references.resource)) {
      errors.push(
        `field ${fieldPath}.references names a resource that is not in related: ${field.references.resource}`,
      );
    }
  }
  for (const id of relatedIds) {
    if (!referencedIds.has(id)) {
      errors.push(`related resource that no field references: ${id}`);
    }
  }

  const usedCalls = new Set();

  // fields -> calls, fields, errors
  for (const { path: fieldPath, field } of allFields) {
    const fieldCallRefs = [
      ["createCall", asArray(field.createCall)],
      ["changeCall", asArray(field.changeCall)],
      ["readCall", asArray(field.readCall)],
      ["unsetCall", asArray(field.unsetCall)],
      ["precondition.calls", asArray(field.precondition?.calls)],
      ["blocks.calls", asArray(field.blocks?.calls)],
      [
        "references.whenMissing.calls",
        asArray(field.references?.whenMissing?.calls),
      ],
      ...asArray(field.refuses).map((refusal, index) => [
        `refuses[${index}].calls`,
        asArray(refusal.calls),
      ]),
      ...asArray(field.required).map((entry, index) => [
        `required[${index}].call`,
        [entry.call],
      ]),
    ];
    for (const [prop, calls] of fieldCallRefs) {
      for (const call of calls) {
        usedCalls.add(call);
        if (!callNames.has(call)) {
          errors.push(
            `field ${fieldPath}.${prop} references unknown call: ${call}`,
          );
        }
      }
    }

    // A required call is one that sends the field.
    const sendingCalls = new Set([
      ...asArray(field.createCall),
      ...asArray(field.changeCall),
    ]);
    asArray(field.required).forEach((entry, index) => {
      if (!sendingCalls.has(entry.call)) {
        errors.push(
          `field ${fieldPath}.required[${index}].call is not a createCall or changeCall of the field: ${entry.call}`,
        );
      }
    });
    // Each uniqueBy field is a field inside the list's entries.
    asArray(field.uniqueBy).forEach((rule, index) => {
      for (const inner of rule.fields) {
        if (!fieldNames.has(`${fieldPath}[].${inner}`)) {
          errors.push(
            `field ${fieldPath}.uniqueBy[${index}] names a field that is not in its entries: ${inner}`,
          );
        }
      }
    });

    for (const [prop, cond] of [
      ["requiredWhen", field.requiredWhen],
      ["acceptedWhen", field.acceptedWhen],
    ] as const) {
      if (cond && !fieldNames.has(cond.field)) {
        errors.push(
          `field ${fieldPath}.${prop} references unknown field: ${cond.field}`,
        );
      }
    }

    const fieldErrorRefs: (readonly [string, ErrorRef | undefined])[] = [
      ...asArray(field.required).map(
        (entry, index) => [`required[${index}].error`, entry.error] as const,
      ),
      ...asArray(field.uniqueBy).map(
        (rule, index) => [`uniqueBy[${index}].error`, rule.error] as const,
      ),
      ["precondition.error", field.precondition?.error] as const,
      [
        "references.whenMissing.error",
        field.references?.whenMissing?.error,
      ] as const,
      ...asArray(field.refuses).map(
        (refusal, index) => [`refuses[${index}].error`, refusal.error] as const,
      ),
    ];
    for (const [prop, ref] of fieldErrorRefs) {
      if (ref && !hasError(ref)) {
        errors.push(
          `field ${fieldPath}.${prop} references unknown error: ${ref.code} ${ref.kind}`,
        );
      }
    }
  }

  // A read call's returns map the field, a field that contains it, or a field inside it.
  const contains = (outer: string, inner: string) =>
    inner === outer ||
    inner.startsWith(`${outer}.`) ||
    inner.startsWith(`${outer}[].`);
  for (const { path: fieldPath, field } of allFields) {
    for (const callName of asArray(field.readCall)) {
      const call = bp.calls.find((c) => c.name === callName);
      if (!call) continue;
      const mapped = call.returns.some(
        (m) =>
          "field" in m &&
          (contains(m.field, fieldPath) || contains(fieldPath, m.field)),
      );
      if (!mapped) {
        errors.push(
          `field ${fieldPath}.readCall names ${callName}, and its returns don't map the field`,
        );
      }
    }
  }

  // operations -> calls, wait.call, wait.field
  for (const op of bp.operations) {
    if (op.whenExists?.error && !hasError(op.whenExists.error)) {
      errors.push(
        `operation ${op.name}.whenExists.error references unknown error: ${op.whenExists.error.code} ${op.whenExists.error.kind}`,
      );
    }
    for (const step of op.steps) {
      usedCalls.add(step.call);
      if (!callNames.has(step.call)) {
        errors.push(
          `operation ${op.name} references unknown call: ${step.call}`,
        );
      }
      if (step.wait) {
        usedCalls.add(step.wait.call);
        if (!callNames.has(step.wait.call)) {
          errors.push(
            `operation ${op.name} wait references unknown call: ${step.wait.call}`,
          );
        }
        if (!fieldNames.has(step.wait.field)) {
          errors.push(
            `operation ${op.name} wait references unknown field: ${step.wait.field}`,
          );
        }
      }
    }

    // `after` names calls, so a call can be a step of an operation only once.
    const stepCalls = new Set<string>();
    for (const step of op.steps) {
      if (stepCalls.has(step.call)) {
        errors.push(
          `operation ${op.name} has more than one step for call: ${step.call}`,
        );
      }
      stepCalls.add(step.call);
    }
    for (const step of op.steps) {
      for (const call of step.after?.calls ?? []) {
        if (!stepCalls.has(call)) {
          errors.push(
            `operation ${op.name} step ${step.call} is after a call that is not a step of the operation: ${call}`,
          );
        }
      }
    }
    const cycle = findCycle(op.steps);
    if (cycle) {
      errors.push(
        `operation ${op.name} has steps that are after each other: ${cycle.join(" -> ")}`,
      );
    }
  }

  // calls -> notFound, sends/returns.field, unused calls
  for (const call of bp.calls) {
    if (!usedCalls.has(call.name)) {
      errors.push(`unused call in calls[]: ${call.name}`);
    }
    if (call.notFound?.error && !hasError(call.notFound.error)) {
      errors.push(
        `call ${call.name}.notFound.error references unknown error: ${call.notFound.error.code} ${call.notFound.error.kind}`,
      );
    }
    for (const mapping of [...call.sends, ...call.returns]) {
      if ("field" in mapping && !fieldNames.has(mapping.field)) {
        errors.push(
          `call ${call.name} mapping ${mapping.path} references unknown field: ${mapping.field}`,
        );
      }
    }
  }

  // errors -> calls
  for (const err of bp.errors) {
    for (const call of asArray(err.calls)) {
      if (!callNames.has(call)) {
        errors.push(
          `error ${err.code ?? "(no code)"} references unknown call: ${call}`,
        );
      }
    }
  }

  // limits -> error
  for (const limit of bp.limits) {
    if (limit.error && !hasError(limit.error)) {
      errors.push(
        `limit "${limit.what}" references unknown error: ${limit.error.code} ${limit.error.kind}`,
      );
    }
  }

  // notes & test citations
  const citedTests = new Set();
  const seenStale = new Set();

  walkObjects(bp, (obj, pointer) => {
    for (const note of Array.isArray(obj.notes) ? obj.notes : []) {
      const answer = (note.path ?? "")
        .split(".")
        .reduce((value: Json | undefined, key: string) => value?.[key], obj);
      if (note.path && answer === undefined) {
        errors.push(`${pointer}: note path does not exist: ${note.path}`);
      }
    }
    const tests = Array.isArray(obj.tests) ? obj.tests : [];
    tests.forEach(({ path: testPath, name, verifiedAt }, index) => {
      if (typeof testPath !== "string") return;
      citedTests.add(`${testPath}::${name}`);
      if (!fs.existsSync(testPath)) {
        errors.push(
          `${pointer}.tests[${index}].path does not exist: ${testPath}`,
        );
      } else if (!testNames(testPath).has(name)) {
        errors.push(
          `${pointer}.tests[${index}].name is not a test in ${testPath}: ${name}`,
        );
      }
      if (!isValidCalendarDate(verifiedAt)) {
        errors.push(
          `${pointer}.tests[${index}].verifiedAt is not a valid date: ${verifiedAt}`,
        );
      } else if (staleDays !== null) {
        const verifiedMs = Date.parse(`${verifiedAt}T00:00:00Z`);
        const ageDays = Math.floor((todayUtc - verifiedMs) / 86_400_000);
        if (ageDays > staleDays && !seenStale.has(testPath)) {
          seenStale.add(testPath);
          stale.push({ testPath, verifiedAt, ageDays });
        }
      }
    });
  });

  // tests that no claim cites
  const testDir = path.join(TESTS_DIR, pathId);
  if (fs.existsSync(testDir)) {
    for (const entry of fs.readdirSync(testDir).sort()) {
      if (!entry.endsWith(".test.ts")) continue;
      const rel = path.join(testDir, entry);
      for (const name of testNames(rel)) {
        if (!citedTests.has(`${rel}::${name}`)) {
          errors.push(`uncited test in ${rel}: ${name}`);
        }
      }
    }
  }

  return { errors, stale, bp };
}

// Each id is unique. A reference to a resource that has a blueprint names one
// of that blueprint's fields.
function checkReferences(
  checked: { filePath: string; bp: Blueprint; errors: string[] }[],
) {
  const byId = new Map<string, { filePath: string; bp: Blueprint }>();
  for (const { filePath, bp, errors } of checked) {
    if (byId.has(bp.id)) {
      errors.push(`id ${bp.id} is also the id of ${byId.get(bp.id)!.filePath}`);
    } else {
      byId.set(bp.id, { filePath, bp });
    }
  }
  for (const { bp, errors } of checked) {
    for (const { path: fieldPath, field } of fieldPaths(bp.fields)) {
      if (!field.references) continue;
      const other = byId.get(field.references.resource)?.bp;
      if (!other) continue;
      const otherPaths = fieldPaths(other.fields).map((f) => f.path);
      if (!otherPaths.includes(field.references.field)) {
        errors.push(
          `field ${fieldPath}.references names no field of ${other.id}: ${field.references.field}`,
        );
      }
    }
  }
}

/** Each blueprint's errors, and the tests it cites that are older than `staleDays`. */
export function checkBlueprints(staleDays: number | null = null) {
  const checked = listBlueprintFiles().map((filePath) => ({
    filePath,
    ...checkBlueprint(filePath, staleDays),
  }));
  checkReferences(checked);
  return checked;
}
