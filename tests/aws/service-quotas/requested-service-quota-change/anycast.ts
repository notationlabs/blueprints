import { expect } from "vitest";
import { values } from "../../../../blueprints/aws/service-quotas/requested-service-quota-change.ts";

export const quota = { ServiceCode: "cloudfront", QuotaCode: "L-6A19EDFD" };

export const anycastRequest = {
  ...quota,
  Id: expect.any(String),
  DesiredValue: expect.any(Number),
  ServiceName: expect.any(String),
  QuotaName: expect.any(String),
  Status: expect.toBeOneOf([...values.Status]),
  Created: expect.any(Date),
  Requester: expect.any(String),
  QuotaArn: expect.any(String),
  GlobalQuota: true,
  Unit: expect.any(String),
  QuotaRequestedAtLevel: "ACCOUNT",
};
