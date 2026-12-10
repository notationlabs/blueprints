// Generated from the blueprints of cloudflare/kv by `pok generate`. Do not edit.

import type { ErrorEntry } from "@notation/blueprints-core";
import {
  CloudflareClient,
  answerMethod,
  method,
  pagedMethod,
} from "./client.ts";
import type * as namespace from "./kv/namespace.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  createNamespace: [
    {
      kind: "invalid input",
      code: "10010",
      status: 400,
      message: "title is too long, maximum length is 512",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10010",
      status: 400,
      message: "jurisdiction '{jurisdiction}' is not supported.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10010",
      status: 400,
      message: "could not parse Namespace from request body",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10010",
      status: 400,
      message: 'unsupported mode; only "instant" can be requested',
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "10014",
      status: 400,
      message: "a namespace with this account ID and title already exists",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10019",
      status: 400,
      message: "title is required",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10010",
      status: 400,
      message: "{reason}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10054",
      status: 400,
      message: "Invalid JSON body",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "10062",
      status: 403,
      message: "this account is not allowed to create Instant namespaces",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
  ],
  listNamespaces: [
    {
      kind: "invalid input",
      code: "10007",
      status: 400,
      message: "please provide a positive page argument",
    },
    { kind: "invalid input", code: "10008", status: 400, message: "{reason}" },
    {
      kind: "invalid input",
      code: "10043",
      status: 400,
      message: "order must be one of {orders}",
    },
    {
      kind: "invalid input",
      code: "10044",
      status: 400,
      message: "direction must be one of {directions}",
    },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
  ],
  getNamespace: [
    {
      kind: "not found",
      code: "10013",
      status: 404,
      message: "{context}namespace not found{end}",
    },
    {
      kind: "invalid input",
      code: "10011",
      status: 400,
      message:
        "could not parse UUID from request's namespace_id: 'invalid namespace format: {namespace_id}'",
    },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
  ],
  updateNamespace: [
    {
      kind: "invalid input",
      code: "10010",
      status: 400,
      message: "title is too long, maximum length is 512",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "10014",
      status: 400,
      message: "a namespace with this account ID and title already exists",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10013",
      status: 404,
      message: "{context}namespace not found{end}",
    },
    {
      kind: "invalid input",
      code: "10019",
      status: 400,
      message: "title is required",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10010",
      status: 400,
      message: "{reason}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10011",
      status: 400,
      message:
        "could not parse UUID from request's namespace_id: 'invalid namespace format: {namespace_id}'",
    },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
  ],
  deleteNamespace: [
    {
      kind: "not found",
      code: "10013",
      status: 404,
      message: "{context}namespace not found{end}",
    },
    {
      kind: "invalid input",
      code: "10011",
      status: 400,
      message:
        "could not parse UUID from request's namespace_id: 'invalid namespace format: {namespace_id}'",
    },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
  ],
  putValue: [
    {
      kind: "invalid input",
      code: "10030",
      status: 414,
      message:
        "{context}UTF-8 encoded length of {length} exceeds key length limit of 512.{end}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10012",
      status: 400,
      message: "Missing 'value' field",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10047",
      status: 400,
      message: "metadata must be valid json",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10047",
      status: 400,
      message:
        "metadata size {size} bytes exceeds maximum allowed size of 1024 bytes",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10033",
      status: 400,
      message:
        "put: 'Invalid expiration of {expiration}. Expiration times must be at least 60 seconds in the future.'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10033",
      status: 400,
      message:
        "put: 'Invalid expiration of {expiration}. Please specify integer greater than the current number of seconds since the UNIX epoch.'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10034",
      status: 400,
      message:
        "{context}Invalid expiration_ttl of {ttl}. Expiration TTL must be at least 60.{end}",
      callMayHaveApplied: true,
    },
    {
      kind: "invalid input",
      code: "10034",
      status: 400,
      message:
        "put: 'Invalid expiration_ttl of 0. Please specify integer greater than 0.'",
      callMayHaveApplied: true,
    },
    {
      kind: "invalid input",
      code: "10012",
      status: 400,
      message: "{reason}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10030",
      status: 414,
      message: "{reason}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10055",
      status: 404,
      message: "Endpoint is unknown",
    },
    { kind: "invalid input", status: 400, message: "{page}" },
    {
      kind: "invalid input",
      code: "10033",
      status: 400,
      message: "{reason}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10034",
      status: 400,
      message: "{reason}",
      callMayHaveApplied: true,
    },
    {
      kind: "invalid input",
      code: "10047",
      status: 400,
      message: "{reason}",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10013",
      status: 404,
      message: "{context}namespace not found{end}",
    },
  ],
  getValue: [
    {
      kind: "invalid input",
      code: "10030",
      status: 414,
      message:
        "{context}UTF-8 encoded length of {length} exceeds key length limit of 512.{end}",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10009",
      status: 404,
      message: "get: 'key not found'",
    },
    {
      kind: "not found",
      code: "10009",
      status: 404,
      message: "{context}: 'key not found'",
    },
    {
      kind: "invalid input",
      code: "10030",
      status: 414,
      message: "{reason}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10055",
      status: 404,
      message: "Endpoint is unknown",
    },
    { kind: "invalid input", status: 400, message: "{page}" },
    {
      kind: "not found",
      code: "10013",
      status: 404,
      message: "{context}namespace not found{end}",
    },
  ],
  getMetadata: [
    {
      kind: "invalid input",
      code: "10030",
      status: 414,
      message:
        "{context}UTF-8 encoded length of {length} exceeds key length limit of 512.{end}",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10009",
      status: 404,
      message: "metadata: 'key not found'",
    },
    {
      kind: "not found",
      code: "10009",
      status: 404,
      message: "{context}: 'key not found'",
    },
    {
      kind: "invalid input",
      code: "10030",
      status: 414,
      message: "{reason}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10055",
      status: 404,
      message: "Endpoint is unknown",
    },
    { kind: "invalid input", status: 400, message: "{page}" },
    {
      kind: "not found",
      code: "10013",
      status: 404,
      message: "{context}namespace not found{end}",
    },
  ],
  deleteValue: [
    {
      kind: "invalid input",
      code: "10030",
      status: 414,
      message:
        "{context}UTF-8 encoded length of {length} exceeds key length limit of 512.{end}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10030",
      status: 414,
      message: "{reason}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10055",
      status: 404,
      message: "Endpoint is unknown",
    },
    { kind: "invalid input", status: 400, message: "{page}" },
    {
      kind: "not found",
      code: "10013",
      status: 404,
      message: "{context}namespace not found{end}",
    },
  ],
  listKeys: [
    { kind: "invalid input", code: "10028", status: 400, message: "{reason}" },
    {
      kind: "not found",
      code: "10013",
      status: 404,
      message: "{context}namespace not found{end}",
    },
  ],
  putValues: [
    {
      kind: "invalid input",
      code: "10030",
      status: 414,
      message:
        'could not put value for key "{key_name}": UTF-8 encoded key length of {length} exceeds limit of 512',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10047",
      status: 400,
      message:
        'could not put value for key "{key_name}": metadata size of {size} exceeds the maximum size of 1024 bytes',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10034",
      status: 400,
      message:
        "{context}Invalid expiration_ttl of {ttl}. Expiration TTL must be at least 60.{end}",
      callMayHaveApplied: true,
    },
    {
      kind: "invalid input",
      code: "10030",
      status: 414,
      message: "{reason}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10034",
      status: 400,
      message: "{reason}",
      callMayHaveApplied: true,
    },
    {
      kind: "invalid input",
      code: "10047",
      status: 400,
      message: "{reason}",
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "10029", status: 400, message: "{reason}" },
    {
      kind: "not found",
      code: "10013",
      status: 404,
      message: "{context}namespace not found{end}",
    },
  ],
  deleteValues: [
    {
      kind: "not found",
      code: "10013",
      status: 404,
      message: "{context}namespace not found{end}",
    },
  ],
  getValues: [
    { kind: "invalid input", code: "10029", status: 400, message: "{reason}" },
    {
      kind: "refused",
      code: "10029",
      status: 400,
      message:
        "bulk get keys: 'At least one of the requested keys corresponds to a non-text value'",
    },
    {
      kind: "not found",
      code: "10013",
      status: 404,
      message: "{context}namespace not found{end}",
    },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createNamespace`. */
export type CreateNamespaceInput = {
  account_id: string;
  title: string;
  jurisdiction?: namespace.NamespaceJurisdiction;
  mode?: namespace.NamespaceMode;
};

/** What the method `createNamespace` returns. */
export type CreateNamespaceOutput = {
  id: string;
  title: string;
  jurisdiction?: namespace.NamespaceJurisdiction;
  supports_url_encoding: boolean;
};

/** The input of the method `listNamespaces`. */
export type ListNamespacesInput = {
  account_id: string;
  page?: number;
  per_page?: number;
  order?: "id" | "title" | "created_at";
  direction?: "asc" | "desc";
};

/** What the method `listNamespaces` returns. */
export type ListNamespacesOutput = {
  result: Array<{
    id: string;
    title: string;
    jurisdiction?: namespace.NamespaceJurisdiction;
    supports_url_encoding: boolean;
  }>;
  result_info: {
    count: number;
    page: number;
    per_page: number;
    total_count: number;
    total_pages: number;
  };
};

/** The input of the method `getNamespace`. */
export type GetNamespaceInput = { account_id: string; namespace_id: string };

/** What the method `getNamespace` returns. */
export type GetNamespaceOutput = {
  id: string;
  title: string;
  jurisdiction?: namespace.NamespaceJurisdiction;
  supports_url_encoding: boolean;
};

/** The input of the method `updateNamespace`. */
export type UpdateNamespaceInput = {
  account_id: string;
  namespace_id: string;
  title: string;
};

/** What the method `updateNamespace` returns. */
export type UpdateNamespaceOutput = {
  id: string;
  title: string;
  jurisdiction?: namespace.NamespaceJurisdiction;
  supports_url_encoding: boolean;
};

/** The input of the method `deleteNamespace`. */
export type DeleteNamespaceInput = { account_id: string; namespace_id: string };

/** What the method `deleteNamespace` returns. */
export type DeleteNamespaceOutput = Record<string, unknown>;

/** The input of the method `putValue`. */
export type PutValueInput = {
  account_id: string;
  namespace_id: string;
  key_name: string;
  value: Uint8Array | Blob;
  metadata?: unknown;
  expiration?: number;
  expiration_ttl?: number;
};

/** What the method `putValue` returns. */
export type PutValueOutput = Record<string, unknown>;

/** The input of the method `getValue`. */
export type GetValueInput = {
  account_id: string;
  namespace_id: string;
  key_name: string;
};

/** What the method `getValue` returns. */
export type GetValueOutput = { body: Uint8Array; expiration?: number };

/** The input of the method `getMetadata`. */
export type GetMetadataInput = {
  account_id: string;
  namespace_id: string;
  key_name: string;
};

/** What the method `getMetadata` returns. */
export type GetMetadataOutput = unknown | undefined;

/** The input of the method `deleteValue`. */
export type DeleteValueInput = {
  account_id: string;
  namespace_id: string;
  key_name: string;
};

/** What the method `deleteValue` returns. */
export type DeleteValueOutput = Record<string, unknown>;

/** The input of the method `listKeys`. */
export type ListKeysInput = {
  account_id: string;
  namespace_id: string;
  limit?: number;
  prefix?: string;
  cursor?: string;
};

/** What the method `listKeys` returns. */
export type ListKeysOutput = {
  result: Array<{ name: string; expiration?: number; metadata?: unknown }>;
  result_info: { count: number; cursor: string };
};

/** The input of the method `putValues`. */
export type PutValuesInput = {
  account_id: string;
  namespace_id: string;
  body: Array<{
    key: string;
    value?: Uint8Array;
    metadata?: unknown;
    expiration?: number;
    expiration_ttl?: number;
  }>;
};

/** What the method `putValues` returns. */
export type PutValuesOutput = {
  successful_key_count: number;
  unsuccessful_keys: Array<string>;
};

/** The input of the method `deleteValues`. */
export type DeleteValuesInput = {
  account_id: string;
  namespace_id: string;
  body: Array<string>;
};

/** What the method `deleteValues` returns. */
export type DeleteValuesOutput = {
  successful_key_count: number;
  unsuccessful_keys: Array<string>;
};

/** The input of the method `getValues`. */
export type GetValuesInput = {
  account_id: string;
  namespace_id: string;
  keys: Array<string>;
};

/** What the method `getValues` returns. */
export type GetValuesOutput = {
  values: Record<
    string,
    { value: string; metadata?: unknown; expiration?: number }
  >;
};

/**
 * A client of Cloudflare KV. Each method makes one call, as `call` from the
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
export class KV extends CloudflareClient {
  /** `POST /accounts/{account_id}/storage/kv/namespaces` */
  readonly createNamespace = method<
    CreateNamespaceInput,
    CreateNamespaceOutput,
    Errors<"createNamespace">
  >(
    this,
    "POST /accounts/{account_id}/storage/kv/namespaces",
    errors.createNamespace,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        title: input.title,
        jurisdiction: input.jurisdiction,
        mode: input.mode,
      },
    }),
  );

  /** `GET /accounts/{account_id}/storage/kv/namespaces` */
  readonly listNamespaces = pagedMethod<
    ListNamespacesInput,
    ListNamespacesOutput,
    Errors<"listNamespaces">
  >(
    this,
    "GET /accounts/{account_id}/storage/kv/namespaces",
    errors.listNamespaces,
    (input) => ({
      path: { account_id: input.account_id },
      query: {
        page: input.page,
        per_page: input.per_page,
        order: input.order,
        direction: input.direction,
      },
    }),
  );

  /** `GET /accounts/{account_id}/storage/kv/namespaces/{namespace_id}` */
  readonly getNamespace = method<
    GetNamespaceInput,
    GetNamespaceOutput,
    Errors<"getNamespace">
  >(
    this,
    "GET /accounts/{account_id}/storage/kv/namespaces/{namespace_id}",
    errors.getNamespace,
    (input) => ({
      path: { account_id: input.account_id, namespace_id: input.namespace_id },
    }),
  );

  /** `PUT /accounts/{account_id}/storage/kv/namespaces/{namespace_id}` */
  readonly updateNamespace = method<
    UpdateNamespaceInput,
    UpdateNamespaceOutput,
    Errors<"updateNamespace">
  >(
    this,
    "PUT /accounts/{account_id}/storage/kv/namespaces/{namespace_id}",
    errors.updateNamespace,
    (input) => ({
      path: { account_id: input.account_id, namespace_id: input.namespace_id },
      body: { title: input.title },
    }),
  );

  /** `DELETE /accounts/{account_id}/storage/kv/namespaces/{namespace_id}` */
  readonly deleteNamespace = method<
    DeleteNamespaceInput,
    DeleteNamespaceOutput,
    Errors<"deleteNamespace">
  >(
    this,
    "DELETE /accounts/{account_id}/storage/kv/namespaces/{namespace_id}",
    errors.deleteNamespace,
    (input) => ({
      path: { account_id: input.account_id, namespace_id: input.namespace_id },
    }),
  );

  /** `PUT /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/values/{key_name}` */
  readonly putValue = method<PutValueInput, PutValueOutput, Errors<"putValue">>(
    this,
    "PUT /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/values/{key_name}",
    errors.putValue,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace_id: input.namespace_id,
        key_name: input.key_name,
      },
      query: {
        expiration: input.expiration,
        expiration_ttl: input.expiration_ttl,
      },
      part: { value: input.value, metadata: JSON.stringify(input.metadata) },
    }),
  );

  /** `GET /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/values/{key_name}` */
  readonly getValue = answerMethod<
    GetValueInput,
    GetValueOutput,
    Errors<"getValue">
  >(
    this,
    "GET /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/values/{key_name}",
    errors.getValue,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace_id: input.namespace_id,
        key_name: input.key_name,
      },
    }),
    { headers: { expiration: "number" } },
  );

  /** `GET /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/metadata/{key_name}` */
  readonly getMetadata = method<
    GetMetadataInput,
    GetMetadataOutput,
    Errors<"getMetadata">
  >(
    this,
    "GET /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/metadata/{key_name}",
    errors.getMetadata,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace_id: input.namespace_id,
        key_name: input.key_name,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/values/{key_name}` */
  readonly deleteValue = method<
    DeleteValueInput,
    DeleteValueOutput,
    Errors<"deleteValue">
  >(
    this,
    "DELETE /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/values/{key_name}",
    errors.deleteValue,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace_id: input.namespace_id,
        key_name: input.key_name,
      },
    }),
  );

  /** `GET /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/keys` */
  readonly listKeys = pagedMethod<
    ListKeysInput,
    ListKeysOutput,
    Errors<"listKeys">
  >(
    this,
    "GET /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/keys",
    errors.listKeys,
    (input) => ({
      path: { account_id: input.account_id, namespace_id: input.namespace_id },
      query: { limit: input.limit, prefix: input.prefix, cursor: input.cursor },
    }),
  );

  /** `PUT /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/bulk` */
  readonly putValues = method<
    PutValuesInput,
    PutValuesOutput,
    Errors<"putValues">
  >(
    this,
    "PUT /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/bulk",
    errors.putValues,
    (input) => ({
      path: { account_id: input.account_id, namespace_id: input.namespace_id },
      body: input.body?.map((entry) => ({ ...entry, base64: true })),
    }),
  );

  /** `POST /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/bulk/delete` */
  readonly deleteValues = method<
    DeleteValuesInput,
    DeleteValuesOutput,
    Errors<"deleteValues">
  >(
    this,
    "POST /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/bulk/delete",
    errors.deleteValues,
    (input) => ({
      path: { account_id: input.account_id, namespace_id: input.namespace_id },
      body: input.body,
    }),
  );

  /** `POST /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/bulk/get` */
  readonly getValues = method<
    GetValuesInput,
    GetValuesOutput,
    Errors<"getValues">
  >(
    this,
    "POST /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/bulk/get",
    errors.getValues,
    (input) => ({
      path: { account_id: input.account_id, namespace_id: input.namespace_id },
      body: { keys: input.keys, type: "text", withMetadata: true },
    }),
  );
}
