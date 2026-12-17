import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, test } from "vitest";
import { parse } from "yaml";
import { scaffold } from "../../cli/lib/writers/service.ts";
import { quotaInventory } from "../../cli/lib/reports/quotas.ts";
import { smithyInventory } from "../../cli/lib/reports/discovery.ts";
import {
  providerPackageDirs,
  readPackage,
} from "../../cli/lib/files/packages.ts";
import { readService } from "../../cli/lib/files/services.ts";

test("scaffold adds a workspace package once and preserves the existing catalog", async () => {
  const cwd = process.cwd();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "blueprint-service-"));
  try {
    for (const file of [
      "package.json",
      "pnpm-workspace.yaml",
      "blueprints/aws/cloudfront/package.json",
      "blueprints/aws/cloudfront/tsconfig.json",
    ]) {
      fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      fs.copyFileSync(file, path.join(dir, file));
    }
    process.chdir(dir);
    const url = "https://example.org/test.json";
    const before = parse(fs.readFileSync("pnpm-workspace.yaml", "utf8"));
    await expect(scaffold("aws/../bad", url, "^3.0.0")).rejects.toThrow();
    await expect(scaffold("aws/example", url)).rejects.toThrow(/--sdk/);
    expect(fs.existsSync("blueprints/aws/example")).toBe(false);
    await scaffold("aws/example", url, "^3.0.0");
    expect(providerPackageDirs()).not.toContain("blueprints/aws/example");
    fs.writeFileSync("blueprints/aws/example/index.ts", "export {}");
    expect(providerPackageDirs()).toContain("blueprints/aws/example");
    const sdk = "@aws-sdk/client-example";
    expect(readPackage("blueprints/aws/example")).toMatchObject({
      name: "@notation/blueprints-aws-example",
      dependencies: { [sdk]: "catalog:" },
    });
    expect(parse(fs.readFileSync("pnpm-workspace.yaml", "utf8"))).toEqual({
      ...before,
      catalog: { ...before.catalog, [sdk]: "^3.0.0" },
    });
    expect(readService("aws/example")?.model).toEqual({ smithy: url });
    expect(fs.readFileSync("tests/aws/example/helpers.ts", "utf8")).toContain(
      "fixtures",
    );
    await expect(scaffold("aws/example", url, "^3.0.0")).rejects.toThrow(
      /already exists/,
    );
  } finally {
    process.chdir(cwd);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("discovery groups bound resources and distinguishes input identifiers", () => {
  const shapes = {
    "s#Service": {
      type: "service",
      resources: [{ target: "s#Item" }],
      operations: [{ target: "s#Other" }],
    },
    "other#GetItem": { type: "operation" },
    "s#Unused": { type: "resource", read: { target: "s#GetItem" } },
    "s#Item": {
      operations: [{ target: "s#GetItem" }],
      type: "resource",
      read: { target: "s#GetItem" },
      identifiers: { Id: { target: "s#String" } },
    },
    "s#GetItem": {
      type: "operation",
      input: { target: "s#Input" },
      errors: [{ target: "s#Missing" }],
    },
    "s#Other": { type: "operation", input: { target: "s#Input" } },
    "s#Input": { type: "structure", members: { Id: { target: "s#String" } } },
  };
  expect(smithyInventory(shapes, ["GetItem", "Other"])).toEqual({
    "Item(Id)": ["GetItem"],
    "Input: Id": ["Other"],
  });
  expect(smithyInventory(shapes, ["GetItem"], "GetItem")).toMatchObject({
    input: { Id: "String" },
    errors: ["Missing"],
  });
});

test("preflight preserves missing applied quotas and follows pagination", async () => {
  const inventory = await quotaInventory(
    {
      async listAWSDefaultServiceQuotas() {
        return {
          Quotas: [
            { QuotaCode: "A", Value: 0 },
            { QuotaCode: "B", Value: 1 },
          ],
          $metadata: {},
        };
      },
      async listServiceQuotas(input: { NextToken?: string }) {
        return input.NextToken
          ? { Quotas: [{ QuotaCode: "B", Value: 2 }], $metadata: {} }
          : { NextToken: "next", $metadata: {} };
      },
    } as Parameters<typeof quotaInventory>[0],
    "example",
  );
  expect(inventory).toEqual([
    { source: "default", quota: { QuotaCode: "A", Value: 0 } },
    { source: "applied", quota: { QuotaCode: "B", Value: 2 } },
  ]);
});

test("a failed cleanup leaves only the failed fixture in the inventory", async () => {
  const { fixtureStack } = await import("../aws/fixtures.ts");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "blueprint-fixtures-"));
  try {
    const { register, cleanup } = fixtureStack(dir);
    const order: string[] = [];
    register("parent", async () => order.push("parent"));
    register(
      "child",
      async () => {
        order.push("child");
        throw new Error("in use");
      },
      "eu-west-1",
    );
    expect(fs.readdirSync(dir)).toHaveLength(2);
    await expect(cleanup()).rejects.toThrow("child");
    expect(order).toEqual(["child", "parent"]);
    expect(
      fs
        .readdirSync(dir)
        .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))),
    ).toEqual([expect.objectContaining({ id: "child", region: "eu-west-1" })]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
