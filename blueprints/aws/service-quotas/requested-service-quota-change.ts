// Generated from requested-service-quota-change.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  RequestType: ["AutomaticManagement"],
  Status: [
    "PENDING",
    "CASE_OPENED",
    "APPROVED",
    "PARTIALLY_APPROVED",
    "DENIED",
    "CASE_CLOSED",
    "NOT_APPROVED",
    "INVALID_REQUEST",
  ],
  QuotaRequestedAtLevel: ["ACCOUNT", "RESOURCE", "ALL"],
  "QuotaContext.ContextScope": ["RESOURCE", "ACCOUNT"],
  "QuotaContext.AdjustableAtLevel": ["ACCOUNT", "PER_RESOURCE", "ALL"],
} as const;

/** The values of `RequestType`. */
export type RequestedServiceQuotaChangeRequestType =
  (typeof values.RequestType)[number];

/** The values of `Status`. */
export type RequestedServiceQuotaChangeStatus = (typeof values.Status)[number];

/** The values of `QuotaRequestedAtLevel`. */
export type RequestedServiceQuotaChangeQuotaRequestedAtLevel =
  (typeof values.QuotaRequestedAtLevel)[number];

/** The values of `QuotaContext.ContextScope`. */
export type RequestedServiceQuotaChangeQuotaContextContextScope =
  (typeof values)["QuotaContext.ContextScope"][number];

/** The values of `QuotaContext.AdjustableAtLevel`. */
export type RequestedServiceQuotaChangeQuotaContextAdjustableAtLevel =
  (typeof values)["QuotaContext.AdjustableAtLevel"][number];

/** The Service quota increase request, with the fields of all of its calls. */
export type RequestedServiceQuotaChange = {
  Id: string;
  RequestType?: RequestedServiceQuotaChangeRequestType;
  CaseId?: string;
  ServiceCode?: string;
  ServiceName?: string;
  QuotaCode?: string;
  QuotaName?: string;
  DesiredValue?: number;
  Status?: RequestedServiceQuotaChangeStatus;
  Created?: Date;
  LastUpdated?: Date;
  Requester?: string;
  QuotaArn?: string;
  GlobalQuota?: boolean;
  Unit?: string;
  QuotaRequestedAtLevel?: RequestedServiceQuotaChangeQuotaRequestedAtLevel;
  QuotaContext?: {
    ContextScope?: RequestedServiceQuotaChangeQuotaContextContextScope;
    ContextScopeType?: string;
    ContextId?: string;
    AdjustableAtLevel?: RequestedServiceQuotaChangeQuotaContextAdjustableAtLevel;
  };
};
