import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const BLUEPRINTS_DIR = "blueprints";
const TESTS_DIR = "tests";

function asArray(value) {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function isValidCalendarDate(dateStr) {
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

function walkObjects(value, visit, pointer = "") {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      walkObjects(item, visit, `${pointer}[${index}]`),
    );
    return;
  }
  visit(value, pointer);
  for (const [key, child] of Object.entries(value)) {
    walkObjects(child, visit, pointer ? `${pointer}.${key}` : key);
  }
}

// Every field, including the fields inside other fields, each with its path, such as `cors.rules[].allowed.origins`.
function fieldPaths(fields, prefix = "") {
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
function testNames(testPath) {
  const source = fs.readFileSync(testPath, "utf8");
  const call =
    /(?:\b(?:test|it)(?:\.\w+)*|\]\))\(\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
  return new Set(
    [...source.matchAll(call)].map((m) => m[2].replace(/\\(.)/g, "$1")),
  );
}

function listBlueprintFiles(dir = BLUEPRINTS_DIR) {
  const files = [];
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

function withoutVersionAndDates(bp) {
  return JSON.stringify(bp, (key, value) =>
    key === "version" || key === "verifiedAt" ? undefined : value,
  );
}

// The blueprint as of the last commit, or null for a new file.
function committedBlueprint(filePath) {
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

function checkVersionBump(bp, filePath) {
  const committed = committedBlueprint(filePath.split(path.sep).join("/"));
  if (!committed || committed.version !== bp.version) return [];
  if (withoutVersionAndDates(committed) === withoutVersionAndDates(bp)) {
    return [];
  }
  return [`changed since the last commit, but version is still ${bp.version}`];
}

function checkBlueprint(filePath, staleDays) {
  const bp = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const errors = checkVersionBump(bp, filePath);
  const pathId = path
    .relative(BLUEPRINTS_DIR, filePath)
    .replace(/\.json$/, "")
    .split(path.sep)
    .join("/");
  if (bp.id !== pathId) {
    errors.push(`id is ${bp.id}, but the file's path gives ${pathId}`);
  }
  const stale = [];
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

  const hasError = (ref) =>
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
    ]) {
      if (cond && !fieldNames.has(cond.field)) {
        errors.push(
          `field ${fieldPath}.${prop} references unknown field: ${cond.field}`,
        );
      }
    }

    const fieldErrorRefs = [
      ...asArray(field.required).map((entry, index) => [
        `required[${index}].error`,
        entry.error,
      ]),
      ...asArray(field.uniqueBy).map((rule, index) => [
        `uniqueBy[${index}].error`,
        rule.error,
      ]),
      ["precondition.error", field.precondition?.error],
      ["references.whenMissing.error", field.references?.whenMissing?.error],
      ...asArray(field.refuses).map((refusal, index) => [
        `refuses[${index}].error`,
        refusal.error,
      ]),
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
  const contains = (outer, inner) =>
    inner === outer ||
    inner.startsWith(`${outer}.`) ||
    inner.startsWith(`${outer}[].`);
  for (const { path: fieldPath, field } of allFields) {
    for (const callName of asArray(field.readCall)) {
      const call = bp.calls.find((c) => c.name === callName);
      if (!call) continue;
      const mapped = call.returns.some(
        (m) =>
          m.field &&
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
      if (mapping.field && !fieldNames.has(mapping.field)) {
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
        .reduce((value, key) => value?.[key], obj);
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
function checkReferences(checked) {
  const byId = new Map();
  for (const { filePath, bp, errors } of checked) {
    if (byId.has(bp.id)) {
      errors.push(`id ${bp.id} is also the id of ${byId.get(bp.id).filePath}`);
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

function parseStaleDays(argv) {
  const idx = argv.indexOf("--stale-days");
  if (idx === -1) return null;
  const raw = argv[idx + 1];
  const days = Number(raw);
  if (!Number.isInteger(days) || days < 0) {
    console.error(`Invalid --stale-days value: ${raw}`);
    process.exit(2);
  }
  return days;
}

const staleDays = parseStaleDays(process.argv.slice(2));
const blueprintFiles = listBlueprintFiles();

let totalErrors = 0;
let totalStale = 0;

const checked = blueprintFiles.map((filePath) => ({
  filePath,
  ...checkBlueprint(filePath, staleDays),
}));
checkReferences(checked);

for (const { filePath, errors, stale } of checked) {
  if (staleDays !== null) {
    if (stale.length > 0) {
      console.log(`${filePath}:`);
      for (const item of stale) {
        console.log(
          `  - ${item.testPath} (verifiedAt ${item.verifiedAt}, ${item.ageDays}d ago)`,
        );
      }
      totalStale += stale.length;
    }
    continue;
  }

  if (errors.length > 0) {
    console.error(`${filePath}:`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    totalErrors += errors.length;
  }
}

if (staleDays !== null) {
  if (totalStale === 0) {
    console.log(`All blueprint tests verified within ${staleDays} days.`);
  } else {
    console.log(`\n${totalStale} test file(s) older than ${staleDays} days.`);
  }
} else if (totalErrors > 0) {
  console.error(`\n${totalErrors} semantic error(s) found.`);
  process.exit(1);
} else {
  console.log(
    `Checked ${blueprintFiles.length} blueprints: no semantic errors.`,
  );
}
