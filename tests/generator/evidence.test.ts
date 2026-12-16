import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, test } from "vitest";
import { evidence, passedTests, testNames } from "../../cli/lib/files/tests.ts";

const cases = [1, 2];
test.each(cases)("named table row %i", (n) => expect(n).toBeGreaterThan(0));

test("only passing tests and complete tables yield evidence", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "evidence-"));
  try {
    const name = path.join(dir, "example.test.ts");
    fs.writeFileSync(
      name,
      [
        '// test("ignored", fn)',
        'test("ok",fn)',
        'test("billed",fn)',
        'test.each(rows)("case %i", fn)',
        'it.each<[string]>([["x"]])("other %s",fn)',
      ].join("\n"),
    );
    expect([...testNames(name)]).toEqual([
      "ok",
      "billed",
      "case %i",
      "other %s",
    ]);
    const report = path.join(dir, "report.json");
    const write = (status: string) =>
      fs.writeFileSync(
        report,
        JSON.stringify({
          testResults: [
            {
              name,
              status,
              assertionResults: [
                { title: "ok", status: "passed" },
                { title: "billed", status: "pending" },
                { title: "case 1", location: { line: 4 }, status: "passed" },
                { title: "case 2", location: { line: 4 }, status: "pending" },
                { title: "other x", location: { line: 5 }, status: "passed" },
              ],
            },
          ],
        }),
      );
    write("passed");
    expect(evidence(passedTests(report)).map((x) => x.name)).toEqual([
      "ok",
      "other %s",
    ]);
    write("failed");
    expect(evidence(passedTests(report))).toEqual([]);
  } finally {
    fs.rmSync(dir, { force: true, recursive: true });
  }
});

test("a concurrent run cannot enter and a failing run releases its lock", async () => {
  const { withTestLock, testService } =
    await import("../../cli/lib/files/test-run.ts");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lock-"));
  try {
    await expect(
      withTestLock(async () => {
        await expect(withTestLock(async () => 1, dir)).rejects.toThrow(
          "Another provider",
        );
        throw Error("fixture failed");
      }, dir),
    ).rejects.toThrow("fixture failed");
    expect(await withTestLock(async () => 2, dir)).toBe(2);
    expect(
      testService(["tests/aws/cloudfront/function/"], ["aws/cloudfront"]),
    ).toBe("aws/cloudfront");
    expect(
      testService(
        ["tests/aws/cloudfront/function/", "tests/aws/s3"],
        ["aws/cloudfront"],
      ),
    ).toBeUndefined();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
