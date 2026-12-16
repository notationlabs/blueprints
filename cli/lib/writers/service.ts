import fs from "node:fs";
import path from "node:path";
import { parseDocument } from "yaml";
import { z } from "zod";
import { formatAs } from "../../utils/prettier.ts";
import { readJson } from "../../utils/json.ts";
import { cloudflareId } from "../providers/cloudflare.ts";
import type { ApiModel } from "../providers/index.ts";
import { servicePath } from "../files/services.ts";

export const awsServiceId = z.string().regex(/^aws\/[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const modelUrl = z.url({ protocol: /^https$/ });

/** Creates the package and service definition without inventing any resource facts. */
export async function scaffold(id: string, url: string, version?: string) {
  awsServiceId.parse(id);
  modelUrl.parse(url);
  const dir = path.join("blueprints", id);
  const name = id.slice(4);
  const sdk = "@aws-sdk/client-" + name;
  const workspace = "pnpm-workspace.yaml";
  const manifest = "package.json";
  const root = readJson(manifest);
  const catalog = parseDocument(fs.readFileSync(workspace, "utf8"));
  if (catalog.errors.length) throw catalog.errors[0];
  const current = catalog.getIn(["catalog", sdk]) ?? root.devDependencies[sdk];
  if (version && current && current !== version)
    throw new Error("SDK already pinned to " + current);
  const range = z
    .string()
    .regex(/^[~^]?\d+\.\d+\.\d+$/, "Supply the SDK version with --sdk")
    .parse(current ?? version ?? "");
  catalog.setIn(["catalog", sdk], range);
  root.devDependencies[sdk] = "catalog:";
  root.devDependencies = Object.fromEntries(
    Object.entries(root.devDependencies).sort(([a], [b]) => a.localeCompare(b)),
  );
  const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
  const template = "blueprints/aws/cloudfront";
  const pkg = {
    ...readJson(template + "/package.json"),
    name: "@notation/blueprints-aws-" + name,
    version: "0.1.0",
    dependencies: {
      [sdk]: "catalog:",
      "@notation/blueprints-core": "workspace:^",
    },
  };

  const outputs = new Map([
    [path.join(dir, "package.json"), json(pkg)],
    [
      path.join(dir, "tsconfig.json"),
      fs.readFileSync(template + "/tsconfig.json", "utf8"),
    ],
  ]);
  await writeService(
    id,
    { smithy: url },
    'export { fixtures } from "../fixtures.ts";',
    outputs,
    new Map([
      [workspace, catalog.toString({ lineWidth: 0 })],
      [manifest, json(root)],
    ]),
  );
}

export async function scaffoldCloudflare(
  id: string,
  model: { openapi: string; paths: string[] },
) {
  cloudflareId.parse(id);
  await writeService(
    id,
    model,
    'export { accountId, failure, settle } from "../helpers.ts";',
  );
}

async function writeService(
  id: string,
  model: ApiModel,
  helpers: string,
  outputs = new Map<string, string>(),
  updates = new Map<string, string>(),
) {
  const dir = path.join("blueprints", id);
  const tests = path.join("tests", id);
  for (const target of [dir, tests, servicePath(id)])
    if (fs.existsSync(target)) throw new Error(target + " already exists");
  if (fs.existsSync(dir + ".ts")) throw new Error(dir + ".ts already exists");
  const helper = path.join(tests, "helpers.ts");
  outputs.set(
    servicePath(id),
    await formatAs(servicePath(id), JSON.stringify({ model, excluded: [] })),
  );
  outputs.set(helper, await formatAs(helper, helpers));
  const prior = new Map(
    [...updates.keys()].map((file) => [file, fs.readFileSync(file, "utf8")]),
  );
  const created: string[] = [];
  try {
    for (const [file, body] of outputs) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, body, { flag: "wx" });
      created.push(file);
    }
    for (const [file, body] of updates) fs.writeFileSync(file, body);
  } catch (error) {
    for (const file of created) fs.unlinkSync(file);
    for (const [file, body] of prior) fs.writeFileSync(file, body);
    for (const folder of [dir, tests])
      if (fs.existsSync(folder) && !fs.readdirSync(folder).length)
        fs.rmdirSync(folder);
    throw error;
  }
}
