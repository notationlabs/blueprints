// Generated from custom-domain.json by `pok generate`. Do not edit.

import type { BlueprintError } from "@notation/blueprints-core";
import { call, type CallOptions } from "../transport.ts";

/** The values of `jurisdiction`. */
export type CustomDomainJurisdiction = "default" | "eu" | "us" | "fedramp";

/** The values of `minTLS`. */
export type CustomDomainMinTLS = "1.0" | "1.1" | "1.2" | "1.3";

/** The values of `status.ssl`. */
export type CustomDomainStatusSsl =
  "initializing" | "pending" | "active" | "deactivated" | "error" | "unknown";

/** The values of `status.ownership`. */
export type CustomDomainStatusOwnership =
  "pending" | "active" | "deactivated" | "blocked" | "error" | "unknown";

/** The R2 custom domain, with the fields of all of its calls. */
export type CustomDomain = {
  account_id: string;
  jurisdiction: CustomDomainJurisdiction;
  bucket_name: string;
  domain: string;
  zoneId?: string;
  zoneName?: string;
  enabled?: boolean;
  minTLS?: CustomDomainMinTLS;
  ciphers?: Array<string>;
  status?: {
    ssl?: CustomDomainStatusSsl;
    ownership?: CustomDomainStatusOwnership;
  };
};

/** The errors that the blueprint lists for each call. Look one up with `match`. */
export const errors = {
  createCustomDomain: [
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10051",
      status: 400,
      message: "The specified zone id is not valid.",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "10052",
      status: 409,
      message: "Domain already in use.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10057",
      status: 400,
      message:
        "The zone for this domain was not found or has not finished being added to Cloudflare. Finish adding the zone, then try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10074",
      status: 400,
      message: "Domain format is invalid.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10001",
      status: 500,
      message: "We encountered an internal error. Please try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
  ],
  getCustomDomain: [
    {
      kind: "not found",
      code: "10053",
      status: 404,
      message: "Domain not found.",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
  ],
  listCustomDomains: [
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
  ],
  updateCustomDomain: [
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10001",
      status: 500,
      message: "We encountered an internal error. Please try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
  ],
  deleteCustomDomain: [
    {
      kind: "already exists",
      code: "10052",
      status: 409,
      message: "Domain already in use.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
  ],
} as const satisfies Record<string, readonly BlueprintError[]>;

export type CreateCustomDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: CustomDomainJurisdiction;
  domain: string;
  zoneId: string;
  enabled: boolean;
  minTLS?: CustomDomainMinTLS;
  ciphers?: Array<string>;
};

export type CreateCustomDomainOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    domain: string;
    enabled: boolean;
    zoneId: string;
    minTLS?: CustomDomainMinTLS;
    ciphers?: Array<string>;
  };
};

/** `POST /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom` */
export function createCustomDomain(
  input: CreateCustomDomainInput,
  options?: CallOptions,
) {
  return call<CreateCustomDomainOutput>(
    "POST /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: {
        domain: input.domain,
        zoneId: input.zoneId,
        enabled: input.enabled,
        minTLS: input.minTLS,
        ciphers: input.ciphers,
      },
    },
    options,
  );
}

export type GetCustomDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: CustomDomainJurisdiction;
  domain: string;
};

export type GetCustomDomainOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    domain: string;
    enabled: boolean;
    zoneId: string;
    zoneName: string;
    minTLS?: CustomDomainMinTLS;
    ciphers?: Array<string>;
    status: {
      ssl: CustomDomainStatusSsl;
      ownership: CustomDomainStatusOwnership;
    };
  };
};

/** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom/{domain}` */
export function getCustomDomain(
  input: GetCustomDomainInput,
  options?: CallOptions,
) {
  return call<GetCustomDomainOutput>(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom/{domain}",
    {
      path: {
        account_id: input.account_id,
        bucket_name: input.bucket_name,
        domain: input.domain,
      },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    },
    options,
  );
}

export type ListCustomDomainsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: CustomDomainJurisdiction;
};

export type ListCustomDomainsOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    domains: Array<{
      domain: string;
      enabled: boolean;
      zoneId: string;
      zoneName: string;
      minTLS?: CustomDomainMinTLS;
      ciphers?: Array<string>;
      status: {
        ssl: CustomDomainStatusSsl;
        ownership: CustomDomainStatusOwnership;
      };
    }>;
  };
};

/** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom` */
export function listCustomDomains(
  input: ListCustomDomainsInput,
  options?: CallOptions,
) {
  return call<ListCustomDomainsOutput>(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    },
    options,
  );
}

export type UpdateCustomDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: CustomDomainJurisdiction;
  domain: string;
  enabled?: boolean;
  minTLS?: CustomDomainMinTLS;
  ciphers?: Array<string>;
};

export type UpdateCustomDomainOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    domain: string;
    enabled: boolean;
    minTLS?: CustomDomainMinTLS;
    ciphers?: Array<string>;
  };
};

/** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom/{domain}` */
export function updateCustomDomain(
  input: UpdateCustomDomainInput,
  options?: CallOptions,
) {
  return call<UpdateCustomDomainOutput>(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom/{domain}",
    {
      path: {
        account_id: input.account_id,
        bucket_name: input.bucket_name,
        domain: input.domain,
      },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: {
        enabled: input.enabled,
        minTLS: input.minTLS,
        ciphers: input.ciphers,
      },
    },
    options,
  );
}

export type DeleteCustomDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: CustomDomainJurisdiction;
  domain: string;
};

export type DeleteCustomDomainOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: { domain: string };
};

/** `DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom/{domain}` */
export function deleteCustomDomain(
  input: DeleteCustomDomainInput,
  options?: CallOptions,
) {
  return call<DeleteCustomDomainOutput>(
    "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom/{domain}",
    {
      path: {
        account_id: input.account_id,
        bucket_name: input.bucket_name,
        domain: input.domain,
      },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    },
    options,
  );
}
