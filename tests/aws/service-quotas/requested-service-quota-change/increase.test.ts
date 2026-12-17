import { ServiceQuotas as QuotaCatalog } from "@aws-sdk/client-service-quotas";
import { STS } from "@aws-sdk/client-sts";
import { expect, test, vi } from "vitest";
import { anycastRequest, quota } from "./anycast.ts";
import { ServiceQuotas } from "../../../../blueprints/aws/service-quotas/index.ts";

const account = process.env.AWS_REQUEST_ANYCAST_QUOTA_FOR_ACCOUNT;
// Submitting can open a support case. AWS has no API to withdraw the request.
test(
  "RequestServiceQuotaIncrease returns a request ID that GetRequestedServiceQuotaChange and both history calls can find",
  { skip: !account, retry: 0 },
  async () => {
    vi.stubEnv("AWS_MAX_ATTEMPTS", "1");
    try {
      const region = "us-east-1";
      const sts = new STS({ region });
      const { Account } = await sts.getCallerIdentity({});
      expect(Account).toBe(account);
      const options = { region, credentials: sts.config.credentials };
      const client = new ServiceQuotas(options);
      const catalog = new QuotaCatalog(options);
      const { Quota } = await catalog.getAWSDefaultServiceQuota(quota);
      expect(Quota).toMatchObject({
        ...quota,
        Adjustable: true,
        GlobalQuota: true,
        Value: 0,
      });
      let NextToken: string | undefined;
      do {
        const page = await catalog.listServiceQuotas({
          ServiceCode: quota.ServiceCode,
          NextToken,
        });
        const applied = page.Quotas?.find(
          (q) => q.QuotaCode === quota.QuotaCode,
        );
        if (applied) expect(applied.Value).toBe(0);
        NextToken = page.NextToken;
      } while (NextToken);
      do {
        const page = await client.listRequestedServiceQuotaChangeHistoryByQuota(
          { ...quota, NextToken },
        );
        expect(
          page.RequestedQuotas,
          "A quota request already exists",
        ).toHaveLength(0);
        NextToken = page.NextToken;
      } while (NextToken);

      const request = { ...quota, DesiredValue: 1 };
      const { RequestedQuota } = await client.requestServiceQuotaIncrease({
        ...request,
        SupportCaseAllowed: true,
      });
      const RequestId = RequestedQuota.Id;
      console.log("Quota request", RequestId, RequestedQuota.Status);
      expect(RequestId).toEqual(expect.any(String));
      const match = {
        ...anycastRequest,
        ...request,
        Id: RequestId,
      };
      expect(RequestedQuota).toMatchObject(match);
      expect(RequestedQuota.RequestType).toBeUndefined();
      expect(RequestedQuota.QuotaContext).toBeUndefined();
      if (RequestedQuota.Status === "PENDING") {
        expect(RequestedQuota.CaseId).toBeUndefined();
        expect(RequestedQuota.LastUpdated).toBeUndefined();
      }
      await expect
        .poll(
          async () =>
            (await client.getRequestedServiceQuotaChange({ RequestId }))
              .RequestedQuota,
          { timeout: 60000, interval: 3000 },
        )
        .toMatchObject(match);
      for (const list of [
        (NextToken?: string) =>
          client.listRequestedServiceQuotaChangeHistoryByQuota({
            ...quota,
            NextToken,
          }),
        (NextToken?: string) =>
          client.listRequestedServiceQuotaChangeHistory({
            ServiceCode: quota.ServiceCode,
            NextToken,
          }),
      ]) {
        await expect
          .poll(
            async () => {
              let token: string | undefined;
              do {
                const page = await list(token);
                const found = page.RequestedQuotas.find(
                  (item) => item.Id === RequestId,
                );
                if (found) return found;
                token = page.NextToken;
              } while (token);
            },
            { timeout: 60000, interval: 3000 },
          )
          .toMatchObject(match);
      }
    } finally {
      vi.unstubAllEnvs();
    }
  },
);
