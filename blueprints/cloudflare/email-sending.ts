// Generated from the blueprints of cloudflare/email-sending by `pok generate`. Do not edit.

import type { ErrorEntry } from "@notation/blueprints-core";
import {
  CloudflareClient,
  answerMethod,
  method,
  pagedMethod,
} from "./client.ts";
import type * as message from "./email-sending/message.ts";
import type * as suppression from "./email-sending/suppression.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  sendEmail: [
    {
      kind: "invalid input",
      code: "10001",
      status: 400,
      message: "email.sending.error.invalid_request_schema",
    },
    {
      kind: "refused",
      code: "10202",
      status: 400,
      message: "email.sending.error.email.invalid",
    },
    {
      kind: "refused",
      code: "10205",
      status: 400,
      message: "email.sending.error.email.recipient_suppressed",
    },
  ],
  sendRawEmail: [
    {
      kind: "refused",
      code: "10205",
      status: 400,
      message: "email.sending.error.email.recipient_suppressed",
    },
  ],
  getEmailMessage: [
    {
      kind: "not found",
      code: "10402",
      status: 404,
      message: "email.message.error.message_not_found",
    },
  ],
  getSendingLimits: [],
  getSendingReputation: [],
  createSendingDomain: [
    {
      kind: "invalid input",
      code: "2007",
      status: 422,
      message: "Invalid Input: {reason}",
    },
    {
      kind: "already exists",
      code: "2040",
      status: 409,
      message: "Subdomain already exists",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "2067",
      status: 403,
      message: "Wildcard Email Sending is not enabled for this account",
    },
  ],
  getSendingDomain: [
    {
      kind: "not found",
      code: "2033",
      status: 404,
      message: "Subdomain not found",
    },
  ],
  listSendingDomains: [
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  updateSendingDomain: [
    {
      kind: "not found",
      code: "2033",
      status: 404,
      message: "Subdomain not found",
    },
    {
      kind: "invalid input",
      code: "2007",
      status: 422,
      message: "Invalid Input: {reason}",
    },
    {
      kind: "invalid input",
      code: "2003",
      status: 422,
      message: "Bad JSON input",
    },
  ],
  deleteSendingDomain: [
    {
      kind: "not found",
      code: "2033",
      status: 404,
      message: "Subdomain not found",
    },
  ],
  previewSendingDomain: [],
  listSendingDomainRecords: [
    {
      kind: "not found",
      code: "2033",
      status: 404,
      message: "Subdomain not found",
    },
  ],
  getSendingDomainDnsStatus: [
    {
      kind: "not found",
      code: "2033",
      status: 404,
      message: "Subdomain not found",
    },
  ],
  fixSendingDomainRecords: [
    {
      kind: "not found",
      code: "2033",
      status: 404,
      message: "Subdomain not found",
    },
  ],
  getSendingDomainComplaints: [
    {
      kind: "not found",
      code: "2033",
      status: 404,
      message: "Subdomain not found",
    },
    {
      kind: "invalid input",
      code: "2011",
      status: 422,
      message: "Bad query parameter{reason}",
    },
  ],
  createSuppression: [
    {
      kind: "invalid input",
      code: "invalid_type",
      status: 400,
      message: "{reason}",
    },
    {
      kind: "invalid input",
      code: "invalid_string",
      status: 400,
      message: "Invalid email",
    },
    {
      kind: "invalid input",
      code: "custom",
      status: 400,
      message: "expires_at must be in the future",
    },
    {
      kind: "invalid input",
      code: "too_big",
      status: 400,
      message: "{reason}",
    },
    {
      kind: "invalid input",
      code: "invalid_union_discriminator",
      status: 400,
      message:
        "Invalid discriminator value. Expected 'account' | 'sending_domain'",
    },
  ],
  getSuppression: [
    { kind: "not found", status: 404, message: "Suppression not found" },
  ],
  listSuppressions: [
    {
      kind: "invalid input",
      code: "too_big",
      status: 400,
      message: "{reason}",
    },
    {
      kind: "invalid input",
      code: "scope_value_requires_type",
      status: 400,
      message: "scope_value requires scope_type=sending_domain",
    },
    { kind: "invalid input", status: 400, message: "Invalid cursor" },
  ],
  updateSuppression: [
    { kind: "not found", status: 404, message: "Suppression not found" },
    {
      kind: "refused",
      code: "scope_immutable",
      status: 400,
      message: "scope cannot be changed; delete and recreate the suppression",
    },
    {
      kind: "invalid input",
      status: 400,
      message: "Supply at least one of expires_at or note",
    },
  ],
  deleteSuppression: [
    { kind: "not found", status: 404, message: "Suppression not found" },
  ],
  importSuppressions: [
    {
      kind: "invalid input",
      code: "invalid_type",
      status: 400,
      message: "{reason}",
    },
    {
      kind: "invalid input",
      code: "custom",
      status: 400,
      message: "expires_at must be in the future",
    },
    {
      kind: "invalid input",
      code: "too_big",
      status: 400,
      message: "{reason}",
    },
    {
      kind: "invalid input",
      code: "invalid_union_discriminator",
      status: 400,
      message:
        "Invalid discriminator value. Expected 'account' | 'sending_domain'",
    },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `sendEmail`. */
export type SendEmailInput = {
  account_id: string;
  from?: { address?: string; name?: string };
  to?: Array<{ address?: string; name?: string }>;
  cc?: Array<{ address?: string; name?: string }>;
  bcc?: Array<{ address?: string; name?: string }>;
  reply_to?: { address?: string; name?: string };
  subject: string;
  text?: string;
  html?: string;
  headers?: Record<string, string>;
  attachments?: Array<{
    content?: string;
    filename?: string;
    type?: string;
    disposition?: message.MessageAttachmentsDisposition;
    content_id?: string;
  }>;
};

/** What the method `sendEmail` returns. */
export type SendEmailOutput = {
  message_id: string;
  delivered: Array<string>;
  queued: Array<string>;
  permanent_bounces: Array<string>;
  suppressed_recipients: Array<string>;
};

/** The input of the method `sendRawEmail`. */
export type SendRawEmailInput = {
  account_id: string;
  from: string;
  recipients: Array<string>;
  mime_message: string;
};

/** What the method `sendRawEmail` returns. */
export type SendRawEmailOutput = {
  message_id: string;
  delivered: Array<string>;
  queued: Array<string>;
  permanent_bounces: Array<string>;
  suppressed_recipients: Array<string>;
};

/** The input of the method `getEmailMessage`. */
export type GetEmailMessageInput = { account_id: string; message_id: string };

/** What the method `getEmailMessage` returns. */
export type GetEmailMessageOutput = { body: Uint8Array };

/** The input of the method `getSendingLimits`. */
export type GetSendingLimitsInput = { account_id: string };

/** What the method `getSendingLimits` returns. */
export type GetSendingLimitsOutput = {
  quota: { value: number; unit: "day" | "hour" } | null;
  usage: { sent: number; over_quota: boolean; resets_at: string | null } | null;
  recipient_mode: "arbitrary" | "verified_only";
};

/** The input of the method `getSendingReputation`. */
export type GetSendingReputationInput = { account_id: string };

/** What the method `getSendingReputation` returns. */
export type GetSendingReputationOutput = {
  status: "healthy" | "warning" | "at_risk" | "suspended";
  status_since: string | null;
  evaluated_at: string | null;
  grace_started_at: string | null;
  active_policy: {
    complaint: {
      warning_at: number;
      at_risk_at: number;
      minimum_denominator: number;
    };
    customer_bounce: {
      warning_at: number;
      at_risk_at: number;
      minimum_denominator: number;
    };
    spam_rejection: {
      warning_at: number;
      at_risk_at: number;
      minimum_denominator: number;
    };
    suspension_after_hours: number;
  };
};

/** The input of the method `createSendingDomain`. */
export type CreateSendingDomainInput = { zone_id: string; name: string };

/** What the method `createSendingDomain` returns. */
export type CreateSendingDomainOutput = {
  tag: string;
  name: string;
  enabled: boolean;
  preview_enabled: boolean;
  drop_suppressed_recipients: boolean;
  return_path_domain: string;
  dkim_selector: string;
  created: string;
  modified: string;
  id: string;
};

/** The input of the method `getSendingDomain`. */
export type GetSendingDomainInput = { zone_id: string; subdomain_id: string };

/** What the method `getSendingDomain` returns. */
export type GetSendingDomainOutput = {
  tag: string;
  name: string;
  enabled: boolean;
  preview_enabled: boolean;
  drop_suppressed_recipients: boolean;
  return_path_domain: string;
  dkim_selector: string;
  created: string;
  modified: string;
  id: string;
};

/** The input of the method `listSendingDomains`. */
export type ListSendingDomainsInput = { zone_id: string };

/** What the method `listSendingDomains` returns. */
export type ListSendingDomainsOutput = Array<{
  tag: string;
  name: string;
  enabled: boolean;
  preview_enabled: boolean;
  drop_suppressed_recipients: boolean;
  return_path_domain: string;
  dkim_selector: string;
  created: string;
  modified: string;
  id: string;
}>;

/** The input of the method `updateSendingDomain`. */
export type UpdateSendingDomainInput =
  | {
      zone_id: string;
      subdomain_id: string;
      preview_enabled: boolean;
      drop_suppressed_recipients?: boolean;
    }
  | {
      zone_id: string;
      subdomain_id: string;
      preview_enabled?: boolean;
      drop_suppressed_recipients: boolean;
    };

/** What the method `updateSendingDomain` returns. */
export type UpdateSendingDomainOutput = {
  tag: string;
  name: string;
  enabled: boolean;
  preview_enabled: boolean;
  drop_suppressed_recipients: boolean;
  return_path_domain: string;
  dkim_selector: string;
  created: string;
  modified: string;
  id: string;
};

/** The input of the method `deleteSendingDomain`. */
export type DeleteSendingDomainInput = {
  zone_id: string;
  subdomain_id: string;
};

/** What the method `deleteSendingDomain` returns. */
export type DeleteSendingDomainOutput = Record<string, unknown> | null;

/** The input of the method `previewSendingDomain`. */
export type PreviewSendingDomainInput = { zone_id: string; name?: string };

/** What the method `previewSendingDomain` returns. */
export type PreviewSendingDomainOutput = {
  records: Array<{
    type: string;
    name: string;
    content: string;
    ttl: number;
    priority?: number;
  }>;
  errors: Array<{ code: string; missing?: Record<string, unknown> }>;
};

/** The input of the method `listSendingDomainRecords`. */
export type ListSendingDomainRecordsInput = {
  zone_id: string;
  subdomain_id: string;
};

/** What the method `listSendingDomainRecords` returns. */
export type ListSendingDomainRecordsOutput = Array<{
  type: string;
  name: string;
  content: string;
  ttl: number;
  priority?: number;
}>;

/** The input of the method `getSendingDomainDnsStatus`. */
export type GetSendingDomainDnsStatusInput = {
  zone_id: string;
  subdomain_id: string;
};

/** What the method `getSendingDomainDnsStatus` returns. */
export type GetSendingDomainDnsStatusOutput = {
  status: "ready" | "unconfigured" | "unlocked" | "misconfigured";
  records: Array<{
    type: string;
    name: string;
    content: string;
    ttl: number;
    priority?: number;
  }>;
  errors: Array<{ code: string; missing?: Record<string, unknown> }>;
};

/** The input of the method `fixSendingDomainRecords`. */
export type FixSendingDomainRecordsInput = {
  zone_id: string;
  subdomain_id: string;
};

/** What the method `fixSendingDomainRecords` returns. */
export type FixSendingDomainRecordsOutput = {
  status: "ready" | "unconfigured" | "unlocked" | "misconfigured";
  records: Array<{
    type: string;
    name: string;
    content: string;
    ttl: number;
    priority?: number;
  }>;
};

/** The input of the method `getSendingDomainComplaints`. */
export type GetSendingDomainComplaintsInput = {
  zone_id: string;
  subdomain_id: string;
  start_at: string;
  end_at: string;
};

/** What the method `getSendingDomainComplaints` returns. */
export type GetSendingDomainComplaintsOutput = { complaints: number };

/** The input of the method `createSuppression`. */
export type CreateSuppressionInput = {
  account_id: string;
  email: string;
  scope?:
    | { type: "account"; value?: string }
    | { type: "sending_domain"; value: string };
  note?: string;
  expires_at?: string;
};

/** What the method `createSuppression` returns. */
export type CreateSuppressionOutput = {
  id: string;
  scope: { type: suppression.SuppressionScopeType; value?: string };
};

/** The input of the method `getSuppression`. */
export type GetSuppressionInput = {
  account_id: string;
  suppression_id: string;
};

/** What the method `getSuppression` returns. */
export type GetSuppressionOutput = {
  id: string;
  email?: string;
  expires_at: string | null;
  reason: suppression.SuppressionReason;
  read_only: boolean;
  created_at: string;
  scope: { type: suppression.SuppressionScopeType; value?: string };
  note: string | null;
};

/** The input of the method `listSuppressions`. */
export type ListSuppressionsInput = {
  account_id: string;
  email?: string;
  search?: string;
  reason?: "manual" | "complaint" | "hard_bounce" | "soft_bounce" | "policy";
  scope_type?: "account" | "sending_domain";
  scope_value?: string;
  per_page?: number;
  cursor?: string;
};

/** What the method `listSuppressions` returns. */
export type ListSuppressionsOutput = {
  result: Array<{
    id: string;
    email?: string;
    expires_at: string | null;
    reason: suppression.SuppressionReason;
    read_only: boolean;
    created_at: string;
    scope: { type: suppression.SuppressionScopeType; value?: string };
  }>;
  result_info: { count: number; per_page: number; next_cursor: string | null };
};

/** The input of the method `updateSuppression`. */
export type UpdateSuppressionInput =
  | {
      account_id: string;
      suppression_id: string;
      note: string;
      expires_at?: string | null;
    }
  | {
      account_id: string;
      suppression_id: string;
      note?: string;
      expires_at: string | null;
    };

/** What the method `updateSuppression` returns. */
export type UpdateSuppressionOutput = {
  id: string;
  email?: string;
  expires_at: string | null;
  reason: suppression.SuppressionReason;
  read_only: boolean;
  created_at: string;
  scope: { type: suppression.SuppressionScopeType; value?: string };
  note: string | null;
};

/** The input of the method `deleteSuppression`. */
export type DeleteSuppressionInput = {
  account_id: string;
  suppression_id: string;
};

/** What the method `deleteSuppression` returns. */
export type DeleteSuppressionOutput = {
  id: string;
  scope: { type: suppression.SuppressionScopeType; value?: string };
};

/** The input of the method `importSuppressions`. */
export type ImportSuppressionsInput = {
  account_id: string;
  items: Array<{
    email?: string;
    scope?:
      | { type: "account"; value?: string }
      | { type: "sending_domain"; value: string };
    note?: string;
    expires_at?: string;
  }>;
};

/** What the method `importSuppressions` returns. */
export type ImportSuppressionsOutput = {
  total: number;
  processed: number;
  deduplicated: number;
  invalid: number;
  skipped: number;
  errors: number;
  items: Array<{
    index: number;
    status: "processed" | "invalid" | "error" | "skipped";
    email?: string;
    id: string;
    error?: string;
    scope: { type: suppression.SuppressionScopeType; value?: string };
  }>;
};

/**
 * A client of Cloudflare Email Sending. Each method makes one call, as `call` from the
 * package's `transport` module does, and returns the `result` of
 * Cloudflare's answer, or `{ result, result_info }` when the answer has
 * the cursor of a list's pages, or `{ body, ...headers }` when the
 * answer is bytes, such as a stored value. A failed call throws its own
 * `CloudflareError`, of the class of the kind of the call's blueprint
 * error that it matched, such as `CloudflareNotFoundError`, or a
 * `CloudflareNetworkError` when no answer arrived. The error has the
 * blueprint error, which `matchError` reads, and the details of the call,
 * which `errorMetadata` reads. A call that its signal stops throws a
 * `CloudflareCancelledError`, and one whose token function throws throws
 * that function's error as it is.
 */
export class EmailSending extends CloudflareClient {
  /** `POST /accounts/{account_id}/email/sending/send` */
  readonly sendEmail = method<
    SendEmailInput,
    SendEmailOutput,
    Errors<"sendEmail">
  >(
    this,
    "POST /accounts/{account_id}/email/sending/send",
    errors.sendEmail,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        from: input.from,
        to: input.to,
        cc: input.cc,
        bcc: input.bcc,
        reply_to: input.reply_to,
        subject: input.subject,
        text: input.text,
        html: input.html,
        headers: input.headers,
        attachments: input.attachments,
      },
    }),
  );

  /** `POST /accounts/{account_id}/email/sending/send_raw` */
  readonly sendRawEmail = method<
    SendRawEmailInput,
    SendRawEmailOutput,
    Errors<"sendRawEmail">
  >(
    this,
    "POST /accounts/{account_id}/email/sending/send_raw",
    errors.sendRawEmail,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        from: input.from,
        recipients: input.recipients,
        mime_message: input.mime_message,
      },
    }),
  );

  /** `GET /accounts/{account_id}/email/sending/messages/{message_id}` */
  readonly getEmailMessage = answerMethod<
    GetEmailMessageInput,
    GetEmailMessageOutput,
    Errors<"getEmailMessage">
  >(
    this,
    "GET /accounts/{account_id}/email/sending/messages/{message_id}",
    errors.getEmailMessage,
    (input) => ({
      path: { account_id: input.account_id, message_id: input.message_id },
    }),
    { headers: {} },
  );

  /** `GET /accounts/{account_id}/email/sending/limits` */
  readonly getSendingLimits = method<
    GetSendingLimitsInput,
    GetSendingLimitsOutput,
    Errors<"getSendingLimits">
  >(
    this,
    "GET /accounts/{account_id}/email/sending/limits",
    errors.getSendingLimits,
    (input) => ({ path: { account_id: input.account_id } }),
  );

  /** `GET /accounts/{account_id}/email/sending/reputation` */
  readonly getSendingReputation = method<
    GetSendingReputationInput,
    GetSendingReputationOutput,
    Errors<"getSendingReputation">
  >(
    this,
    "GET /accounts/{account_id}/email/sending/reputation",
    errors.getSendingReputation,
    (input) => ({ path: { account_id: input.account_id } }),
  );

  /** `POST /zones/{zone_id}/email/sending/subdomains` */
  readonly createSendingDomain = method<
    CreateSendingDomainInput,
    CreateSendingDomainOutput,
    Errors<"createSendingDomain">
  >(
    this,
    "POST /zones/{zone_id}/email/sending/subdomains",
    errors.createSendingDomain,
    (input) => ({
      path: { zone_id: input.zone_id },
      body: { name: input.name },
    }),
  );

  /** `GET /zones/{zone_id}/email/sending/subdomains/{subdomain_id}` */
  readonly getSendingDomain = method<
    GetSendingDomainInput,
    GetSendingDomainOutput,
    Errors<"getSendingDomain">
  >(
    this,
    "GET /zones/{zone_id}/email/sending/subdomains/{subdomain_id}",
    errors.getSendingDomain,
    (input) => ({
      path: { zone_id: input.zone_id, subdomain_id: input.subdomain_id },
    }),
  );

  /** `GET /zones/{zone_id}/email/sending/subdomains` */
  readonly listSendingDomains = method<
    ListSendingDomainsInput,
    ListSendingDomainsOutput,
    Errors<"listSendingDomains">
  >(
    this,
    "GET /zones/{zone_id}/email/sending/subdomains",
    errors.listSendingDomains,
    (input) => ({ path: { zone_id: input.zone_id } }),
  );

  /** `PATCH /zones/{zone_id}/email/sending/subdomains/{subdomain_id}` */
  readonly updateSendingDomain = method<
    UpdateSendingDomainInput,
    UpdateSendingDomainOutput,
    Errors<"updateSendingDomain">
  >(
    this,
    "PATCH /zones/{zone_id}/email/sending/subdomains/{subdomain_id}",
    errors.updateSendingDomain,
    (input) => ({
      path: { zone_id: input.zone_id, subdomain_id: input.subdomain_id },
      body: {
        preview_enabled: input.preview_enabled,
        drop_suppressed_recipients: input.drop_suppressed_recipients,
      },
    }),
  );

  /** `DELETE /zones/{zone_id}/email/sending/subdomains/{subdomain_id}` */
  readonly deleteSendingDomain = method<
    DeleteSendingDomainInput,
    DeleteSendingDomainOutput,
    Errors<"deleteSendingDomain">
  >(
    this,
    "DELETE /zones/{zone_id}/email/sending/subdomains/{subdomain_id}",
    errors.deleteSendingDomain,
    (input) => ({
      path: { zone_id: input.zone_id, subdomain_id: input.subdomain_id },
    }),
  );

  /** `POST /zones/{zone_id}/email/sending/subdomains/preview` */
  readonly previewSendingDomain = method<
    PreviewSendingDomainInput,
    PreviewSendingDomainOutput,
    Errors<"previewSendingDomain">
  >(
    this,
    "POST /zones/{zone_id}/email/sending/subdomains/preview",
    errors.previewSendingDomain,
    (input) => ({
      path: { zone_id: input.zone_id },
      body: { name: input.name },
    }),
  );

  /** `GET /zones/{zone_id}/email/sending/subdomains/{subdomain_id}/dns` */
  readonly listSendingDomainRecords = method<
    ListSendingDomainRecordsInput,
    ListSendingDomainRecordsOutput,
    Errors<"listSendingDomainRecords">
  >(
    this,
    "GET /zones/{zone_id}/email/sending/subdomains/{subdomain_id}/dns",
    errors.listSendingDomainRecords,
    (input) => ({
      path: { zone_id: input.zone_id, subdomain_id: input.subdomain_id },
    }),
  );

  /** `GET /zones/{zone_id}/email/sending/subdomains/{subdomain_id}/dns/status` */
  readonly getSendingDomainDnsStatus = method<
    GetSendingDomainDnsStatusInput,
    GetSendingDomainDnsStatusOutput,
    Errors<"getSendingDomainDnsStatus">
  >(
    this,
    "GET /zones/{zone_id}/email/sending/subdomains/{subdomain_id}/dns/status",
    errors.getSendingDomainDnsStatus,
    (input) => ({
      path: { zone_id: input.zone_id, subdomain_id: input.subdomain_id },
    }),
  );

  /** `POST /zones/{zone_id}/email/sending/subdomains/{subdomain_id}/dns` */
  readonly fixSendingDomainRecords = method<
    FixSendingDomainRecordsInput,
    FixSendingDomainRecordsOutput,
    Errors<"fixSendingDomainRecords">
  >(
    this,
    "POST /zones/{zone_id}/email/sending/subdomains/{subdomain_id}/dns",
    errors.fixSendingDomainRecords,
    (input) => ({
      path: { zone_id: input.zone_id, subdomain_id: input.subdomain_id },
    }),
  );

  /** `GET /zones/{zone_id}/email/sending/subdomains/{subdomain_id}/reputation/complaints` */
  readonly getSendingDomainComplaints = method<
    GetSendingDomainComplaintsInput,
    GetSendingDomainComplaintsOutput,
    Errors<"getSendingDomainComplaints">
  >(
    this,
    "GET /zones/{zone_id}/email/sending/subdomains/{subdomain_id}/reputation/complaints",
    errors.getSendingDomainComplaints,
    (input) => ({
      path: { zone_id: input.zone_id, subdomain_id: input.subdomain_id },
      query: { start_at: input.start_at, end_at: input.end_at },
    }),
  );

  /** `POST /accounts/{account_id}/email/sending/suppressions` */
  readonly createSuppression = method<
    CreateSuppressionInput,
    CreateSuppressionOutput,
    Errors<"createSuppression">
  >(
    this,
    "POST /accounts/{account_id}/email/sending/suppressions",
    errors.createSuppression,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        email: input.email,
        scope: input.scope,
        note: input.note,
        expires_at: input.expires_at,
      },
    }),
  );

  /** `GET /accounts/{account_id}/email/sending/suppressions/{suppression_id}` */
  readonly getSuppression = method<
    GetSuppressionInput,
    GetSuppressionOutput,
    Errors<"getSuppression">
  >(
    this,
    "GET /accounts/{account_id}/email/sending/suppressions/{suppression_id}",
    errors.getSuppression,
    (input) => ({
      path: {
        account_id: input.account_id,
        suppression_id: input.suppression_id,
      },
    }),
  );

  /** `GET /accounts/{account_id}/email/sending/suppressions` */
  readonly listSuppressions = pagedMethod<
    ListSuppressionsInput,
    ListSuppressionsOutput,
    Errors<"listSuppressions">
  >(
    this,
    "GET /accounts/{account_id}/email/sending/suppressions",
    errors.listSuppressions,
    (input) => ({
      path: { account_id: input.account_id },
      query: {
        email: input.email,
        search: input.search,
        reason: input.reason,
        scope_type: input.scope_type,
        scope_value: input.scope_value,
        per_page: input.per_page,
        cursor: input.cursor,
      },
    }),
  );

  /** `PATCH /accounts/{account_id}/email/sending/suppressions/{suppression_id}` */
  readonly updateSuppression = method<
    UpdateSuppressionInput,
    UpdateSuppressionOutput,
    Errors<"updateSuppression">
  >(
    this,
    "PATCH /accounts/{account_id}/email/sending/suppressions/{suppression_id}",
    errors.updateSuppression,
    (input) => ({
      path: {
        account_id: input.account_id,
        suppression_id: input.suppression_id,
      },
      body: { note: input.note, expires_at: input.expires_at },
    }),
  );

  /** `DELETE /accounts/{account_id}/email/sending/suppressions/{suppression_id}` */
  readonly deleteSuppression = method<
    DeleteSuppressionInput,
    DeleteSuppressionOutput,
    Errors<"deleteSuppression">
  >(
    this,
    "DELETE /accounts/{account_id}/email/sending/suppressions/{suppression_id}",
    errors.deleteSuppression,
    (input) => ({
      path: {
        account_id: input.account_id,
        suppression_id: input.suppression_id,
      },
    }),
  );

  /** `POST /accounts/{account_id}/email/sending/suppressions/bulk` */
  readonly importSuppressions = method<
    ImportSuppressionsInput,
    ImportSuppressionsOutput,
    Errors<"importSuppressions">
  >(
    this,
    "POST /accounts/{account_id}/email/sending/suppressions/bulk",
    errors.importSuppressions,
    (input) => ({
      path: { account_id: input.account_id },
      body: { items: input.items },
    }),
  );
}
