import { afterAll, expect, test } from "vitest";
import { matchError } from "@notation/blueprints-core";
import { destroy, groupName, logs } from "./helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

const aborted = {
  kind: "retry",
  code: "OperationAbortedException",
  status: 400,
  message:
    "A conflicting operation is currently in progress against this resource. Please try again.",
};
const throttled = {
  kind: "retry",
  code: "ThrottlingException",
  message: "Rate exceeded",
};

test("concurrent PutRetentionPolicy calls on one log group are partly refused with OperationAbortedException (400)", async () => {
  const name = groupName("aborted");
  names.push(name);
  await logs.createLogGroup({ logGroupName: name });
  const days = [
    1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1096, 1827,
    2192, 2557, 2922,
  ] as const;
  const results = await Promise.allSettled(
    days.map((retentionInDays) =>
      logs.putRetentionPolicy({ logGroupName: name, retentionInDays }),
    ),
  );
  const errors = results.flatMap((result) =>
    result.status === "rejected"
      ? [matchError(result.reason, logs.putRetentionPolicy)]
      : [],
  );
  expect(errors.length).toBeLessThan(days.length);
  expect(errors).toContainEqual(aborted);
  // Bursts also hit the request rate limit, which the SDK retries before giving up.
  for (const error of errors) {
    expect([aborted, throttled]).toContainEqual(error);
  }
});
