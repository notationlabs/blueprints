import { anycastRequest, quota } from "./anycast.ts";
import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  ServiceQuotas,
  type ListRequestedServiceQuotaChangeHistoryInput,
} from "../../../../blueprints/aws/service-quotas/index.ts";
import { values } from "../../../../blueprints/aws/service-quotas/requested-service-quota-change.ts";
import { expectError } from "../../../helpers.ts";

const quotas = new ServiceQuotas({ region: "us-east-1" });
const ServiceCode = "cloudfront";
const QuotaCode = "L-302B5900";

const validation = {
  kind: "invalid input",
  code: "ValidationException",
  status: 400,
};
const notFound = {
  kind: "not found",
  code: "NoSuchResourceException",
  status: 400,
};

async function failure(call: Promise<unknown>) {
  try {
    await call;
  } catch (error) {
    return error;
  }
  throw new Error("Expected the request to fail");
}

async function expectValidation(
  call: Promise<unknown>,
  member: string,
  constraint: string,
) {
  expectError(await failure(call), AwsInvalidInputError, {
    ...validation,
    message: `1 validation error detected: Value at '${member}' failed to satisfy constraint: Member must ${constraint}`,
  });
}

test("GetRequestedServiceQuotaChange rejects a missing or malformed ID with ValidationException and a well-formed unknown ID with NoSuchResourceException", async () => {
  await expectValidation(
    quotas.getRequestedServiceQuotaChange({} as never),
    "requestId",
    "not be null",
  );
  await expectValidation(
    quotas.getRequestedServiceQuotaChange({ RequestId: "!" }),
    "requestId",
    "satisfy regular expression pattern: [0-9a-zA-Z][a-zA-Z0-9-]{1,128}",
  );
  expectError(
    await failure(
      quotas.getRequestedServiceQuotaChange({ RequestId: randomUUID() }),
    ),
    AwsNotFoundError,
    {
      ...notFound,
      message:
        "The request failed because the specified requestId to increase the service quota does not exist.",
    },
  );
});

const listHistory = (filter: ListRequestedServiceQuotaChangeHistoryInput) =>
  quotas.listRequestedServiceQuotaChangeHistory({ ServiceCode, ...filter });

const listByQuota = ({
  ServiceCode: serviceCode = ServiceCode,
  ...filter
}: ListRequestedServiceQuotaChangeHistoryInput) =>
  quotas.listRequestedServiceQuotaChangeHistoryByQuota({
    ...filter,
    ServiceCode: serviceCode,
    QuotaCode,
  });

async function expectAcceptedFilters(
  list: typeof listHistory,
  expectedScope: { ServiceCode: string; QuotaCode?: string },
) {
  for (const QuotaRequestedAtLevel of ["ACCOUNT", "RESOURCE", "ALL"] as const) {
    const Status = "PARTIALLY_APPROVED";
    const { RequestedQuotas } = await list({
      Status,
      QuotaRequestedAtLevel,
      MaxResults: 1,
    });
    expect(RequestedQuotas).toEqual(expect.any(Array));
    expect(RequestedQuotas.length).toBeLessThanOrEqual(1);
    for (const request of RequestedQuotas) {
      expect(request).toMatchObject({ ...expectedScope, Status });
      if (QuotaRequestedAtLevel !== "ALL") {
        expect(request.QuotaRequestedAtLevel).toBe(QuotaRequestedAtLevel);
      }
    }
  }
}

test("ListRequestedServiceQuotaChangeHistory accepts PARTIALLY_APPROVED and ACCOUNT, RESOURCE and ALL requested-at-level filters", async () => {
  await expectAcceptedFilters(listHistory, { ServiceCode });
});

test("ListRequestedServiceQuotaChangeHistoryByQuota accepts PARTIALLY_APPROVED and ACCOUNT, RESOURCE and ALL requested-at-level filters", async () => {
  await expectAcceptedFilters(listByQuota, { ServiceCode, QuotaCode });
});

async function expectFilterErrors(list: typeof listHistory) {
  const error = await failure(list({ Status: "NO" as never }));
  expectError(error, AwsInvalidInputError, {
    ...validation,
    message:
      "1 validation error detected: Value at 'status' failed to satisfy constraint: Member must satisfy enum value set: [{values}]",
  });
  const statuses = (error as Error).message
    .split("[")[1]
    ?.split("]")[0]
    ?.split(", ");
  expect(statuses?.sort()).toEqual([...values.Status].sort());
  await expectValidation(
    list({ QuotaRequestedAtLevel: "NO" as never }),
    "quotaRequestedAtLevel",
    "satisfy enum value set: [ALL, ACCOUNT, RESOURCE]",
  );
  await expectValidation(
    list({ MaxResults: 0 }),
    "maxResults",
    "have value greater than or equal to 1",
  );
  await expectValidation(
    list({ MaxResults: 101 }),
    "maxResults",
    "have value less than or equal to 100",
  );
  await expectValidation(
    list({ NextToken: "!" }),
    "nextToken",
    "satisfy regular expression pattern: ^[a-zA-Z0-9/+]*={0,2}$",
  );
  expectError(
    await failure(list({ NextToken: "abcd" })),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidPaginationTokenException",
      status: 400,
      message:
        "You specified an invalid value for nextToken. You must get the value from the response to the previous API call.",
    },
  );
  expectError(
    await failure(list({ ServiceCode: `bp-${randomUUID()}` })),
    AwsNotFoundError,
    {
      ...notFound,
      message:
        "This service is not available in the current Region. Choose a different Region or a different service. ",
    },
  );
}

test("ListRequestedServiceQuotaChangeHistory rejects invalid filters, malformed and invalid pagination tokens, and unknown services", async () => {
  await expectFilterErrors(listHistory);
});

test("ListRequestedServiceQuotaChangeHistoryByQuota rejects invalid filters, malformed and invalid pagination tokens, and unknown services", async () => {
  await expectFilterErrors(listByQuota);
});

test("ListRequestedServiceQuotaChangeHistory accepts omitted ServiceCode", async () => {
  const { RequestedQuotas } =
    await quotas.listRequestedServiceQuotaChangeHistory({});
  expect(RequestedQuotas).toEqual(expect.any(Array));
});

test("ListRequestedServiceQuotaChangeHistoryByQuota requires both codes, rejects a malformed quota code and returns empty history for an unknown quota code", async () => {
  await expectValidation(
    quotas.listRequestedServiceQuotaChangeHistoryByQuota({
      QuotaCode,
    } as never),
    "serviceCode",
    "not be null",
  );
  await expectValidation(
    quotas.listRequestedServiceQuotaChangeHistoryByQuota({
      ServiceCode,
    } as never),
    "quotaCode",
    "not be null",
  );
  expectError(
    await failure(
      quotas.listRequestedServiceQuotaChangeHistoryByQuota({
        ServiceCode,
        QuotaCode: "!",
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "IllegalArgumentException",
      status: 400,
      message:
        "QuotaCode failed to satisfy constraint: Member must satisfy regular expression pattern: [a-zA-Z][a-zA-Z0-9-]{1,128}",
    },
  );
  const unknown = await quotas.listRequestedServiceQuotaChangeHistoryByQuota({
    ServiceCode,
    QuotaCode: "not-a-real-quota-code",
  });
  expect(unknown.RequestedQuotas).toEqual([]);
  expect(unknown.NextToken).toBeUndefined();
});

test("Both histories and GetRequestedServiceQuotaChange return the same account request details", async ({
  skip,
}) => {
  const { RequestedQuotas } =
    await quotas.listRequestedServiceQuotaChangeHistoryByQuota(quota);
  const request = RequestedQuotas[0];
  if (!request) return skip("No CloudFront Anycast quota request in history");
  const { RequestedQuota } = await quotas.getRequestedServiceQuotaChange({
    RequestId: request.Id,
  });
  let NextToken: string | undefined;
  let listed;
  do {
    const history = await quotas.listRequestedServiceQuotaChangeHistory({
      ServiceCode,
      QuotaRequestedAtLevel: "ACCOUNT",
      NextToken,
    });
    listed = history.RequestedQuotas.find((item) => item.Id === request.Id);
    NextToken = history.NextToken;
  } while (!listed && NextToken);
  for (const item of [request, RequestedQuota, listed]) {
    expect(item).toMatchObject(anycastRequest);
    expect(item?.Id).toBe(request.Id);
    expect(item?.QuotaContext).toBeUndefined();
    if (item?.Status === "CASE_OPENED") {
      expect(item.CaseId).toEqual(expect.any(String));
      expect(item.LastUpdated).toEqual(expect.any(Date));
    }
  }
});
