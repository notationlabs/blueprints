import { expect, test } from "vitest";
import { eb, queues, rules, withoutMetadata } from "../helpers.ts";

const rule = rules();
const queue = queues();

test("PutTargets calls of the same target at the same time can answer 200 with FailedEntryCount 1 and FailedEntries [{TargetId, ErrorCode ConcurrentModificationException, ErrorMessage 'Target {id} was modified concurrently.'}] instead of throwing", async () => {
  const { Name: Rule } = await rule("tgt-concurrent");
  const { arn } = await queue("tgt-concurrent");
  await eb.putTargets({ Rule, Targets: [{ Id: "t", Arn: arn }] });

  const failed: unknown[] = [];
  for (let round = 0; round < 10 && failed.length === 0; round++) {
    const answers = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        eb.putTargets({
          Rule,
          Targets: [{ Id: "t", Arn: arn, Input: String(i) }],
        }),
      ),
    );
    for (const answer of answers) {
      const body = withoutMetadata(answer);
      if (body.FailedEntryCount === 0) {
        expect(body).toEqual({ FailedEntryCount: 0, FailedEntries: [] });
      } else {
        failed.push(body);
      }
    }
  }
  expect(failed.length).toBeGreaterThan(0);
  for (const body of failed) {
    expect(body).toEqual({
      FailedEntryCount: 1,
      FailedEntries: [
        {
          TargetId: "t",
          ErrorCode: "ConcurrentModificationException",
          ErrorMessage: "Target t was modified concurrently.",
        },
      ],
    });
  }
});
