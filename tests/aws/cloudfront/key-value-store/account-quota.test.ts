import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { credentials, region } from "../helpers.ts";

test("AWS Service Quotas reports the default limit for key value stores", async () => {
  const quotas = new ServiceQuotas({ credentials, region });
  const { Quota } = await quotas.getAWSDefaultServiceQuota({
    ServiceCode: "cloudfront",
    QuotaCode: "L-BB92AA27",
  });
  expect(Quota).toMatchObject({
    QuotaName: "Key value stores per AWS account",
    Value: 200,
    Adjustable: true,
  });
});
