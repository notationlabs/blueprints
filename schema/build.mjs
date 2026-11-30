import fs from "node:fs";
import { compile } from "json-schema-to-typescript";

const here = (file) => new URL(file, import.meta.url);
const schema = JSON.parse(
  fs.readFileSync(here("../blueprint.schema.json"), "utf8"),
);
const pkg = JSON.parse(fs.readFileSync(here("package.json"), "utf8"));
if (pkg.version !== schema.version) {
  console.error(
    `schema/package.json has version ${pkg.version}, but blueprint.schema.json has version ${schema.version}. Give the package the schema's version.`,
  );
  process.exit(1);
}
// `pnpm check` runs only the version check.
if (process.argv.includes("--check")) process.exit(0);

// json2ts turns an object with `allOf` into an untyped object. The schema uses
// `allOf` only for rules between properties, which don't change the types.
// json2ts doesn't read `unevaluatedProperties`, so it is renamed. json2ts
// makes a new copy of a type for each `$ref` that has a `description` beside
// it, so only the `$ref` is kept. An `anyOf` or `oneOf` whose branches only
// list required keys is a rule too. The other branches are closed, as their
// parent is, so that json2ts doesn't let them take any key.
const onlyRequired = (branches) =>
  branches.every((branch) => Object.keys(branch).join() === "required");
function withoutRules(value) {
  if (Array.isArray(value)) return value.map(withoutRules);
  if (!value || typeof value !== "object") return value;
  if (value.$ref) return { $ref: value.$ref };
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => key !== "allOf" && key !== "not")
      .filter(
        ([key, child]) =>
          !(key === "anyOf" || key === "oneOf") || !onlyRequired(child),
      )
      .map(([key, child]) =>
        key === "oneOf" || key === "anyOf"
          ? [
              key,
              child.map((branch) =>
                branch.properties && !("additionalProperties" in branch)
                  ? { ...branch, additionalProperties: false }
                  : branch,
              ),
            ]
          : [key, child],
      )
      .map(([key, child]) =>
        key === "unevaluatedProperties"
          ? ["additionalProperties", child]
          : [key, withoutRules(child)],
      ),
  );
}

fs.copyFileSync(
  here("../blueprint.schema.json"),
  here("blueprint.schema.json"),
);
fs.writeFileSync(
  here("index.d.ts"),
  await compile(withoutRules(schema), "Blueprint", {
    bannerComment: `/* Generated from blueprint.schema.json ${schema.version} by build.mjs. */`,
  }),
);
