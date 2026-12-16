import type {
  ServiceQuota,
  ServiceQuotas,
} from "@aws-sdk/client-service-quotas";

/** The applied list can omit quotas even when their published default is zero. */
export async function quotaInventory(
  client: Pick<
    ServiceQuotas,
    "listAWSDefaultServiceQuotas" | "listServiceQuotas"
  >,
  ServiceCode: string,
) {
  const entries = new Map<
    string,
    { quota: ServiceQuota; source: "default" | "applied" }
  >();
  for (const source of ["default", "applied"] as const) {
    let NextToken: string | undefined;
    do {
      const input = { ServiceCode, NextToken };
      const page =
        source === "default"
          ? await client.listAWSDefaultServiceQuotas(input)
          : await client.listServiceQuotas(input);
      for (const quota of page.Quotas ?? []) {
        if (quota.QuotaCode) entries.set(quota.QuotaCode, { quota, source });
      }
      NextToken = page.NextToken;
    } while (NextToken);
  }
  return [...entries.values()];
}
