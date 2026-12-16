import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { credentials, region } from "../helpers.ts";

test("AWS Service Quotas reports the default limits for trust stores and their certificates", async () => {
  const quotas = new ServiceQuotas({ credentials, region });
  for (const [QuotaCode, QuotaName, Value, Unit, Adjustable] of [
    [
      "L-F6F30A7D",
      "Maximum number of trust stores per AWS account",
      20,
      "None",
      true,
    ],
    [
      "L-3FC44142",
      "Maximum number of distributions associated with the same trust store",
      300,
      "None",
      true,
    ],
    [
      "L-061D6ADD",
      "Maximum number of certificates per trust store",
      25,
      "None",
      true,
    ],
    [
      "L-59F2769C",
      "Maximum CA bundle size per trust store",
      1024,
      "Kilobytes",
      false,
    ],
    [
      "L-E55DEA80",
      "Maximum certificate size in trust store CA bundle",
      16,
      "Kilobytes",
      true,
    ],
  ] as const) {
    const { Quota } = await quotas.getAWSDefaultServiceQuota({
      ServiceCode: "cloudfront",
      QuotaCode,
    });
    expect(Quota).toMatchObject({ QuotaName, Value, Unit, Adjustable });
  }
});
