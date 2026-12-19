import { expect, test } from "vitest";
import { account_id, email } from "../helpers.ts";

test("the limits give the account's quota, its usage and which recipients it can send to", async () => {
  const limits = await email.getSendingLimits({ account_id });
  expect(limits).toEqual({
    quota: { unit: "day", value: expect.any(Number) },
    usage: {
      over_quota: false,
      resets_at: limits.usage?.resets_at ?? null,
      sent: expect.any(Number),
    },
    recipient_mode: "arbitrary",
  });
});

test("the reputation gives the account's status and the policy that decides it", async () => {
  const band = {
    warning_at: expect.any(Number),
    at_risk_at: expect.any(Number),
    minimum_denominator: expect.any(Number),
  };
  const reputation = await email.getSendingReputation({ account_id });
  expect(["healthy", "warning"]).toContain(reputation.status);
  expect(reputation.active_policy).toMatchObject({
    complaint: band,
    customer_bounce: band,
    spam_rejection: band,
    suspension_after_hours: expect.any(Number),
  });
  expect(Object.keys(reputation)).toEqual(
    expect.arrayContaining([
      "evaluated_at",
      "grace_started_at",
      "status_since",
    ]),
  );
});
