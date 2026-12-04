import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, test } from "vitest";
import { misplacedBlueprintFiles } from "../../cli/lib/files/blueprints.ts";

const cwd = process.cwd();

afterEach(() => process.chdir(cwd));

test("a JSON file in blueprints at another depth than a blueprint's is misplaced, and the package's own files aren't", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "blueprints-files-"));
  const files = [
    "blueprints/package.json",
    "blueprints/tsconfig.json",
    "blueprints/top.json",
    "blueprints/cloudflare/service.json",
    "blueprints/cloudflare/r2/bucket.json",
    "blueprints/cloudflare/r2/old/bucket.json",
    "blueprints/dist/cloudflare/r2/x.json",
    "blueprints/node_modules/a/b/c.json",
  ];
  for (const file of files) {
    fs.mkdirSync(path.join(root, path.dirname(file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), "{}");
  }
  process.chdir(root);
  expect(misplacedBlueprintFiles()).toEqual([
    "blueprints/cloudflare/r2/old/bucket.json",
    "blueprints/cloudflare/service.json",
    "blueprints/top.json",
  ]);
});
