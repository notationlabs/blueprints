import fs from "node:fs";
import { expect, test } from "vitest";
import {
  awsPackageErrors,
  awsSdk,
  type LoadPackage,
  PROVIDER_PACKAGE_DIRS,
  type PackageJson,
} from "../../cli/lib/files/packages.ts";
import { blueprint, file } from "./fixtures.ts";

// The exports of a fake SDK package: the SDK's base class as `__Client`, the
// client class, the aggregated class, which extends the client class, and an
// exception, as an `@aws-sdk/client-*` package exports them.
function fakeSdk(prefix: string) {
  class __Client {}
  class Client extends __Client {}
  class Aggregated extends Client {}
  return {
    __Client,
    [`${prefix}Client`]: Client,
    [prefix]: Aggregated,
    [`${prefix}ServiceException`]: class extends Error {},
  };
}

// A package that depends on `sdk`, and a loader that gives `exports` for it.
const sdkPackage = (sdk: string, exports: Record<string, unknown>) => ({
  pkg: {
    name: "@notation/blueprints-aws-fixture",
    version: "0.1.0",
    dependencies: {
      [sdk]: "^3.0.0",
      "@notation/blueprints-core": "workspace:^",
    },
  },
  load: ((name) => (name === sdk ? exports : undefined)) as LoadPackage,
});

test.each([
  ["@aws-sdk/client-sfn", "SFN"],
  ["@aws-sdk/client-ssm", "SSM"],
  ["@aws-sdk/client-acm", "ACM"],
])("the SDK of a package that depends on %s is its %sClient", (sdk, prefix) => {
  const { pkg, load } = sdkPackage(sdk, fakeSdk(prefix));
  expect(awsSdk("blueprints/aws/fixture", pkg, load)).toEqual({
    package: sdk,
    client: `${prefix}Client`,
  });
});

test("the SDK of the CloudWatch Logs package is read from its installed SDK package", () => {
  expect(awsSdk("blueprints/aws/cloudwatch-logs")).toEqual({
    package: "@aws-sdk/client-cloudwatch-logs",
    client: "CloudWatchLogsClient",
  });
});

test("the client of a package that depends on the SigV4A signer imports it", () => {
  const { pkg, load } = sdkPackage("@aws-sdk/client-sfn", fakeSdk("SFN"));
  const signer = "@aws-sdk/signature-v4a";
  const dependencies = { ...pkg.dependencies, [signer]: "^3.0.0" };
  expect(
    awsSdk("blueprints/aws/fixture", { ...pkg, dependencies }, load),
  ).toMatchObject({ client: "SFNClient", signer });
  const client = (service: string) =>
    fs.readFileSync(`blueprints/aws/${service}/index.ts`, "utf8");
  expect(client("cloudfront-keyvaluestore")).toContain(`import "${signer}";`);
  expect(client("cloudfront")).not.toContain(signer);
});

test("a package's SDK is refused unless the package depends on one installed SDK package that exports one client class", () => {
  const dir = "blueprints/aws/fixture";
  const { pkg, load } = sdkPackage("@aws-sdk/client-sfn", fakeSdk("SFN"));
  expect(() => awsSdk(dir, { ...pkg, dependencies: {} }, load)).toThrow(
    "blueprints/aws/fixture/package.json has no @aws-sdk/client-* dependency",
  );
  expect(() =>
    awsSdk(
      dir,
      {
        ...pkg,
        dependencies: {
          "@aws-sdk/client-sfn": "^3.0.0",
          "@aws-sdk/client-ssm": "^3.0.0",
        },
      },
      load,
    ),
  ).toThrow(
    "blueprints/aws/fixture/package.json depends on @aws-sdk/client-sfn, @aws-sdk/client-ssm; it must depend on exactly one @aws-sdk/client-* package",
  );
  expect(() => awsSdk(dir, pkg, () => undefined)).toThrow(
    "blueprints/aws/fixture/package.json depends on @aws-sdk/client-sfn, which isn't installed: run pnpm install",
  );
  expect(() => awsSdk(dir, pkg, () => ({ SFNClient: class {} }))).toThrow(
    "@aws-sdk/client-sfn exports no client class, not one",
  );
  const { __Client } = fakeSdk("SFN");
  const twoClients = {
    __Client,
    AClient: class extends __Client {},
    BClient: class extends __Client {},
  };
  expect(() => awsSdk(dir, pkg, () => twoClients)).toThrow(
    "@aws-sdk/client-sfn exports the client classes AClient, BClient, not one",
  );
});

const things = file(
  blueprint("aws/fixture/thing", {
    provider: "AWS",
    service: "Fixture Things",
  }),
);

// The errors of the fixture service's package, when its directory has `pkg`
// and the SDK package that it depends on exports `sdk`, or isn't installed
// when `sdk` is null.
const errorsOf = (
  pkg: PackageJson | undefined,
  sdk: Record<string, unknown> | null = fakeSdk("Fixture"),
) =>
  awsPackageErrors(
    [things],
    (dir) => (dir === "blueprints/aws/fixture" ? pkg : undefined),
    () => () => sdk ?? undefined,
  );

const valid: PackageJson = {
  name: "@notation/blueprints-aws-fixture",
  version: "0.1.0",
  dependencies: { "@aws-sdk/client-fixture": "^3.0.0" },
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

test("an AWS service whose directory isn't named for its SDK package is refused", () => {
  const logs = file(
    blueprint("aws/logs/log-group", {
      provider: "AWS",
      service: "CloudWatch Logs",
    }),
  );
  const pkg: PackageJson = {
    name: "@notation/blueprints-aws-logs",
    version: "0.1.0",
    dependencies: { "@aws-sdk/client-cloudwatch-logs": "^3.0.0" },
  };
  expect(
    awsPackageErrors(
      [logs],
      (dir) => (dir === "blueprints/aws/logs" ? pkg : undefined),
      () => () => fakeSdk("CloudWatchLogs"),
    ),
  ).toEqual([
    "blueprints/aws/logs/package.json depends on @aws-sdk/client-cloudwatch-logs, not @aws-sdk/client-logs: an AWS service's directory has the name of its SDK package",
  ]);
});

test("an AWS service's package that depends on another service's SDK package is refused", () => {
  const { pkg, load } = sdkPackage("@aws-sdk/client-sfn", fakeSdk("SFN"));
  expect(
    awsPackageErrors(
      [things],
      () => pkg,
      () => load,
    ),
  ).toEqual([
    "blueprints/aws/fixture/package.json depends on @aws-sdk/client-sfn, not @aws-sdk/client-fixture: an AWS service's directory has the name of its SDK package",
  ]);
});

test("an AWS service's package that depends on another service's SDK package that isn't installed is refused for the name", () => {
  expect(
    errorsOf(
      { ...valid, dependencies: { "@aws-sdk/client-sfn": "^3.0.0" } },
      null,
    ),
  ).toEqual([
    "blueprints/aws/fixture/package.json depends on @aws-sdk/client-sfn, not @aws-sdk/client-fixture: an AWS service's directory has the name of its SDK package",
  ]);
});

test("an AWS service's package whose SDK can't be read is refused", () => {
  expect(errorsOf({ ...valid, dependencies: {} })).toEqual([
    "blueprints/aws/fixture/package.json has no @aws-sdk/client-* dependency",
  ]);
  expect(errorsOf(valid, null)).toEqual([
    "blueprints/aws/fixture/package.json depends on @aws-sdk/client-fixture, which isn't installed: run pnpm install",
  ]);
});

test("a Cloudflare service needs no package of its own", () => {
  const r2 = file(blueprint("cloudflare/r2/bucket"));
  expect(awsPackageErrors([r2], () => undefined)).toEqual([]);
});

test("the workspace's provider packages are the directories that PROVIDER_PACKAGE_DIRS lists", () => {
  const listed = fs
    .readFileSync("pnpm-workspace.yaml", "utf8")
    .split("\n")
    .flatMap((line) => line.match(/^\s+- "(blueprints\/[^"]+)"$/)?.[1] ?? []);
  expect(listed).toEqual(PROVIDER_PACKAGE_DIRS);
});
