import { afterAll, expect, test } from "vitest";
import {
  CreateLogGroupCommand,
  PutRetentionPolicyCommand,
} from "@aws-sdk/client-cloudwatch-logs";
import { destroy, groupName, logs } from "./helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

test("concurrent PutRetentionPolicy calls on one log group are partly refused with OperationAbortedException (400)", async () => {
  const name = groupName("aborted");
  names.push(name);
  await logs.send(new CreateLogGroupCommand({ logGroupName: name }));
  const days = [
    1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1096, 1827,
    2192, 2557, 2922,
  ];
  const results = await Promise.allSettled(
    days.map((retentionInDays) =>
      logs.send(
        new PutRetentionPolicyCommand({ logGroupName: name, retentionInDays }),
      ),
    ),
  );
  const errors = results.flatMap((result) =>
    result.status === "rejected"
      ? [
          {
            name: result.reason.name,
            message: result.reason.message,
            status: result.reason.$metadata?.httpStatusCode,
          },
        ]
      : [],
  );
  expect(errors.length).toBeLessThan(days.length);
  expect(errors).toContainEqual({
    name: "OperationAbortedException",
    message:
      "A conflicting operation is currently in progress against this resource. Please try again.",
    status: 400,
  });
  // Bursts also hit the request rate limit, which the SDK retries before giving up.
  for (const error of errors) {
    expect(["OperationAbortedException", "ThrottlingException"]).toContain(
      error.name,
    );
  }
});
