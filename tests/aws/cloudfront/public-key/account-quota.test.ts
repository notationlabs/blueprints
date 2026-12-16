import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { credentials, region } from "../helpers.ts";

test("AWS Service Quotas lists an adjustable default of 10 public keys per account", async () => {
  const quotas = new ServiceQuotas({ credentials, region });
  const { Quota } = await quotas.getAWSDefaultServiceQuota({
    ServiceCode: "cloudfront",
    QuotaCode: "L-302B5900",
  });
  expect(Quota).toMatchObject({
    QuotaName: expect.stringContaining("public keys"),
    Value: 10,
    Adjustable: true,
  });
});
