// Generated from the blueprints of cloudflare/secrets-store by `pok generate`. Do not edit.

import type { ErrorEntry } from "@notation/blueprints-core";
import { CloudflareClient, method, pagedMethod } from "./client.ts";
import type * as secret from "./secrets-store/secret.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  createSecrets: [
    {
      kind: "not found",
      code: "1001",
      status: 404,
      message: "store_not_found",
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_name_empty",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_name_too_long",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "invalid_secret_name",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_value_empty",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_value_too_long",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "invalid_json_body",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_scopes_empty",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_scope_invalid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_scopes_contains_duplicates",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_scopes_too_many",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "{reason}",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "1003",
      status: 400,
      message: "secret_name_already_exists: {name}",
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
      code: "1001",
      status: 404,
      message: "{resource}_not_found",
    },
  ],
  getSecret: [
    {
      kind: "not found",
      code: "1001",
      status: 404,
      message: "store_not_found",
    },
    {
      kind: "not found",
      code: "1001",
      status: 404,
      message: "secret_not_found",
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
      code: "1001",
      status: 404,
      message: "{resource}_not_found",
    },
  ],
  listSecrets: [
    {
      kind: "not found",
      code: "1001",
      status: 404,
      message: "store_not_found",
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "{reason}",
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
      code: "1001",
      status: 404,
      message: "{resource}_not_found",
    },
  ],
  updateSecret: [
    {
      kind: "not found",
      code: "1001",
      status: 404,
      message: "store_not_found",
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_value_empty",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_value_too_long",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "invalid_json_body",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_scopes_empty",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_scope_invalid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_scopes_contains_duplicates",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_scopes_too_many",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "1001",
      status: 404,
      message: "secret_not_found",
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "{reason}",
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
      code: "1001",
      status: 404,
      message: "{resource}_not_found",
    },
  ],
  duplicateSecret: [
    {
      kind: "not found",
      code: "1001",
      status: 404,
      message: "store_not_found",
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_name_empty",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_name_too_long",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "invalid_secret_name",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "invalid_json_body",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_scopes_empty",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_scope_invalid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_scopes_contains_duplicates",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "secret_scopes_too_many",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "1001",
      status: 404,
      message: "secret_not_found",
    },
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "{reason}",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "1003",
      status: 400,
      message: "secret_name_already_exists: {name}",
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
      code: "1001",
      status: 404,
      message: "{resource}_not_found",
    },
  ],
  deleteSecret: [
    {
      kind: "not found",
      code: "1001",
      status: 404,
      message: "store_not_found",
    },
    {
      kind: "not found",
      code: "1001",
      status: 404,
      message: "secret_not_found",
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
      code: "1001",
      status: 404,
      message: "{resource}_not_found",
    },
  ],
  deleteSecrets: [
    {
      kind: "not found",
      code: "1001",
      status: 404,
      message: "secret_not_found",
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
      code: "1001",
      status: 404,
      message: "{resource}_not_found",
    },
  ],
  createStore: [
    {
      kind: "quota",
      code: "1003",
      status: 400,
      message: "maximum_stores_exceeded",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
  ],
  getStore: [
    {
      kind: "not found",
      code: "1001",
      status: 404,
      message: "store_not_found",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
  ],
  listStores: [
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: "invalid_{parameter}",
    },
    { kind: "retry", status: 503 },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
  ],
  deleteStore: [
    {
      kind: "not found",
      code: "1001",
      status: 404,
      message: "store_not_found",
    },
    {
      kind: "refused",
      status: 409,
      message: "store_not_empty",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createSecrets`. */
export type CreateSecretsInput = {
  account_id: string;
  store_id: string;
  body: Array<{
    name: string;
    value: string;
    comment?: string;
    scopes: Array<secret.SecretScopes>;
  }>;
};

/** What the method `createSecrets` returns. */
export type CreateSecretsOutput = Array<{
  id: string;
  store_id: string;
  name: string;
  comment: string;
  scopes: Array<secret.SecretScopes>;
  status: secret.SecretStatus;
  created: string;
  modified: string;
}>;

/** The input of the method `getSecret`. */
export type GetSecretInput = {
  account_id: string;
  store_id: string;
  secret_id: string;
};

/** What the method `getSecret` returns. */
export type GetSecretOutput = {
  id: string;
  store_id: string;
  name: string;
  comment: string;
  scopes: Array<secret.SecretScopes>;
  status: secret.SecretStatus;
  created: string;
  modified: string;
};

/** The input of the method `listSecrets`. */
export type ListSecretsInput = {
  account_id: string;
  store_id: string;
  page?: number;
  per_page?: number;
  order?: "name" | "comment" | "created" | "modified" | "status";
  direction?: "asc" | "desc";
  search?: string;
  scopes?: Array<
    | "workers"
    | "ai_gateway"
    | "dex"
    | "access"
    | "containers"
    | "websearch"
    | "agents"
  >;
};

/** What the method `listSecrets` returns. */
export type ListSecretsOutput = {
  result: Array<{
    id: string;
    store_id: string;
    name: string;
    comment: string;
    scopes: Array<secret.SecretScopes>;
    status: secret.SecretStatus;
    created: string;
    modified: string;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
  };
};

/** The input of the method `updateSecret`. */
export type UpdateSecretInput = {
  account_id: string;
  store_id: string;
  secret_id: string;
  value?: string;
  comment?: string;
  scopes?: Array<secret.SecretScopes>;
};

/** What the method `updateSecret` returns. */
export type UpdateSecretOutput = {
  id: string;
  store_id: string;
  name: string;
  comment: string;
  scopes: Array<secret.SecretScopes>;
  status: secret.SecretStatus;
  created: string;
  modified: string;
};

/** The input of the method `duplicateSecret`. */
export type DuplicateSecretInput = {
  account_id: string;
  store_id: string;
  secret_id: string;
  name: string;
  comment?: string;
  scopes: Array<secret.SecretScopes>;
};

/** What the method `duplicateSecret` returns. */
export type DuplicateSecretOutput = {
  id: string;
  store_id: string;
  name: string;
  comment: string;
  scopes: Array<secret.SecretScopes>;
  status: secret.SecretStatus;
  created: string;
  modified: string;
};

/** The input of the method `deleteSecret`. */
export type DeleteSecretInput = {
  account_id: string;
  store_id: string;
  secret_id: string;
};

/** What the method `deleteSecret` returns. */
export type DeleteSecretOutput = unknown;

/** The input of the method `deleteSecrets`. */
export type DeleteSecretsInput = {
  account_id: string;
  store_id: string;
  ids: Array<string>;
};

/** What the method `deleteSecrets` returns. */
export type DeleteSecretsOutput = unknown;

/** The input of the method `createStore`. */
export type CreateStoreInput = { account_id: string; name: string };

/** What the method `createStore` returns. */
export type CreateStoreOutput = {
  id: string;
  account_id: string;
  name: string;
  created: string;
  modified: string;
};

/** The input of the method `getStore`. */
export type GetStoreInput = { account_id: string; store_id: string };

/** What the method `getStore` returns. */
export type GetStoreOutput = {
  id: string;
  account_id: string;
  name: string;
  created: string;
  modified: string;
};

/** The input of the method `listStores`. */
export type ListStoresInput = {
  account_id: string;
  page?: number;
  per_page?: number;
  order?: "name" | "created" | "modified";
  direction?: "asc" | "desc";
  search?: string;
};

/** What the method `listStores` returns. */
export type ListStoresOutput = {
  result: Array<{
    id: string;
    account_id: string;
    name: string;
    created: string;
    modified: string;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
  };
};

/** The input of the method `deleteStore`. */
export type DeleteStoreInput = {
  account_id: string;
  store_id: string;
  force?: boolean;
};

/** What the method `deleteStore` returns. */
export type DeleteStoreOutput = unknown;

/**
 * A client of Cloudflare Secrets Store. Each method makes one call, as `call` from the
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
export class SecretsStore extends CloudflareClient {
  /** `POST /accounts/{account_id}/secrets_store/stores/{store_id}/secrets` */
  readonly createSecrets = method<
    CreateSecretsInput,
    CreateSecretsOutput,
    Errors<"createSecrets">
  >(
    this,
    "POST /accounts/{account_id}/secrets_store/stores/{store_id}/secrets",
    errors.createSecrets,
    (input) => ({
      path: { account_id: input.account_id, store_id: input.store_id },
      body: input.body,
    }),
  );

  /** `GET /accounts/{account_id}/secrets_store/stores/{store_id}/secrets/{secret_id}` */
  readonly getSecret = method<
    GetSecretInput,
    GetSecretOutput,
    Errors<"getSecret">
  >(
    this,
    "GET /accounts/{account_id}/secrets_store/stores/{store_id}/secrets/{secret_id}",
    errors.getSecret,
    (input) => ({
      path: {
        account_id: input.account_id,
        store_id: input.store_id,
        secret_id: input.secret_id,
      },
    }),
  );

  /** `GET /accounts/{account_id}/secrets_store/stores/{store_id}/secrets` */
  readonly listSecrets = pagedMethod<
    ListSecretsInput,
    ListSecretsOutput,
    Errors<"listSecrets">
  >(
    this,
    "GET /accounts/{account_id}/secrets_store/stores/{store_id}/secrets",
    errors.listSecrets,
    (input) => ({
      path: { account_id: input.account_id, store_id: input.store_id },
      query: {
        page: input.page,
        per_page: input.per_page,
        order: input.order,
        direction: input.direction,
        search: input.search,
        scopes: input.scopes,
      },
      commaSeparated: ["scopes"],
    }),
  );

  /** `PATCH /accounts/{account_id}/secrets_store/stores/{store_id}/secrets/{secret_id}` */
  readonly updateSecret = method<
    UpdateSecretInput,
    UpdateSecretOutput,
    Errors<"updateSecret">
  >(
    this,
    "PATCH /accounts/{account_id}/secrets_store/stores/{store_id}/secrets/{secret_id}",
    errors.updateSecret,
    (input) => ({
      path: {
        account_id: input.account_id,
        store_id: input.store_id,
        secret_id: input.secret_id,
      },
      body: {
        value: input.value,
        comment: input.comment,
        scopes: input.scopes,
      },
    }),
  );

  /** `POST /accounts/{account_id}/secrets_store/stores/{store_id}/secrets/{secret_id}/duplicate` */
  readonly duplicateSecret = method<
    DuplicateSecretInput,
    DuplicateSecretOutput,
    Errors<"duplicateSecret">
  >(
    this,
    "POST /accounts/{account_id}/secrets_store/stores/{store_id}/secrets/{secret_id}/duplicate",
    errors.duplicateSecret,
    (input) => ({
      path: {
        account_id: input.account_id,
        store_id: input.store_id,
        secret_id: input.secret_id,
      },
      body: { name: input.name, comment: input.comment, scopes: input.scopes },
    }),
  );

  /** `DELETE /accounts/{account_id}/secrets_store/stores/{store_id}/secrets/{secret_id}` */
  readonly deleteSecret = method<
    DeleteSecretInput,
    DeleteSecretOutput,
    Errors<"deleteSecret">
  >(
    this,
    "DELETE /accounts/{account_id}/secrets_store/stores/{store_id}/secrets/{secret_id}",
    errors.deleteSecret,
    (input) => ({
      path: {
        account_id: input.account_id,
        store_id: input.store_id,
        secret_id: input.secret_id,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/secrets_store/stores/{store_id}/secrets` */
  readonly deleteSecrets = method<
    DeleteSecretsInput,
    DeleteSecretsOutput,
    Errors<"deleteSecrets">
  >(
    this,
    "DELETE /accounts/{account_id}/secrets_store/stores/{store_id}/secrets",
    errors.deleteSecrets,
    (input) => ({
      path: { account_id: input.account_id, store_id: input.store_id },
      body: { ids: input.ids },
    }),
  );

  /** `POST /accounts/{account_id}/secrets_store/stores` */
  readonly createStore = method<
    CreateStoreInput,
    CreateStoreOutput,
    Errors<"createStore">
  >(
    this,
    "POST /accounts/{account_id}/secrets_store/stores",
    errors.createStore,
    (input) => ({
      path: { account_id: input.account_id },
      body: { name: input.name },
    }),
  );

  /** `GET /accounts/{account_id}/secrets_store/stores/{store_id}` */
  readonly getStore = method<GetStoreInput, GetStoreOutput, Errors<"getStore">>(
    this,
    "GET /accounts/{account_id}/secrets_store/stores/{store_id}",
    errors.getStore,
    (input) => ({
      path: { account_id: input.account_id, store_id: input.store_id },
    }),
  );

  /** `GET /accounts/{account_id}/secrets_store/stores` */
  readonly listStores = pagedMethod<
    ListStoresInput,
    ListStoresOutput,
    Errors<"listStores">
  >(
    this,
    "GET /accounts/{account_id}/secrets_store/stores",
    errors.listStores,
    (input) => ({
      path: { account_id: input.account_id },
      query: {
        page: input.page,
        per_page: input.per_page,
        order: input.order,
        direction: input.direction,
        search: input.search,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/secrets_store/stores/{store_id}` */
  readonly deleteStore = method<
    DeleteStoreInput,
    DeleteStoreOutput,
    Errors<"deleteStore">
  >(
    this,
    "DELETE /accounts/{account_id}/secrets_store/stores/{store_id}",
    errors.deleteStore,
    (input) => ({
      path: { account_id: input.account_id, store_id: input.store_id },
      query: { force: input.force },
    }),
  );
}
