import { expect, test } from "vitest";
import {
  AwsError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { lambda } from "../helpers.ts";
import { accountId, expectEntry, resources } from "./helpers.ts";

const { createFunction } = resources();

test("AddPermission that would make the policy bigger than 20480 is PolicyLengthExceededException 400 'The final policy size ({n}) is bigger than the limit (20480).' and adds nothing", async () => {
  const account = await accountId();
  const { FunctionName } = await createFunction("perm-size");
  const F = FunctionName!;

  let refused: AwsError | undefined;
  let added = 0;
  while (!refused && added < 400) {
    try {
      await lambda.addPermission({
        FunctionName: F,
        StatementId: `s${String(added).padStart(3, "0")}`,
        Action: "lambda:InvokeFunction",
        Principal: account,
      });
      added++;
    } catch (error) {
      if (!(error instanceof AwsError)) throw error;
      refused = error;
    }
  }
  const { Policy, RevisionId } = await lambda.getPolicy({ FunctionName: F });
  console.log(
    `${added} statements added; refused: ${refused?.message}; GetPolicy's Policy is ${Policy.length} characters`,
  );

  expect(refused?.message).toMatch(
    /^The final policy size \(\d+\) is bigger than the limit \(20480\)\.$/,
  );
  expectEntry(refused, AwsQuotaExceededError, {
    kind: "quota",
    code: "PolicyLengthExceededException",
    status: 400,
    message: "The final policy size ({size}) is bigger than the limit (20480).",
  });
  // With these statements, about a hundred fit.
  expect(added).toBeGreaterThan(90);
  expect(added).toBeLessThan(130);
  // The refused statement isn't in the policy.
  const sids = JSON.parse(Policy).Statement.map((s: { Sid: string }) => s.Sid);
  expect(sids).toHaveLength(added);
  expect(sids).not.toContain(`s${String(added).padStart(3, "0")}`);
  expect((await lambda.getPolicy({ FunctionName: F })).RevisionId).toBe(
    RevisionId,
  );
}, 300_000);
