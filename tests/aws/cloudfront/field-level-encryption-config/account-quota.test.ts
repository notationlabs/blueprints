import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { credentials, region } from "../helpers.ts";

test("AWS Service Quotas lists an adjustable default of 10 field-level encryption configurations per account", async () => {
  const quotas = new ServiceQuotas({ credentials, region });
  const { Quota } = await quotas.getAWSDefaultServiceQuota({
    ServiceCode: "cloudfront",
    QuotaCode: "L-DE0FED64",
  });
  expect(Quota).toMatchObject({
    QuotaName: expect.stringContaining("field-level encryption configurations"),
    Value: 10,
    Adjustable: true,
  });
});
