// Generated from the blueprints of cloudflare/tokens by `pok generate`. Do not edit.

import type { ErrorEntry } from "@notation/blueprints-core";
import { CloudflareClient, method, pagedMethod } from "./client.ts";
import type * as accountToken from "./tokens/account-token.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  createAccountToken: [
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "Reusing existing policies is not supported by token creation",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message:
        'Should specify either "permissions" or "permission_groups" in a policy',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: 'Permission group "{id}" not found',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: '"{key}" is not a valid resource name',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: '"{value}" is not a valid match-all object expression',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message:
        'Partial wildcard scope can only be followed by a match-all object expression (i.e. "*")',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: 'Resource "{key}" not found',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "Account tag in access policy must match tag in request uri",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message:
        "Must specify a zone for account owned tokens, or nest zone under specific account resource",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: 'invalid "request_ip" expression found in condition',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: 'invalid CIDR: "{cidr}"',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "400",
      status: 400,
      message: "- {rules}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "1001",
      status: 400,
      message:
        "sub-token is not allowed to have permissions to manage other tokens",
      callMayHaveApplied: false,
    },
    {
      kind: "unknown",
      code: "500",
      status: 500,
      message: "unhandled server error",
    },
    {
      kind: "permission",
      code: "9109",
      status: 403,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 403,
      message: "Missing X-Auth-Email header",
    },
  ],
  getAccountToken: [
    {
      kind: "not found",
      code: "1003",
      status: 404,
      message: "token not found",
    },
    { kind: "not found", code: "1003", status: 404 },
    {
      kind: "invalid input",
      code: "7003",
      message:
        "Could not route to {path}, perhaps your object identifier is invalid?",
    },
    {
      kind: "permission",
      code: "9109",
      status: 403,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 403,
      message: "Missing X-Auth-Email header",
    },
  ],
  listAccountTokens: [
    {
      kind: "invalid input",
      code: "6008",
      status: 400,
      message: "Invalid request parameters",
    },
    {
      kind: "permission",
      code: "9109",
      status: 403,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 403,
      message: "Missing X-Auth-Email header",
    },
  ],
  updateAccountToken: [
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "Policy {id} does not exist",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message:
        'Should specify either "permissions" or "permission_groups" in a policy',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: 'Permission group "{id}" not found',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: 'invalid "request_ip" expression found in condition',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: 'Please set "expires_on" to a time in the future',
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "1003",
      status: 404,
      message: "Token not found",
    },
    {
      kind: "invalid input",
      code: "400",
      status: 400,
      message: "- {rules}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "1003", status: 404 },
    {
      kind: "permission",
      code: "9109",
      status: 403,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 403,
      message: "Missing X-Auth-Email header",
    },
  ],
  rollAccountToken: [
    {
      kind: "not found",
      code: "1003",
      status: 404,
      message: "token not found",
    },
    { kind: "not found", code: "1003", status: 404 },
    {
      kind: "permission",
      code: "9109",
      status: 403,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 403,
      message: "Missing X-Auth-Email header",
    },
  ],
  deleteAccountToken: [
    {
      kind: "not found",
      code: "1003",
      status: 404,
      message: "token not found",
    },
    { kind: "not found", code: "1003", status: 404 },
    {
      kind: "permission",
      code: "9109",
      status: 403,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 403,
      message: "Missing X-Auth-Email header",
    },
  ],
  listPermissionGroups: [
    {
      kind: "invalid input",
      code: "7003",
      message:
        "Could not route to {path}, perhaps your object identifier is invalid?",
    },
    {
      kind: "permission",
      code: "9109",
      status: 403,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 403,
      message: "Missing X-Auth-Email header",
    },
  ],
  verifyAccountToken: [
    {
      kind: "permission",
      code: "1000",
      status: 401,
      message: "Invalid API Token",
    },
    {
      kind: "invalid input",
      code: "6003",
      status: 400,
      message: "Invalid request headers",
    },
    {
      kind: "permission",
      code: "9109",
      status: 403,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 403,
      message: "Missing X-Auth-Email header",
    },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createAccountToken`. */
export type CreateAccountTokenInput = {
  account_id: string;
  name: string;
  policies: Array<{
    effect: accountToken.AccountTokenPoliciesEffect;
    permission_groups: Array<{ id: string }>;
    resources: Record<string, unknown>;
  }>;
  condition?: { request_ip?: { in?: Array<string>; not_in?: Array<string> } };
  expires_on?: string;
  not_before?: string;
};

/** What the method `createAccountToken` returns. */
export type CreateAccountTokenOutput = {
  id: string;
  name: string | null;
  status: accountToken.AccountTokenStatus;
  issued_on: string;
  modified_on: string;
  last_used_on: string;
  not_before?: string;
  expires_on?: string;
  value: string;
  policies: Array<{
    id: string;
    effect: accountToken.AccountTokenPoliciesEffect;
    resources: Record<string, unknown>;
    permission_groups: Array<{ id: string; name: string }>;
  }>;
  condition?: { request_ip?: { in?: Array<string>; not_in?: Array<string> } };
  token_prefix: string;
  token_suffix: string;
  creator_email_at_creation: string;
};

/** The input of the method `getAccountToken`. */
export type GetAccountTokenInput = { account_id: string; token_id: string };

/** What the method `getAccountToken` returns. */
export type GetAccountTokenOutput = {
  id: string;
  name: string | null;
  status: accountToken.AccountTokenStatus;
  issued_on: string;
  modified_on: string;
  last_used_on: string;
  not_before?: string;
  expires_on?: string;
  policies: Array<{
    id: string;
    effect: accountToken.AccountTokenPoliciesEffect;
    resources: Record<string, unknown>;
    permission_groups: Array<{ id: string; name: string }>;
  }>;
  condition?: { request_ip?: { in?: Array<string>; not_in?: Array<string> } };
  token_prefix: string;
  token_suffix: string;
  creator_email_at_creation: string;
  provisioner_type?: string;
  provisioner_id?: string;
};

/** The input of the method `listAccountTokens`. */
export type ListAccountTokensInput = {
  account_id: string;
  page?: number;
  per_page?: number;
  direction?: "asc" | "desc";
  include_expired?: boolean;
};

/** What the method `listAccountTokens` returns. */
export type ListAccountTokensOutput = {
  result: Array<{
    id: string;
    name: string | null;
    status: accountToken.AccountTokenStatus;
    issued_on: string;
    modified_on: string;
    last_used_on: string;
    not_before?: string;
    expires_on?: string;
    policies: Array<{
      id: string;
      effect: accountToken.AccountTokenPoliciesEffect;
      resources: Record<string, unknown>;
      permission_groups: Array<{ id: string; name: string }>;
    }>;
    condition?: { request_ip?: { in?: Array<string>; not_in?: Array<string> } };
    token_prefix: string;
    token_suffix: string;
    creator_email_at_creation: string;
    provisioner_type?: string;
    provisioner_id?: string;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
  };
};

/** The input of the method `updateAccountToken`. */
export type UpdateAccountTokenInput = {
  account_id: string;
  token_id: string;
  name?: string;
  policies?: Array<{
    id?: string;
    effect: accountToken.AccountTokenPoliciesEffect;
    permission_groups: Array<{ id: string }>;
    resources: Record<string, unknown>;
  }>;
  condition?: { request_ip?: { in?: Array<string>; not_in?: Array<string> } };
  expires_on?: string | null;
  not_before?: string | null;
  status?: accountToken.AccountTokenStatus;
};

/** What the method `updateAccountToken` returns. */
export type UpdateAccountTokenOutput = {
  id: string;
  name: string | null;
  status: accountToken.AccountTokenStatus;
  issued_on: string;
  modified_on: string;
  last_used_on: string;
  not_before?: string;
  expires_on?: string;
  policies: Array<{
    id: string;
    effect: accountToken.AccountTokenPoliciesEffect;
    resources: Record<string, unknown>;
    permission_groups: Array<{ id: string; name: string }>;
  }>;
  condition?: { request_ip?: { in?: Array<string>; not_in?: Array<string> } };
  token_prefix: string;
  token_suffix: string;
  creator_email_at_creation: string;
};

/** The input of the method `rollAccountToken`. */
export type RollAccountTokenInput = { account_id: string; token_id: string };

/** What the method `rollAccountToken` returns. */
export type RollAccountTokenOutput = string;

/** The input of the method `deleteAccountToken`. */
export type DeleteAccountTokenInput = { account_id: string; token_id: string };

/** What the method `deleteAccountToken` returns. */
export type DeleteAccountTokenOutput = { id: string };

/** The input of the method `listPermissionGroups`. */
export type ListPermissionGroupsInput = {
  account_id: string;
  name?: string;
  scope?: string;
};

/** What the method `listPermissionGroups` returns. */
export type ListPermissionGroupsOutput = Array<{
  id: string;
  name: string;
  description: string;
  scopes: Array<string>;
  category:
    | "developer_platform"
    | "ai_and_machine_learning"
    | "dns_and_zones"
    | "app_security"
    | "rules_and_configuration"
    | "cloudflare_one_and_zero_trust"
    | "analytics_and_logs"
    | "network_services"
    | "media"
    | "email_and_messaging"
    | "cache_and_performance"
    | "account_and_billing"
    | "other"
    | null;
  is_selectable: boolean;
}>;

/** The input of the method `verifyAccountToken`. */
export type VerifyAccountTokenInput = { account_id: string };

/** What the method `verifyAccountToken` returns. */
export type VerifyAccountTokenOutput = {
  id: string;
  status: "active" | "disabled" | "expired";
  expires_on: string;
  not_before: string;
};

/**
 * A client of Cloudflare Tokens. Each method makes one call, as `call` from the
 * package's `transport` module does, and returns the `result` of
 * Cloudflare's answer, or `{ result, result_info }` when the answer has
 * the cursor of a list's pages. A failed call throws its own
 * `CloudflareError`, of the class of the kind of the call's blueprint
 * error that it matched, such as `CloudflareNotFoundError`, or a
 * `CloudflareNetworkError` when no answer arrived. The error has the
 * blueprint error, which `matchError` reads, and the details of the call,
 * which `errorMetadata` reads. A call that its signal stops throws a
 * `CloudflareCancelledError`, and one whose token function throws throws
 * that function's error as it is.
 */
export class Tokens extends CloudflareClient {
  /** `POST /accounts/{account_id}/tokens` */
  readonly createAccountToken = method<
    CreateAccountTokenInput,
    CreateAccountTokenOutput,
    Errors<"createAccountToken">
  >(
    this,
    "POST /accounts/{account_id}/tokens",
    errors.createAccountToken,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        name: input.name,
        policies: input.policies,
        condition: input.condition,
        expires_on: input.expires_on,
        not_before: input.not_before,
      },
    }),
  );

  /** `GET /accounts/{account_id}/tokens/{token_id}` */
  readonly getAccountToken = method<
    GetAccountTokenInput,
    GetAccountTokenOutput,
    Errors<"getAccountToken">
  >(
    this,
    "GET /accounts/{account_id}/tokens/{token_id}",
    errors.getAccountToken,
    (input) => ({
      path: { account_id: input.account_id, token_id: input.token_id },
    }),
  );

  /** `GET /accounts/{account_id}/tokens` */
  readonly listAccountTokens = pagedMethod<
    ListAccountTokensInput,
    ListAccountTokensOutput,
    Errors<"listAccountTokens">
  >(
    this,
    "GET /accounts/{account_id}/tokens",
    errors.listAccountTokens,
    (input) => ({
      path: { account_id: input.account_id },
      query: {
        page: input.page,
        per_page: input.per_page,
        direction: input.direction,
        include_expired: input.include_expired,
      },
    }),
  );

  /** `PUT /accounts/{account_id}/tokens/{token_id}` */
  readonly updateAccountToken = method<
    UpdateAccountTokenInput,
    UpdateAccountTokenOutput,
    Errors<"updateAccountToken">
  >(
    this,
    "PUT /accounts/{account_id}/tokens/{token_id}",
    errors.updateAccountToken,
    (input) => ({
      path: { account_id: input.account_id, token_id: input.token_id },
      body: {
        name: input.name,
        policies: input.policies,
        condition: input.condition,
        expires_on: input.expires_on,
        not_before: input.not_before,
        status: input.status,
      },
    }),
  );

  /** `PUT /accounts/{account_id}/tokens/{token_id}/value` */
  readonly rollAccountToken = method<
    RollAccountTokenInput,
    RollAccountTokenOutput,
    Errors<"rollAccountToken">
  >(
    this,
    "PUT /accounts/{account_id}/tokens/{token_id}/value",
    errors.rollAccountToken,
    (input) => ({
      path: { account_id: input.account_id, token_id: input.token_id },
    }),
  );

  /** `DELETE /accounts/{account_id}/tokens/{token_id}` */
  readonly deleteAccountToken = method<
    DeleteAccountTokenInput,
    DeleteAccountTokenOutput,
    Errors<"deleteAccountToken">
  >(
    this,
    "DELETE /accounts/{account_id}/tokens/{token_id}",
    errors.deleteAccountToken,
    (input) => ({
      path: { account_id: input.account_id, token_id: input.token_id },
    }),
  );

  /** `GET /accounts/{account_id}/tokens/permission_groups` */
  readonly listPermissionGroups = method<
    ListPermissionGroupsInput,
    ListPermissionGroupsOutput,
    Errors<"listPermissionGroups">
  >(
    this,
    "GET /accounts/{account_id}/tokens/permission_groups",
    errors.listPermissionGroups,
    (input) => ({
      path: { account_id: input.account_id },
      query: { name: input.name, scope: input.scope },
    }),
  );

  /** `GET /accounts/{account_id}/tokens/verify` */
  readonly verifyAccountToken = method<
    VerifyAccountTokenInput,
    VerifyAccountTokenOutput,
    Errors<"verifyAccountToken">
  >(
    this,
    "GET /accounts/{account_id}/tokens/verify",
    errors.verifyAccountToken,
    (input) => ({ path: { account_id: input.account_id } }),
  );
}
