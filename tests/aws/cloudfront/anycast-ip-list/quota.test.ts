import { randomBytes } from "node:crypto";
import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { AwsQuotaExceededError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { credentials, name, region } from "../helpers.ts";
import { refusedCreate } from "./helpers.ts";

const create = refusedCreate();

test(
  "in an account whose quota of Anycast static IP lists is 0, CreateAnycastIpList with valid input is EntityLimitExceeded 400 'To request a limit increase for your Anycast static IP list, contact AWS Support: {url}' and creates no list",
  {
    tags: ["cost"],
    skip: process.env.AWS_CLOUDFRONT_TEST_ZERO_ANYCAST_QUOTA !== "1",
  },
  async () => {
    const quotas = new ServiceQuotas({ credentials, region });
    const { Quota } = await quotas.getServiceQuota({
      ServiceCode: "cloudfront",
      QuotaCode: "L-6A19EDFD",
    });
    expect(Quota?.ErrorReason).toBeUndefined();
    expect(Quota?.Value, "The applied Anycast IP list quota must be zero").toBe(
      0,
    );

    const inputs = [
      { IpCount: 3 },
      { IpCount: 21 },
      { IpCount: 3, IpAddressType: "ipv4" as const },
      { IpCount: 3, IpAddressType: "dualstack" as const },
      // A Name of 64 characters, the longest.
      { IpCount: 3, Name: "q".repeat(56) + randomBytes(4).toString("hex") },
    ];
    for (const input of inputs) {
      const Name = input.Name ?? name("aip-quota");
      const error = await create({ ...input, Name });
      expect(error.message).toBe(
        "To request a limit increase for your Anycast static IP list, contact AWS Support: https://us-east-1.console.aws.amazon.com/servicequotas/home/services/cloudfront/quotas/L-6A19EDFD",
      );
      expectError(error, AwsQuotaExceededError, {
        kind: "quota",
        code: "EntityLimitExceeded",
        status: 400,
        message:
          "To request a limit increase for your Anycast static IP list, contact AWS Support: {url}",
      });
    }
  },
);
