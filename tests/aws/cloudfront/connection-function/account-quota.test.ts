import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { credentials, region } from "../helpers.ts";

test("AWS Service Quotas reports the default limit for connection functions", async () => {
  const quotas = new ServiceQuotas({ credentials, region });
  const { Quota } = await quotas.getAWSDefaultServiceQuota({
    ServiceCode: "cloudfront",
    QuotaCode: "L-D0422299",
  });
  expect(Quota).toMatchObject({
    QuotaName: "Maximum number of connection functions per AWS account",
    Value: 100,
    Adjustable: true,
  });
});
