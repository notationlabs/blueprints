// Generated from the blueprints of aws/service-quotas by `pok generate`. Do not edit.

import {
  ServiceQuotasClient,
  RequestServiceQuotaIncreaseCommand,
  GetRequestedServiceQuotaChangeCommand,
  ListRequestedServiceQuotaChangeHistoryCommand,
  ListRequestedServiceQuotaChangeHistoryByQuotaCommand,
  CreateSupportCaseCommand,
} from "@aws-sdk/client-service-quotas";
import type { ErrorEntry } from "@notation/blueprints-core";
import {
  AwsClient,
  type AwsClientOptions,
  sdkOptions,
  serviceMethod,
} from "./client.ts";
import type * as requestedServiceQuotaChange from "./requested-service-quota-change.ts";

export * from "@notation/blueprints-core";
export {
  AwsError,
  AwsNotFoundError,
  AwsAlreadyExistsError,
  AwsPreconditionError,
  AwsUnavailableError,
  AwsQuotaExceededError,
  AwsInvalidInputError,
  AwsPermissionError,
  AwsNetworkError,
  AwsCancelledError,
  type AwsClientOptions,
  type CallOptions,
  type Credentials,
} from "./client.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  requestServiceQuotaIncrease: [
    { kind: "permission", code: "DependencyAccessDeniedException" },
    { kind: "refused", code: "InvalidResourceStateException" },
    { kind: "quota", code: "QuotaExceededException" },
    { kind: "already exists", code: "ResourceAlreadyExistsException" },
    { kind: "permission", code: "AccessDeniedException" },
    { kind: "invalid input", code: "IllegalArgumentException", status: 400 },
    { kind: "not found", code: "NoSuchResourceException", status: 400 },
    { kind: "retry", code: "ServiceException" },
    { kind: "retry", code: "TooManyRequestsException" },
    { kind: "invalid input", code: "ValidationException", status: 400 },
  ],
  getRequestedServiceQuotaChange: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value at 'requestId' failed to satisfy constraint: Member must satisfy regular expression pattern: [0-9a-zA-Z][a-zA-Z0-9-]{1,128}",
    },
    {
      kind: "not found",
      code: "NoSuchResourceException",
      status: 400,
      message:
        "The request failed because the specified requestId to increase the service quota does not exist.",
    },
    { kind: "permission", code: "AccessDeniedException" },
    { kind: "invalid input", code: "IllegalArgumentException", status: 400 },
    { kind: "not found", code: "NoSuchResourceException", status: 400 },
    { kind: "retry", code: "ServiceException" },
    { kind: "retry", code: "TooManyRequestsException" },
    { kind: "invalid input", code: "ValidationException", status: 400 },
  ],
  listRequestedServiceQuotaChangeHistory: [
    {
      kind: "not found",
      code: "NoSuchResourceException",
      status: 400,
      message:
        "This service is not available in the current Region. Choose a different Region or a different service. ",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value at 'status' failed to satisfy constraint: Member must satisfy enum value set: [{values}]",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value at 'quotaRequestedAtLevel' failed to satisfy constraint: Member must satisfy enum value set: [ALL, ACCOUNT, RESOURCE]",
    },
    {
      kind: "invalid input",
      code: "InvalidPaginationTokenException",
      status: 400,
    },
    { kind: "permission", code: "AccessDeniedException" },
    { kind: "invalid input", code: "IllegalArgumentException", status: 400 },
    { kind: "not found", code: "NoSuchResourceException", status: 400 },
    { kind: "retry", code: "ServiceException" },
    { kind: "retry", code: "TooManyRequestsException" },
    { kind: "invalid input", code: "ValidationException", status: 400 },
  ],
  listRequestedServiceQuotaChangeHistoryByQuota: [
    {
      kind: "not found",
      code: "NoSuchResourceException",
      status: 400,
      message:
        "This service is not available in the current Region. Choose a different Region or a different service. ",
    },
    {
      kind: "invalid input",
      code: "IllegalArgumentException",
      status: 400,
      message:
        "QuotaCode failed to satisfy constraint: Member must satisfy regular expression pattern: [a-zA-Z][a-zA-Z0-9-]{1,128}",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value at 'status' failed to satisfy constraint: Member must satisfy enum value set: [{values}]",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value at 'quotaRequestedAtLevel' failed to satisfy constraint: Member must satisfy enum value set: [ALL, ACCOUNT, RESOURCE]",
    },
    {
      kind: "invalid input",
      code: "InvalidPaginationTokenException",
      status: 400,
    },
    { kind: "permission", code: "AccessDeniedException" },
    { kind: "invalid input", code: "IllegalArgumentException", status: 400 },
    { kind: "not found", code: "NoSuchResourceException", status: 400 },
    { kind: "retry", code: "ServiceException" },
    { kind: "retry", code: "TooManyRequestsException" },
    { kind: "invalid input", code: "ValidationException", status: 400 },
  ],
  createSupportCase: [
    { kind: "permission", code: "DependencyAccessDeniedException" },
    { kind: "refused", code: "InvalidResourceStateException" },
    { kind: "already exists", code: "ResourceAlreadyExistsException" },
    { kind: "permission", code: "AccessDeniedException" },
    { kind: "invalid input", code: "IllegalArgumentException", status: 400 },
    { kind: "not found", code: "NoSuchResourceException", status: 400 },
    { kind: "retry", code: "ServiceException" },
    { kind: "retry", code: "TooManyRequestsException" },
    { kind: "invalid input", code: "ValidationException", status: 400 },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `requestServiceQuotaIncrease`. */
export type RequestServiceQuotaIncreaseInput = {
  ServiceCode: string;
  QuotaCode: string;
  DesiredValue: number;
  ContextId?: string;
  SupportCaseAllowed?: boolean;
};

/** What the method `requestServiceQuotaIncrease` returns. */
export type RequestServiceQuotaIncreaseOutput = {
  RequestedQuota: {
    Id: string;
    RequestType?: requestedServiceQuotaChange.RequestedServiceQuotaChangeRequestType;
    CaseId?: string;
    ServiceCode: string;
    ServiceName: string;
    QuotaCode: string;
    QuotaName: string;
    DesiredValue: number;
    Status: requestedServiceQuotaChange.RequestedServiceQuotaChangeStatus;
    Created: Date;
    LastUpdated?: Date;
    Requester: string;
    QuotaArn: string;
    GlobalQuota: boolean;
    Unit: string;
    QuotaRequestedAtLevel: requestedServiceQuotaChange.RequestedServiceQuotaChangeQuotaRequestedAtLevel;
    QuotaContext?: {
      ContextScope: requestedServiceQuotaChange.RequestedServiceQuotaChangeQuotaContextContextScope;
      ContextScopeType: string;
      ContextId?: string;
      AdjustableAtLevel: requestedServiceQuotaChange.RequestedServiceQuotaChangeQuotaContextAdjustableAtLevel;
    };
  };
};

/** The input of the method `getRequestedServiceQuotaChange`. */
export type GetRequestedServiceQuotaChangeInput = { RequestId: string };

/** What the method `getRequestedServiceQuotaChange` returns. */
export type GetRequestedServiceQuotaChangeOutput = {
  RequestedQuota: {
    Id: string;
    RequestType?: requestedServiceQuotaChange.RequestedServiceQuotaChangeRequestType;
    CaseId?: string;
    ServiceCode: string;
    ServiceName: string;
    QuotaCode: string;
    QuotaName: string;
    DesiredValue: number;
    Status: requestedServiceQuotaChange.RequestedServiceQuotaChangeStatus;
    Created: Date;
    LastUpdated?: Date;
    Requester: string;
    QuotaArn: string;
    GlobalQuota: boolean;
    Unit: string;
    QuotaRequestedAtLevel: requestedServiceQuotaChange.RequestedServiceQuotaChangeQuotaRequestedAtLevel;
    QuotaContext?: {
      ContextScope: requestedServiceQuotaChange.RequestedServiceQuotaChangeQuotaContextContextScope;
      ContextScopeType: string;
      ContextId?: string;
      AdjustableAtLevel: requestedServiceQuotaChange.RequestedServiceQuotaChangeQuotaContextAdjustableAtLevel;
    };
  };
};

/** The input of the method `listRequestedServiceQuotaChangeHistory`. */
export type ListRequestedServiceQuotaChangeHistoryInput = {
  ServiceCode?: string;
  Status?: requestedServiceQuotaChange.RequestedServiceQuotaChangeStatus;
  NextToken?: string;
  MaxResults?: number;
  QuotaRequestedAtLevel?: requestedServiceQuotaChange.RequestedServiceQuotaChangeQuotaRequestedAtLevel;
};

/** What the method `listRequestedServiceQuotaChangeHistory` returns. */
export type ListRequestedServiceQuotaChangeHistoryOutput = {
  NextToken?: string;
  RequestedQuotas: Array<{
    Id: string;
    RequestType?: requestedServiceQuotaChange.RequestedServiceQuotaChangeRequestType;
    CaseId?: string;
    ServiceCode: string;
    ServiceName: string;
    QuotaCode: string;
    QuotaName: string;
    DesiredValue: number;
    Status: requestedServiceQuotaChange.RequestedServiceQuotaChangeStatus;
    Created: Date;
    LastUpdated?: Date;
    Requester: string;
    QuotaArn: string;
    GlobalQuota: boolean;
    Unit: string;
    QuotaRequestedAtLevel: requestedServiceQuotaChange.RequestedServiceQuotaChangeQuotaRequestedAtLevel;
    QuotaContext?: {
      ContextScope: requestedServiceQuotaChange.RequestedServiceQuotaChangeQuotaContextContextScope;
      ContextScopeType: string;
      ContextId?: string;
      AdjustableAtLevel: requestedServiceQuotaChange.RequestedServiceQuotaChangeQuotaContextAdjustableAtLevel;
    };
  }>;
};

/** The input of the method `listRequestedServiceQuotaChangeHistoryByQuota`. */
export type ListRequestedServiceQuotaChangeHistoryByQuotaInput = {
  ServiceCode: string;
  QuotaCode: string;
  Status?: requestedServiceQuotaChange.RequestedServiceQuotaChangeStatus;
  NextToken?: string;
  MaxResults?: number;
  QuotaRequestedAtLevel?: requestedServiceQuotaChange.RequestedServiceQuotaChangeQuotaRequestedAtLevel;
};

/** What the method `listRequestedServiceQuotaChangeHistoryByQuota` returns. */
export type ListRequestedServiceQuotaChangeHistoryByQuotaOutput = {
  NextToken?: string;
  RequestedQuotas: Array<{
    Id: string;
    RequestType?: requestedServiceQuotaChange.RequestedServiceQuotaChangeRequestType;
    CaseId?: string;
    ServiceCode: string;
    ServiceName: string;
    QuotaCode: string;
    QuotaName: string;
    DesiredValue: number;
    Status: requestedServiceQuotaChange.RequestedServiceQuotaChangeStatus;
    Created: Date;
    LastUpdated?: Date;
    Requester: string;
    QuotaArn: string;
    GlobalQuota: boolean;
    Unit: string;
    QuotaRequestedAtLevel: requestedServiceQuotaChange.RequestedServiceQuotaChangeQuotaRequestedAtLevel;
    QuotaContext?: {
      ContextScope: requestedServiceQuotaChange.RequestedServiceQuotaChangeQuotaContextContextScope;
      ContextScopeType: string;
      ContextId?: string;
      AdjustableAtLevel: requestedServiceQuotaChange.RequestedServiceQuotaChangeQuotaContextAdjustableAtLevel;
    };
  }>;
};

/** The input of the method `createSupportCase`. */
export type CreateSupportCaseInput = { RequestId: string };

/** What the method `createSupportCase` returns. */
export type CreateSupportCaseOutput = {};

const method = serviceMethod("service-quotas");

/**
 * A client of AWS Service Quotas, such as `new ServiceQuotas({ region })`. It sends each
 * call with the AWS SDK v3's `ServiceQuotasClient`. A method returns the SDK's
 * response as it is, so it also has the SDK's `$metadata`, which its type
 * leaves out. A failed call throws its own `AwsError`, of the class of
 * the kind of the call's blueprint error that it matched, such as
 * `AwsNotFoundError`, or an `AwsNetworkError` when no answer arrived.
 * The error has the SDK's error as its `cause`, the blueprint error,
 * which `matchError` reads, and the details of the call, which
 * `errorMetadata` reads. A call that its signal stops throws an
 * `AwsCancelledError`. A call without credentials throws the error of
 * the client's credentials function, or the SDK's own when it finds none,
 * as it is.
 */
export class ServiceQuotas extends AwsClient {
  constructor(options: AwsClientOptions = {}) {
    super(new ServiceQuotasClient(sdkOptions(options)), options);
  }

  /** `RequestServiceQuotaIncrease` */
  readonly requestServiceQuotaIncrease = method<
    RequestServiceQuotaIncreaseInput,
    RequestServiceQuotaIncreaseOutput,
    Errors<"requestServiceQuotaIncrease">
  >(
    this,
    "RequestServiceQuotaIncrease",
    errors.requestServiceQuotaIncrease,
    (input) => new RequestServiceQuotaIncreaseCommand(input),
  );

  /** `GetRequestedServiceQuotaChange` */
  readonly getRequestedServiceQuotaChange = method<
    GetRequestedServiceQuotaChangeInput,
    GetRequestedServiceQuotaChangeOutput,
    Errors<"getRequestedServiceQuotaChange">
  >(
    this,
    "GetRequestedServiceQuotaChange",
    errors.getRequestedServiceQuotaChange,
    (input) => new GetRequestedServiceQuotaChangeCommand(input),
  );

  /** `ListRequestedServiceQuotaChangeHistory` */
  readonly listRequestedServiceQuotaChangeHistory = method<
    ListRequestedServiceQuotaChangeHistoryInput,
    ListRequestedServiceQuotaChangeHistoryOutput,
    Errors<"listRequestedServiceQuotaChangeHistory">
  >(
    this,
    "ListRequestedServiceQuotaChangeHistory",
    errors.listRequestedServiceQuotaChangeHistory,
    (input) =>
      new ListRequestedServiceQuotaChangeHistoryCommand(
        input as ListRequestedServiceQuotaChangeHistoryInput & {
          Status?: Exclude<
            ListRequestedServiceQuotaChangeHistoryInput["Status"],
            "PARTIALLY_APPROVED"
          >;
        },
      ),
  );

  /** `ListRequestedServiceQuotaChangeHistoryByQuota` */
  readonly listRequestedServiceQuotaChangeHistoryByQuota = method<
    ListRequestedServiceQuotaChangeHistoryByQuotaInput,
    ListRequestedServiceQuotaChangeHistoryByQuotaOutput,
    Errors<"listRequestedServiceQuotaChangeHistoryByQuota">
  >(
    this,
    "ListRequestedServiceQuotaChangeHistoryByQuota",
    errors.listRequestedServiceQuotaChangeHistoryByQuota,
    (input) =>
      new ListRequestedServiceQuotaChangeHistoryByQuotaCommand(
        input as ListRequestedServiceQuotaChangeHistoryByQuotaInput & {
          Status?: Exclude<
            ListRequestedServiceQuotaChangeHistoryByQuotaInput["Status"],
            "PARTIALLY_APPROVED"
          >;
        },
      ),
  );

  /** `CreateSupportCase` */
  readonly createSupportCase = method<
    CreateSupportCaseInput,
    CreateSupportCaseOutput,
    Errors<"createSupportCase">
  >(
    this,
    "CreateSupportCase",
    errors.createSupportCase,
    (input) => new CreateSupportCaseCommand(input),
  );
}
