import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { AwsQuotaExceededError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { credentials, region, name } from "../helpers.ts";
import { cloudfront, failure, destroyStore } from "./helpers.ts";

test(
  "CreateKeyValueStore refuses the 201st store with EntityLimitExceeded 400",
  {
    skip: process.env.AWS_CLOUDFRONT_TEST_ACCOUNT_QUOTAS !== "1",
    tags: ["cost"],
    timeout: 30 * 60_000,
  },
  async () => {
    const { Quota } = await new ServiceQuotas({
      credentials,
      region,
    }).getServiceQuota({
      ServiceCode: "cloudfront",
      QuotaCode: "L-BB92AA27",
    });
    expect(Quota?.Value).toBe(200);
    const { KeyValueStoreList } = await cloudfront.listKeyValueStores({});
    expect(KeyValueStoreList?.Quantity).toBe(0);
    const names: string[] = [];
    const create = async () => {
      const { KeyValueStore } = await cloudfront.createKeyValueStore({
        Name: name("quota"),
      });
      names.push(KeyValueStore.Name);
    };
    try {
      for (let i = 0; i < 200; i++) await create();
      expectError(await failure(create()), AwsQuotaExceededError, {
        kind: "quota",
        code: "EntityLimitExceeded",
        status: 400,
      });
    } finally {
      const errors: unknown[] = [];
      for (const Name of names)
        await destroyStore(Name).catch((error) => errors.push(error));
      if (errors.length) throw new AggregateError(errors);
    }
  },
);
