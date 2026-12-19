import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { localAccount } from "../../cli/lib/files/account.ts";
import { clientParts } from "../../cli/lib/files/client-parts.ts";
import { type Inputs, inputReader } from "../../cli/lib/files/fingerprints.ts";
import { readRun, startBatch } from "../../cli/lib/files/runs.ts";
import {
  planBatch,
  planDetails,
  planSummary,
  resolveFiles,
} from "../../cli/lib/reports/plan.ts";

const CLIENT = "blueprints/cloudflare/access.ts";
const HELPERS = "tests/access/helpers.ts";
const LIST = "tests/access/list.test.ts";
const ZONE = "tests/access/zone.test.ts";
const POLICY = "tests/access/policy.test.ts";
const UNKNOWN = "tests/access/unknown.test.ts";
const FILES = [LIST, ZONE, POLICY, UNKNOWN];

const listZone = "cloudflare GET /zones/{zone_id}/access/apps";
const getPolicy = "cloudflare GET /accounts/{account_id}/access/policies";

const ERROR = '{ kind: "invalid input", code: "12091" },';
const client = `// Generated from the blueprints of cloudflare/access by \`pok generate\`. Do not edit.
import { CloudflareClient, method } from "./client.ts";
const errors = {
  listZoneApplications: [{ kind: "permission", code: "10000" }],
  getPolicy: [],
} as const;
export type Output = string;
export class Access extends CloudflareClient {
  readonly listZoneApplications = method<never, Output, never>(
    this, "GET /zones/{zone_id}/access/apps", errors.listZoneApplications,
    (input) => ({ path: { zone_id: input.zone_id } }),
  );
  readonly getPolicy = method<never, Output, never>(
    this, "GET /accounts/{account_id}/access/policies", errors.getPolicy,
    (input) => ({ path: { account_id: input.account_id } }),
  );
}
`;

/**
 * A repo like that of Cloudflare Access, whose helpers refer to every method
 * of the client, with a run in which every file passed.
 */
function access() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "plan-")));
  onTestFinished(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (file: string, text: string) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  };
  write("tsconfig.json", '{ "compilerOptions": { "target": "esnext" } }');
  write("blueprints/cloudflare/client.ts", "export const method = 1;");
  write(CLIENT, client);
  write(
    HELPERS,
    `import { Access } from "../../${CLIENT}";
const access = new Access();
export const routes = { zone: { list: access.listZoneApplications } };`,
  );
  for (const file of FILES) write(file, 'import "./helpers.ts";\n');
  const read = (flags = {}) => {
    const inputs = inputReader(root);
    return new Map(FILES.map((file) => [file, inputs(file, flags)]));
  };
  const inputs = read();
  const dir = path.join(root, "runs");
  startBatch(
    "access",
    dir,
  )({
    files: new Map(FILES.map((file) => [file, "passed"])),
    passed: FILES.map((path) => ({
      path,
      name: "a",
      verifiedAt: "2026-12-18",
    })),
    success: true,
    fingerprints: new Map(
      [...inputs].map(([file, { fingerprint }]) => [file, fingerprint]),
    ),
    results: new Map(
      FILES.map((file) => [
        file,
        {
          status: "passed",
          account: localAccount(file),
          judged: Date.now(),
          observed: Date.now(),
        },
      ]),
    ),
    inputs,
    calls: new Map([
      [LIST, [listZone]],
      [ZONE, [getPolicy, listZone]],
      [POLICY, [getPolicy]],
    ]),
  });
  const run = readRun("access", dir);
  const plan = (forced: string[] = []) =>
    planBatch(run, read(), new Set(forced));
  const skippable = () =>
    plan()
      .filter((file) => file.skippable)
      .map(({ file }) => file);
  const executed = () =>
    plan()
      .filter(({ reused }) => !reused)
      .map(({ file }) => file);
  return { root, dir, run, write, read, plan, skippable, executed };
}

test("a changed error entry runs every file that imports the client, and says which files don't call its method", () => {
  const { run, write, plan, skippable, executed } = access();
  write(CLIENT, client.replace("[{ kind", `[${ERROR} { kind`));
  write(LIST, 'import "./helpers.ts";\n// Asserts the class.\n');
  expect(executed()).toEqual(FILES);
  // The calls of UNKNOWN weren't recorded, and its helpers could make any.
  expect(skippable()).toEqual([POLICY]);
  expect(planSummary("access", plan())).toBe(
    [
      "access: 4 files to run, 0 reused",
      `  3 files: ${CLIENT} changed (errors of listZoneApplications)`,
      `  ${LIST}: the test file changed; ${CLIENT} changed (errors of listZoneApplications)`,
      "  Method-level reuse would skip 1 of them. It is only reported for now, so they still run.",
    ].join("\n"),
  );
  const details = planDetails(run, plan());
  expect(details).toContain(
    `run   ${POLICY} (method-level reuse would skip it)\n        ${CLIENT} changed\n          errors of listZoneApplications (not called)`,
  );
  expect(details).toContain(
    `run   ${ZONE}\n        ${CLIENT} changed\n          errors of listZoneApplications (called)`,
  );
  expect(details).toContain("(calls unknown)");
});

test("only changes inside methods that a file didn't call can be skippable", () => {
  const { write, skippable, executed } = access();
  const changes: [string, string, string[]][] = [
    [CLIENT, client.replace("input.zone_id", "input.zone"), [POLICY]],
    [CLIENT, client.replace("input.account_id", "input.account"), [LIST]],
    // Code that no method has.
    [CLIENT, client.replace("export type", "export const x = 1; type"), []],
    [CLIENT, client.replace("CloudflareClient {", "Other {"), []],
    // An error entry that no method refers to.
    [CLIENT, client.replace("errors.getPolicy", "other.getPolicy"), []],
    [HELPERS, `import "../../${CLIENT}";`, []],
    ["blueprints/cloudflare/client.ts", "export const method = 2;", []],
    ["tsconfig.json", '{"compilerOptions":{"target":"esnext"}}', []],
  ];
  for (const [file, text, expected] of changes) {
    write(file, text);
    expect(executed(), file).toEqual(FILES);
    expect(skippable(), text).toEqual(expected);
    const original = access();
    write(file, fs.readFileSync(path.join(original.root, file), "utf8"));
    expect(executed(), file).toEqual([]);
  }
  // A change of types only leaves the fingerprints as they are.
  write(CLIENT, client.replace("Output = string", "Output = number"));
  expect(executed()).toEqual([]);
});

test("a file whose fingerprint changed runs even when no input explains it", () => {
  const { run, read } = access();
  // A flag that is absent and one that is false give different fingerprints.
  const inputs = read({ cost: false });
  expect(inputs.get(LIST)!.fingerprint).not.toBe(run.fingerprints![LIST]);
  const plan = planBatch(run, inputs);
  for (const file of plan)
    expect(file).toMatchObject({
      reused: false,
      skippable: false,
      causes: [{ text: "its fingerprint changed for an unknown reason" }],
    });
  expect(planSummary("access", plan)).toContain("4 files to run, 0 reused");
  expect(planDetails(run, plan)).not.toContain("reuse ");
});

test("a forced file runs again and the others keep their evidence", () => {
  const { dir, run, plan, read } = access();
  const forced = plan([POLICY]);
  expect(forced.filter(({ reused }) => !reused)).toMatchObject([
    { file: POLICY, causes: [{ text: "forced" }], skippable: false },
  ]);
  expect(planSummary("access", forced)).toBe(
    `access: 1 file to run, 3 reused (unchanged since they passed)\n  ${POLICY}: forced`,
  );
  expect(planDetails(run, forced)).toContain(
    `reuse ${LIST} (unchanged since it passed, verified 2026-12-18)`,
  );
  const inputs: Map<string, Inputs> = read();
  startBatch(
    "access",
    dir,
  )({
    files: new Map([[POLICY, "failed"]]),
    passed: [],
    success: false,
    inputs,
    skippable: [POLICY],
    reused: true,
  });
  const after = readRun("access", dir);
  expect(after.passed).toEqual(run.passed.filter((t) => t.path !== POLICY));
  expect(Object.keys(after.inputs!)).not.toContain(POLICY);
  expect(after.calls).toEqual({
    [LIST]: run.calls![LIST],
    [ZONE]: run.calls![ZONE],
  });
  expect(after.trial).toMatchObject({ skipped: 1, failed: [{ file: POLICY }] });
});

test("--force-file takes a path or a part that only one selected file has", () => {
  const listed = ["tests/a/list.test.ts", "tests/b/list.test.ts"];
  expect(resolveFiles(["a/list", "./tests/b/list.test.ts"], listed)).toEqual(
    listed,
  );
  expect(() => resolveFiles(["list"], listed)).toThrow(/several files/);
  expect(() => resolveFiles(["zone"], listed)).toThrow(/matches none/);
});

test("the parts of every generated client name the calls that its methods make", async () => {
  const { parse } = await import("@babel/parser");
  const { transformSync } = await import("rolldown/utils");
  const { clients } = await import("../../cli/lib/writers/clients.ts");
  const { generated } = await clients();
  let checked = 0;
  for (const [file, source] of generated) {
    if (!/^export class \w+ extends (Cloudflare|Aws)Client /m.test(source))
      continue;
    const { code } = transformSync(file, source);
    const parts = clientParts(code, parse(code, { sourceType: "module" }));
    const provider = file.split("/")[1]!;
    const target = path.resolve(file);
    // The client's own methods, with the identifiers that they have.
    const module = await import(fs.existsSync(target) ? target : file);
    const Class = Object.values(module).find(
      (value) =>
        typeof value === "function" &&
        new RegExp(`^(Cloudflare|Aws)Client$`).test(
          Object.getPrototypeOf(value).name,
        ),
    ) as new (options: object) => Record<string, object>;
    const instance = new Class(
      provider === "aws" ? { region: "eu-west-1" } : { token: "none" },
    );
    const actual = Object.entries(instance).map(([name, method]) => [
      (method as Record<string, string>)["@notation/blueprints-core/call/v1"],
      name,
    ]);
    expect(
      Object.entries(parts?.methods ?? {}).map(([id, { name }]) => [id, name]),
      file,
    ).toEqual(actual);
    checked++;
  }
  expect(checked).toBeGreaterThan(15);
}, 120_000);
