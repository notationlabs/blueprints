import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, test } from "vitest";
import {
  listBlueprintFiles,
  misplacedBlueprintFiles,
} from "../../cli/lib/files/blueprints.ts";

const cwd = process.cwd();

afterEach(() => process.chdir(cwd));

// Writes `files` in a new directory, and makes it the working directory.
function inTree(files: string[]) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "blueprints-files-"));
  for (const file of files) {
    fs.mkdirSync(path.join(root, path.dirname(file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), "{}");
  }
  process.chdir(root);
}

test("a JSON file in blueprints at another depth than a blueprint's is misplaced, and the packages' files aren't", () => {
  inTree([
    "blueprints/package.json",
    "blueprints/top.json",
    "blueprints/cloudflare/package.json",
    "blueprints/cloudflare/tsconfig.json",
    "blueprints/cloudflare/service.json",
    "blueprints/cloudflare/r2/bucket.json",
    "blueprints/cloudflare/r2/old/bucket.json",
    "blueprints/cloudflare/dist/r2/x.json",
    "blueprints/cloudflare/dist/x.json",
    "blueprints/cloudflare/node_modules/a/b.json",
    "blueprints/cloudflare/node_modules/a/b/c.json",
    "blueprints/aws/cloudwatch-logs/package.json",
    "blueprints/aws/cloudwatch-logs/tsconfig.json",
    "blueprints/aws/cloudwatch-logs/log-group.json",
    "blueprints/aws/cloudwatch-logs/dist/x.json",
    "blueprints/aws/cloudwatch-logs/node_modules/a/b.json",
  ]);
  expect(misplacedBlueprintFiles()).toEqual([
    "blueprints/cloudflare/r2/old/bucket.json",
    "blueprints/cloudflare/service.json",
    "blueprints/package.json",
    "blueprints/top.json",
  ]);
});

test("a blueprint can have the name of a package's file when its directory isn't a package", () => {
  inTree([
    "blueprints/cloudflare/package.json",
    "blueprints/cloudflare/tsconfig.json",
    "blueprints/cloudflare/r2/package.json",
    "blueprints/cloudflare/r2/tsconfig.json",
    "blueprints/aws/package.json",
    "blueprints/aws/cloudwatch-logs/package.json",
    "blueprints/aws/cloudwatch-logs/log-group.json",
  ]);
  expect(listBlueprintFiles()).toEqual([
    "blueprints/aws/cloudwatch-logs/log-group.json",
    "blueprints/cloudflare/r2/package.json",
    "blueprints/cloudflare/r2/tsconfig.json",
  ]);
  expect(misplacedBlueprintFiles()).toEqual(["blueprints/aws/package.json"]);
});

test("scoped generation ignores malformed JSON in unrelated resources and rejects typos", async () => {
  const { readBlueprints } = await import("../../cli/lib/files/blueprints.ts");
  inTree([
    "blueprints/aws/a/one.json",
    "blueprints/aws/a/two.json",
    "blueprints/aws/b/three.json",
  ]);
  fs.writeFileSync("blueprints/aws/a/two.json", "{");
  expect(readBlueprints("aws/a/one")).toHaveLength(1);
  expect(readBlueprints("aws/b")).toHaveLength(1);
  expect(() => readBlueprints("aws/a/typo")).toThrow(
    "Unknown service or blueprint",
  );
  expect(() => readBlueprints("aws/a")).toThrow();
});

test("resource checks isolate an incomplete sibling and report it", async () => {
  const { checkBlueprints } = await import("../../cli/lib/checks/index.ts");
  const source = "blueprints/aws/sqs/queue.json";
  const text = fs.readFileSync(source, "utf8");
  const draft = "blueprints/aws/sqs/draft.json";
  inTree([source, draft]);
  fs.writeFileSync(source, text);
  fs.writeFileSync(draft, "{");
  expect(checkBlueprints("aws/sqs/queue")[0]?.warnings).toContain(
    "Skipped incomplete sibling " + draft + " in scoped checks",
  );
});
