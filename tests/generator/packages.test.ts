import { expect, test } from "vitest";
import {
  awsPackageErrors,
  type PackageJson,
} from "../../cli/lib/files/packages.ts";
import { blueprint, file } from "./fixtures.ts";

const things = file(
  blueprint("aws/fixture/thing", {
    provider: "AWS",
    service: "Fixture Things",
  }),
);

// The errors of the fixture service's package, when its directory has `pkg`.
const errorsOf = (pkg: PackageJson | undefined) =>
  awsPackageErrors([things], (dir) =>
    dir === "blueprints/aws/fixture" ? pkg : undefined,
  );

const valid: PackageJson = {
  name: "@notation/blueprints-aws-fixture",
  version: "0.1.0",
  dependencies: { "@aws-sdk/client-fixture-things": "^3.0.0" },
};

test("an AWS service's package that is named for the service and depends on its SDK package has no errors", () => {
  expect(errorsOf(valid)).toEqual([]);
});

test("an AWS service without a package is refused", () => {
  expect(errorsOf(undefined)).toEqual([
    "blueprints/aws/fixture has no package.json",
  ]);
});

test("an AWS service's package with another name is refused", () => {
  expect(errorsOf({ ...valid, name: "@notation/blueprints-aws" })).toEqual([
    "blueprints/aws/fixture/package.json is named @notation/blueprints-aws, not @notation/blueprints-aws-fixture",
  ]);
});

test("an AWS service's package that doesn't depend on its SDK package is refused", () => {
  expect(errorsOf({ ...valid, dependencies: {} })).toEqual([
    "blueprints/aws/fixture/package.json doesn't depend on @aws-sdk/client-fixture-things",
  ]);
});

test("a Cloudflare service needs no package of its own", () => {
  const r2 = file(blueprint("cloudflare/r2/bucket"));
  expect(awsPackageErrors([r2], () => undefined)).toEqual([]);
});
