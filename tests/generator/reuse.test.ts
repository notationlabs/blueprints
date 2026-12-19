import fs from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { readJson } from "../../cli/utils/json.ts";
import { BLUEPRINT, project } from "./project.ts";

const DIR = "tests/cloudflare/kv";
const FIRST = `${DIR}/first.test.ts`;
const SECOND = `${DIR}/second.test.ts`;
const HELPERS = `${DIR}/helpers.ts`;
const CLIENT = "blueprints/cloudflare/kv.ts";
const GET = "GET /accounts/{account_id}/storage/kv/namespaces/{namespace_id}";
const LIST = "GET /accounts/{account_id}/storage/kv/namespaces";

/** Two files that call the generated KV client, with a stub as its fetch. */
function kv() {
  const copy = project();
  const write = (file: string, text: string) => {
    fs.mkdirSync(path.dirname(copy.at(file)), { recursive: true });
    fs.writeFileSync(copy.at(file), text);
  };
  fs.cpSync(
    "blueprints/cloudflare/client.ts",
    copy.at("blueprints/cloudflare/client.ts"),
  );
  // As in the Access tests, the helpers refer to methods that only some of
  // the files call.
  write(
    HELPERS,
    `import fs from "node:fs";
import { KV } from "../../../blueprints/cloudflare/kv.ts";
globalThis.fetch = async (url) => {
  fs.appendFileSync(process.env.FAKE_PROVIDER + ".log", "request\\n");
  return Response.json({ success: true, errors: [], messages: [], result: {} });
};
const kv = new KV({ token: "none" });
export const routes = { get: kv.getNamespace, list: kv.listNamespaces };
export const scope = { account_id: "a", namespace_id: "n" };
`,
  );
  write(
    FIRST,
    `import { afterAll, test } from "vitest";
import { routes, scope } from "./helpers.ts";
test("first", async () => void (await routes.get(scope)));
`,
  );
  write(
    SECOND,
    `import { afterAll, test } from "vitest";
import { routes, scope } from "./helpers.ts";
afterAll(async () => void (await routes.get(scope)));
test("second", async () => void (await routes.list(scope)));
`,
  );
  const cite = (verifiedAt = "2026-01-01") => {
    const blueprint = readJson(copy.at(BLUEPRINT));
    const text = JSON.stringify(blueprint).replace(
      /\{"path":"[^"]+","name":"[^"]+","verifiedAt":"[^"]+"\}/,
      JSON.stringify({ path: FIRST, name: "first", verifiedAt }),
    );
    write(BLUEPRINT, JSON.stringify(JSON.parse(text), null, 2));
  };
  const cited = () =>
    fs
      .readFileSync(copy.at(BLUEPRINT), "utf8")
      .match(/"name": "first",\s+"verifiedAt": "([^"]+)"/)?.[1];
  return { ...copy, write, cite, cited };
}

test("--plan explains a batch without changing anything, and --force-file runs only its file again", async () => {
  const { at, pok, record, files, runs } = kv();
  const first = await pok([DIR]);
  expect(first, first.output).toMatchObject({
    passes: true,
    events: ["request", "request", "request"],
  });
  // The calls in a cleanup hook count, and an unused route doesn't.
  expect(record().calls).toEqual({
    [FIRST]: ["cloudflare " + GET],
    [SECOND]: ["cloudflare " + LIST, "cloudflare " + GET],
  });

  // The plan is of the client that the next batch would generate, and leaves
  // the one on disk.
  const blueprint = readJson(at(BLUEPRINT));
  const before = record();
  const client = fs.readFileSync(at(CLIENT), "utf8");
  fs.writeFileSync(at(CLIENT), client + "\nexport const stale = 1;\n");
  const planned = await pok([DIR, "--plan"]);
  expect(planned, planned.output).toMatchObject({ passes: true, events: [] });
  expect(planned.output).toContain("0 files to run, 2 reused (unchanged");
  expect(fs.readFileSync(at(CLIENT), "utf8")).toContain("stale");
  expect(readJson(at(BLUEPRINT))).toEqual(blueprint);
  expect(record()).toEqual(before);
  expect(files(runs)).toHaveLength(1);

  // A name that fits both files, or none, leaves the run usable.
  for (const name of [".test.ts", "absent"])
    expect(await pok([DIR, "--force-file", name])).toMatchObject({
      passes: false,
      events: [],
    });
  expect(record()).toEqual(before);
  const forced = await pok([DIR, "--force-file", "first", "--details"]);
  expect(forced, forced.output).toMatchObject({
    passes: true,
    events: ["request"],
  });
  expect(forced.output).toContain("1 file to run, 1 reused");
  expect(forced.output).toContain(`reuse ${SECOND} (unchanged since it passed`);
  // Without other files, only the forced file is selected.
  expect(await pok(["--force-file", FIRST])).toMatchObject({
    passes: true,
    events: ["request"],
  });
  expect(record().passed).toHaveLength(2);
}, 120_000);

test("a file whose inputs change during the batch gives no citations", async () => {
  const { at, pok, command, record, edit, cite, cited } = kv();
  cite();
  edit(
    FIRST,
    'test("first", async () => void',
    `import fs from "node:fs";
test("first", async () => {
  if (process.env.EDIT) fs.appendFileSync("${HELPERS}", "// Edited.\\n");
});
test("other", async () => void`,
  );
  const flags = [FIRST, "--record", "--evidence"];
  const citation = '"name": "first"';
  for (const run of [
    (env: Record<string, string>) => pok(flags, env),
    // The same holds without a named run.
    (env: Record<string, string>) => command(["test", ...flags], env),
  ]) {
    const { output } = await run({ EDIT: "1" });
    expect(output).toContain("changed during the batch");
    expect(output).not.toContain(citation);
    expect(cited()).toBe("2026-01-01");
  }
  expect(record()).toMatchObject({ passed: [], fingerprints: {}, inputs: {} });

  const clean = await pok(flags);
  expect(clean.output).toContain("1 file to run, 0 reused");
  expect(clean.output).toContain(citation);
  expect(cited()).not.toBe("2026-01-01");
  expect(record().passed).toHaveLength(2);

  // Coverage refuses the pass once the code that it is of has changed.
  const coverage = () => command(["coverage", "cloudflare/kv", "--run", "r"]);
  expect((await coverage()).output).not.toContain(`Outdated pass, ${HELPERS}`);
  fs.appendFileSync(at(HELPERS), "// Edited.\n");
  const { passes, output } = await coverage();
  expect(passes).toBe(false);
  expect(output).toContain(`Outdated pass, ${HELPERS} changed`);
  expect(output).toContain(FIRST);
}, 120_000);
