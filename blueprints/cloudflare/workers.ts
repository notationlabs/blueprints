// Generated from the blueprints of cloudflare/workers by `pok generate`. Do not edit.

import type { ErrorEntry } from "@notation/blueprints-core";
import { CloudflareClient, method, pagedMethod } from "./client.ts";
import type * as deployment from "./workers/deployment.ts";
import type * as version from "./workers/version.ts";
import type * as worker from "./workers/worker.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  createDeployment: [
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
    {
      kind: "refused",
      code: "10220",
      status: 400,
      message:
        "A secret has changed since this version was active. If you are sure this is ok, add a ?force=true query parameter to allow the rollback. The following secrets have changed: {secrets}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10210",
      status: 400,
      message:
        "Invalid deployment: {details} - check the request details and try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "unknown",
      code: "10013",
      status: 500,
      message:
        "An unknown error has occurred. If this error persists, please file a report in workers-sdk (https://github.com/cloudflare/workers-sdk/issues) or reach out to your account team.",
      callMayHaveApplied: false,
    },
  ],
  listDeployments: [
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
  ],
  getDeployment: [
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
    {
      kind: "not found",
      code: "10336",
      status: 404,
      message: "This deployment does not exist on your Worker.",
    },
    {
      kind: "invalid input",
      code: "10004",
      status: 400,
      message:
        "There is a malformed parameter in the request. Please check the url you are requesting is valid.",
    },
  ],
  deleteDeployment: [
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
    {
      kind: "not found",
      code: "10336",
      status: 404,
      message: "This deployment does not exist on your Worker.",
    },
    {
      kind: "invalid input",
      code: "10004",
      status: 400,
      message:
        "There is a malformed parameter in the request. Please check the url you are requesting is valid.",
    },
    {
      kind: "refused",
      code: "10338",
      status: 409,
      message:
        "The latest (and currently active) deployment cannot be deleted.",
      callMayHaveApplied: false,
    },
  ],
  createVersion: [
    {
      kind: "invalid input",
      code: "10021",
      status: 400,
      message:
        "annotations exceed limit: workers/tag exceeds maximum length 100",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10021",
      status: 400,
      message:
        "Can't set compatibility date in the future: {compatibility_date}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10021",
      status: 400,
      message: "Invalid compatibility date: {compatibility_date}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10021",
      status: 400,
      message: "No such compatibility flag: {flag}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10021",
      status: 400,
      message:
        "multipart uploads must contain a readable body_part, main_module, or assets",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10021",
      status: 400,
      message: "Uncaught Error: No such module: {module}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10021",
      status: 400,
      message: "binding {name} of type {type} must have a {member} specified",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10021",
      status: 400,
      message: "invalid or missing text property for binding {name}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10178",
      status: 400,
      message:
        "Missing required {details} parameter(s) on Secrets Store binding.",
    },
    {
      kind: "invalid input",
      code: "10021",
      status: 400,
      message:
        "Uncaught TypeError: Cannot initialize ImportKeyAlgorithm with required members from an undefined or null value.\n",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10021",
      status: 400,
      message:
        "json: cannot unmarshal string into Go struct field SecretKeyBinding.algorithm of type map[string]interface {}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10021",
      status: 400,
      message: "key binding {name} must have key_base64 or key_jwk",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10021",
      status: 400,
      message:
        "json: cannot unmarshal string into Go struct field SecretKeyBinding.key_jwk of type map[string]interface {}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10021",
      status: 400,
      message: "expected boolean or string array, but got {value}",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "100406",
      status: 403,
      message:
        "Durable Object binding '{name}' references class '{class_name}', which is declared in `exports` but not yet provisioned. Declarative `exports` are reconciled when the version is deployed, so the namespace must exist before a binding can reference it. Deploy this version to provision the class, or remove the binding and access the Durable Object via `ctx.exports.{class_name}` until then.",
    },
    {
      kind: "refused",
      code: "100123",
      status: 403,
      message:
        "Durable Object binding '{name}' depends on class '{class_name}' that is created by a migration included in this version. Migrations are not applied until the version is deployed, and the migration must be applied before it can be referenced by bindings. Please apply the migration before adding the binding.",
    },
    {
      kind: "invalid input",
      code: "10065",
      status: 400,
      message:
        "Durable Object namespace name '{namespace_name}' already in use. Please use a different name and try again.",
    },
    {
      kind: "invalid input",
      code: "10061",
      status: 400,
      message: "Cannot create binding for class {details}.",
    },
    {
      kind: "refused",
      code: "100402",
      status: 400,
      message: "Durable Object exports reconciliation failed:\n{details}",
    },
    {
      kind: "invalid input",
      code: "10221",
      status: 400,
      message:
        "Binding values cannot be inherited between versions using keep_bindings. Use 'inherit' binding type to inherit individual bindings by name instead.",
    },
    {
      kind: "invalid input",
      code: "10057",
      status: 400,
      message: "inherit binding '{name}' is invalid: {details}",
    },
    {
      kind: "invalid input",
      code: "10021",
      status: 400,
      message: "{details}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10143",
      status: 400,
      message:
        "Service binding '{name}' references Worker '{service}' which was not found. Verify the Worker exists in your account and that the service name in your configuration is correct.",
    },
    {
      kind: "invalid input",
      code: "10178",
      status: 400,
      message:
        "Missing required {members} parameter(s) on Secrets Store binding.",
    },
    {
      kind: "invalid input",
      code: "10041",
      status: 400,
      message:
        "KV namespace '{namespace_id}' not found. Verify the namespace exists in your account and that the namespace_id in your configuration is correct.",
    },
    {
      kind: "invalid input",
      code: "10042",
      status: 400,
      message:
        "KV namespace '{namespace_id}' is not valid. Please verify the namespace_id in your configuration.",
    },
    {
      kind: "invalid input",
      code: "10085",
      status: 400,
      message:
        "R2 bucket '{bucket_name}' not found. Verify the bucket exists in your account and that the bucket_name in your configuration is correct.",
    },
    {
      kind: "invalid input",
      code: "10182",
      status: 400,
      message:
        "Secrets Store binding '{name}' references store '{store_id}' and secret '{secret_name}' which were not found. Verify the store and secret exist in your account and that the store_id and secret_name in your configuration are correct.",
    },
    {
      kind: "invalid input",
      code: "10053",
      status: 400,
      message:
        "Binding name '{name}' already in use. Please use a different name and try again.",
    },
    {
      kind: "invalid input",
      code: "10052",
      status: 400,
      message: "Binding at index {index} must have a name.",
    },
    {
      kind: "invalid input",
      code: "100320",
      status: 400,
      message:
        "Binding '{name}' is missing a type property or the type is not a string.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "100400",
      status: 400,
      message:
        "`exports` and `migrations` are mutually exclusive; please specify only one.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
    {
      kind: "invalid input",
      code: "10068",
      status: 400,
      message:
        "The uploaded script has no registered event handlers. Please visit the following website for more information: https://developers.cloudflare.com/workers/runtime-apis/handlers/.",
    },
  ],
  patchLatestVersion: [
    {
      kind: "invalid input",
      code: "100320",
      status: 400,
      message:
        "Binding '{name}' is missing a type property or the type is not a string.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10222",
      status: 404,
      message:
        "This Worker has no versions, which means this Worker has no content or versioned settings.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10068",
      status: 400,
      message:
        "The uploaded script has no registered event handlers. Please visit the following website for more information: https://developers.cloudflare.com/workers/runtime-apis/handlers/.",
    },
  ],
  getVersion: [
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
    {
      kind: "not found",
      code: "10071",
      status: 404,
      message:
        "The requested Worker version could not be found, please check the ID being passed and try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10004",
      status: 400,
      message:
        "The parameter 'version_id' is malformed. Please check the url you are requesting is valid.",
    },
  ],
  getLatestVersion: [
    {
      kind: "not found",
      code: "10222",
      status: 404,
      message:
        "This Worker has no versions, which means this Worker has no content or versioned settings.",
      callMayHaveApplied: false,
    },
  ],
  listVersions: [],
  deleteVersion: [
    {
      kind: "not found",
      code: "10071",
      status: 404,
      message:
        "The requested Worker version could not be found, please check the ID being passed and try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10004",
      status: 400,
      message:
        "The parameter 'version_id' is malformed. Please check the url you are requesting is valid.",
    },
    {
      kind: "refused",
      code: "10339",
      status: 409,
      message: "{details} cannot be deleted.",
      callMayHaveApplied: false,
    },
  ],
  listScriptSecrets: [
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
  ],
  editScriptSettings: [],
  listDurableObjectNamespaces: [],
  createWorker: [
    {
      kind: "already exists",
      code: "10040",
      status: 409,
      message:
        "A Worker with the name '{name}' already exists. Choose a different name.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10016",
      status: 400,
      message:
        "Invalid Worker name. Use only lowercase letters, numbers, underscores and dashes (do not start with a dash).",
    },
    {
      kind: "quota",
      code: "100103",
      status: 403,
      message:
        "You have exceeded the limit of 10 tags per Worker. Remove a tag to add another.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "100134",
      status: 400,
      message:
        "Tags can't contain the characters ',' or '&'. Remove these characters and try again.",
    },
    {
      kind: "invalid input",
      code: "10203",
      status: 404,
      message:
        "Tail Worker does not exist on this account. Check the Worker name and try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "100308",
      status: 400,
      message: "Sampling rate must be inclusively between 0 and 1.",
    },
    {
      kind: "invalid input",
      code: "100132",
      status: 400,
      message:
        "The Worker name is too long to be used as a subdomain. Please choose a shorter name that is 63 characters or less.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "100315",
      status: 400,
      message:
        "Script name is too long to be used with previews enabled. Script names with previews enabled cannot be longer than 54 characters.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10004",
      status: 400,
      message:
        "The parameter 'script/service' is invalid: must specify either 'script' or 'service'",
    },
  ],
  getWorker: [
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
    {
      kind: "invalid input",
      code: "10003",
      status: 400,
      message:
        "Missing required url parameter '{parameter}', please check the url you are requesting is valid.",
    },
  ],
  replaceWorker: [
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
    {
      kind: "already exists",
      code: "10040",
      status: 409,
      message:
        "A Worker with the name '{name}' already exists. Choose a different name.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "100132",
      status: 400,
      message:
        "The Worker name is too long to be used as a subdomain. Please choose a shorter name that is 63 characters or less.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "100315",
      status: 400,
      message:
        "Script name is too long to be used with previews enabled. Script names with previews enabled cannot be longer than 54 characters.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10004",
      status: 400,
      message:
        "The parameter 'script/service' is invalid: must specify either 'script' or 'service'",
    },
  ],
  editWorker: [
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
    {
      kind: "already exists",
      code: "10040",
      status: 409,
      message:
        "A Worker with the name '{name}' already exists. Choose a different name.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10016",
      status: 400,
      message:
        "Invalid Worker name. Use only lowercase letters, numbers, underscores and dashes (do not start with a dash).",
    },
    {
      kind: "quota",
      code: "100103",
      status: 403,
      message:
        "You have exceeded the limit of 10 tags per Worker. Remove a tag to add another.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "100134",
      status: 400,
      message:
        "Tags can't contain the characters ',' or '&'. Remove these characters and try again.",
    },
    {
      kind: "invalid input",
      code: "10203",
      status: 404,
      message:
        "Tail Worker does not exist on this account. Check the Worker name and try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "100308",
      status: 400,
      message: "Sampling rate must be inclusively between 0 and 1.",
    },
    {
      kind: "invalid input",
      code: "100132",
      status: 400,
      message:
        "The Worker name is too long to be used as a subdomain. Please choose a shorter name that is 63 characters or less.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "100315",
      status: 400,
      message:
        "Script name is too long to be used with previews enabled. Script names with previews enabled cannot be longer than 54 characters.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10004",
      status: 400,
      message:
        "The parameter 'script/service' is invalid: must specify either 'script' or 'service'",
    },
  ],
  deleteWorker: [
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
    {
      kind: "refused",
      code: "10142",
      status: 400,
      message:
        "Cannot delete service '{name}' because it is still referenced by service bindings in Workers '{workers}'. Please remove bindings pointing to it and try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "10064",
      status: 403,
      message: "script still in use by a shared durable object namespace",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "100109",
      status: 422,
      message:
        "Cannot delete this Worker as it is a Tail Worker consumer for other Workers.",
      callMayHaveApplied: false,
    },
  ],
  listWorkers: [],
  getSchedules: [
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
  ],
  updateSchedules: [
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
    {
      kind: "invalid input",
      code: "10100",
      status: 400,
      message: "invalid cron string: {cron}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10001",
      status: 415,
      message: "Content-Type must be one of: application/json",
      callMayHaveApplied: false,
    },
  ],
  getAccountSubdomain: [],
  listTailProducers: [
    {
      kind: "not found",
      code: "10108",
      status: 404,
      message: "The trace you are trying to access does not exist.",
    },
  ],
  getScriptReferences: [
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createDeployment`. */
export type CreateDeploymentInput = {
  account_id: string;
  script_name: string;
  force?: boolean;
  strategy?: deployment.DeploymentStrategy;
  versions: Array<{ version_id: string; percentage: number }>;
  annotations?: { "workers/message"?: string };
  code_update_strategy?:
    { mode: "immediate" } | { mode: "deferred"; max_delay?: number };
};

/** What the method `createDeployment` returns. */
export type CreateDeploymentOutput = { id: string };

/** The input of the method `listDeployments`. */
export type ListDeploymentsInput = {
  account_id: string;
  script_name: string;
  since?: string;
  until?: string;
  page?: number;
  per_page?: number;
};

/** What the method `listDeployments` returns. */
export type ListDeploymentsOutput = {
  result: {
    deployments: Array<{
      id: string;
      strategy: deployment.DeploymentStrategy;
      versions: Array<{ version_id: string; percentage: number }>;
      annotations: {
        "workers/message"?: string;
        "workers/triggered_by": string;
      };
      source: string;
      author_email?: string;
      created_on: string;
    }>;
  };
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
  };
};

/** The input of the method `getDeployment`. */
export type GetDeploymentInput = {
  account_id: string;
  script_name: string;
  deployment_id: string;
};

/** What the method `getDeployment` returns. */
export type GetDeploymentOutput = {
  id: string;
  strategy: deployment.DeploymentStrategy;
  versions: Array<{ version_id: string; percentage: number }>;
  annotations: { "workers/message"?: string; "workers/triggered_by": string };
  source: string;
  author_email?: string;
  created_on: string;
};

/** The input of the method `deleteDeployment`. */
export type DeleteDeploymentInput = {
  account_id: string;
  script_name: string;
  deployment_id: string;
};

/** What the method `deleteDeployment` returns. */
export type DeleteDeploymentOutput = unknown;

/** The input of the method `createVersion`. */
export type CreateVersionInput = {
  account_id: string;
  worker_id: string;
  deploy?: boolean;
  annotations?: { "workers/message"?: string; "workers/tag"?: string };
  compatibility_date?: string;
  compatibility_flags?: Array<string>;
  main_module: string;
  modules?: Array<{
    content_base64?: string;
    content_type?: string;
    name?: string;
  }>;
  bindings?: Array<
    | {
        type:
          | "ai"
          | "assets"
          | "browser"
          | "images"
          | "media"
          | "version_metadata"
          | "worker_loader";
        name: string;
      }
    | {
        type: "ai_search";
        name: string;
        instance_name: string;
        namespace?: string;
      }
    | {
        type: "ai_search_namespace" | "messaging" | "artifacts";
        name: string;
        namespace: string;
      }
    | { type: "analytics_engine"; name: string; dataset: string }
    | { type: "d1"; name: string; database_id: string; id?: string }
    | {
        type: "data_blob" | "text_blob" | "wasm_module";
        name: string;
        part: string;
      }
    | {
        type: "dispatch_namespace";
        name: string;
        namespace: string;
        outbound?: {
          params?: Array<{ name?: string }>;
          worker?: {
            entrypoint?: string;
            environment?: string;
            service?: string;
          };
        };
      }
    | {
        type: "durable_object_namespace";
        name: string;
        class_name?: string;
        dispatch_namespace?: string;
        environment?: string;
        namespace_id?: string;
        script_name?: string;
      }
    | { type: "hyperdrive"; name: string; id: string }
    | { type: "inherit"; name: string; old_name?: string; version_id?: string }
    | { type: "json"; name: string; json?: unknown }
    | { type: "kv_namespace"; name: string; namespace_id: string }
    | { type: "mtls_certificate"; name: string; certificate_id: string }
    | { type: "plain_text" | "secret_text"; name: string; text: string }
    | { type: "pipelines"; name: string; pipeline: string }
    | { type: "k2"; name: string; stream: string }
    | { type: "queue"; name: string; queue_name: string }
    | {
        type: "ratelimit";
        name: string;
        namespace_id: string;
        simple: {
          limit?: number;
          mitigation_timeout?: number;
          period?: number;
        };
      }
    | {
        type: "r2_bucket";
        name: string;
        bucket_name: string;
        jurisdiction?: version.VersionBindingsJurisdiction;
      }
    | {
        type: "send_email";
        name: string;
        allowed_destination_addresses?: Array<string>;
        allowed_sender_addresses?: Array<string>;
        destination_address?: string;
      }
    | {
        type: "service";
        name: string;
        environment?: string;
        entrypoint?: string;
        service: string;
      }
    | { type: "vectorize"; name: string; index_name: string }
    | {
        type: "secrets_store_secret";
        name: string;
        secret_name: string;
        store_id: string;
      }
    | { type: "flagship"; name: string; app_id: string }
    | {
        type: "secret_key";
        name: string;
        algorithm: unknown;
        format: version.VersionBindingsFormat;
        key_base64?: string;
        key_jwk?: unknown;
        usages: Array<version.VersionBindingsUsages>;
      }
    | {
        type: "workflow";
        name: string;
        class_name?: string;
        script_name?: string;
        workflow_name: string;
      }
    | { type: "vpc_service"; name: string; service_id: string }
    | {
        type: "vpc_network";
        name: string;
        identity?: version.VersionBindingsIdentity;
        network_id?: string;
        tunnel_id?: string;
      }
  >;
  exports?: Record<
    string,
    {
      cache?: { enabled?: boolean };
      state?: version.VersionExportsState;
      type?: version.VersionExportsType;
      container?: string;
      storage?: version.VersionExportsStorage;
      renamed_to?: string;
      transferred_to?: string;
      transfer_from?: string;
    }
  >;
  containers?: Array<{ class_name?: string; name?: string }>;
  migrations?: {
    new_tag?: string;
    old_tag?: string;
    deleted_classes?: Array<string>;
    new_classes?: Array<string>;
    new_sqlite_classes?: Array<string>;
    renamed_classes?: Array<{ from?: string; to?: string }>;
    transferred_classes?: Array<{
      from?: string;
      from_script?: string;
      to?: string;
    }>;
    steps?: Array<{
      deleted_classes?: Array<string>;
      new_classes?: Array<string>;
      new_sqlite_classes?: Array<string>;
      renamed_classes?: Array<{ from?: string; to?: string }>;
      transferred_classes?: Array<{
        from?: string;
        from_script?: string;
        to?: string;
      }>;
    }>;
  };
  assets?: {
    config?: {
      base_path?: string;
      html_handling?: version.VersionAssetsConfigHtmlHandling;
      not_found_handling?: version.VersionAssetsConfigNotFoundHandling;
      run_worker_first?: unknown;
    };
    jwt?: string;
  };
  placement?: {
    mode?: version.VersionPlacementMode;
    region?: string;
    hostname?: string;
    host?: string;
    target?: Array<{ region?: string; hostname?: string; host?: string }>;
  };
  limits?: { cpu_ms?: number; subrequests?: number };
  cache_options?: { cross_version_cache?: boolean; enabled?: boolean };
  package_dependencies?: Array<{
    installedVersion?: string;
    name?: string;
    packageJsonVersion?: string;
  }>;
  env?: Record<string, Record<string, unknown>>;
};

/** What the method `createVersion` returns. */
export type CreateVersionOutput = {
  id: string;
  number: number;
  annotations: {
    "workers/message"?: string;
    "workers/tag"?: string;
    "workers/triggered_by": string;
  };
  compatibility_date?: string;
  compatibility_flags?: Array<string>;
  main_module?: string;
  modules?: Array<{
    content_base64?: string;
    content_type?: string;
    name?: string;
  }>;
  bindings: Array<{
    type: version.VersionBindingsType;
    name: string;
    instance_name?: string;
    namespace?: string;
    dataset?: string;
    database_id?: string;
    id?: string;
    part?: string;
    outbound?: {
      params?: Array<{ name?: string }>;
      worker?: { entrypoint?: string; environment?: string; service?: string };
    };
    class_name?: string;
    dispatch_namespace?: string;
    environment?: string;
    namespace_id?: string;
    script_name?: string;
    old_name?: string;
    version_id?: string;
    certificate_id?: string;
    text?: string;
    json: unknown;
    pipeline?: string;
    stream?: string;
    queue_name?: string;
    simple?: { limit?: number; mitigation_timeout?: number; period?: number };
    bucket_name?: string;
    jurisdiction?: version.VersionBindingsJurisdiction;
    allowed_destination_addresses?: Array<string>;
    allowed_sender_addresses?: Array<string>;
    destination_address?: string;
    entrypoint?: string;
    service?: string;
    index_name?: string;
    secret_name?: string;
    store_id?: string;
    app_id?: string;
    format?: version.VersionBindingsFormat;
    algorithm?: unknown;
    usages?: Array<version.VersionBindingsUsages>;
    workflow_name?: string;
    service_id?: string;
    identity?: version.VersionBindingsIdentity;
    network_id?: string;
    tunnel_id?: string;
  }>;
  exports?: Record<string, {}>;
  containers: Array<{ class_name?: string; name?: string }>;
  migrations: {
    new_tag?: string;
    old_tag?: string;
    deleted_classes?: Array<string>;
    new_classes?: Array<string>;
    new_sqlite_classes?: Array<string>;
    renamed_classes?: Array<{ from?: string; to?: string }>;
    transferred_classes?: Array<{
      from?: string;
      from_script?: string;
      to?: string;
    }>;
    steps?: Array<{
      deleted_classes?: Array<string>;
      new_classes?: Array<string>;
      new_sqlite_classes?: Array<string>;
      renamed_classes?: Array<{ from?: string; to?: string }>;
      transferred_classes?: Array<{
        from?: string;
        from_script?: string;
        to?: string;
      }>;
    }>;
  };
  assets: {
    config?: {
      base_path?: string;
      html_handling?: version.VersionAssetsConfigHtmlHandling;
      not_found_handling?: version.VersionAssetsConfigNotFoundHandling;
      run_worker_first?: unknown;
    };
    jwt?: string;
  };
  placement: {
    mode?: version.VersionPlacementMode;
    region?: string;
    hostname?: string;
    host?: string;
    target?: Array<{ region?: string; hostname?: string; host?: string }>;
  };
  limits: { cpu_ms?: number; subrequests?: number };
  cache_options: { cross_version_cache: boolean; enabled?: boolean };
  package_dependencies: Array<{
    installedVersion?: string;
    name?: string;
    packageJsonVersion?: string;
  }>;
  migration_tag: string;
  created_on: string;
  author_email: string;
  author_id: string;
  source: string;
  startup_time_ms: number;
  urls: Array<string>;
  env: Record<string, Record<string, unknown>>;
  exports_reconciliation?: {
    created: Array<string>;
    deleted: Array<string>;
    updated: Array<string>;
    renamed: Array<{ from: string; to: string }>;
    transferred: Array<{ class: string; to: string; phase: "committed" }>;
    transfer_pending: Array<{ class: string; from: string }>;
    removable_entries: Array<string>;
    info: Array<{ class: string; scenario: string; message: string }>;
    warnings: Array<{ class: string; scenario: string; message: string }>;
  };
};

/** The input of the method `patchLatestVersion`. */
export type PatchLatestVersionInput = {
  account_id: string;
  worker_id: string;
  deploy?: boolean;
  annotations?: { "workers/message"?: string; "workers/tag"?: string };
  compatibility_date?: string;
  compatibility_flags?: Array<string>;
  main_module?: string;
  modules?: Array<{
    content_base64?: string;
    content_type?: string;
    name?: string;
  }>;
  bindings?: Array<
    | {
        type:
          | "ai"
          | "assets"
          | "browser"
          | "images"
          | "media"
          | "version_metadata"
          | "worker_loader";
        name: string;
      }
    | {
        type: "ai_search";
        name: string;
        instance_name: string;
        namespace?: string;
      }
    | {
        type: "ai_search_namespace" | "messaging" | "artifacts";
        name: string;
        namespace: string;
      }
    | { type: "analytics_engine"; name: string; dataset: string }
    | { type: "d1"; name: string; database_id: string; id?: string }
    | {
        type: "data_blob" | "text_blob" | "wasm_module";
        name: string;
        part: string;
      }
    | {
        type: "dispatch_namespace";
        name: string;
        namespace: string;
        outbound?: {
          params?: Array<{ name?: string }>;
          worker?: {
            entrypoint?: string;
            environment?: string;
            service?: string;
          };
        };
      }
    | {
        type: "durable_object_namespace";
        name: string;
        class_name?: string;
        dispatch_namespace?: string;
        environment?: string;
        namespace_id?: string;
        script_name?: string;
      }
    | { type: "hyperdrive"; name: string; id: string }
    | { type: "inherit"; name: string; old_name?: string; version_id?: string }
    | { type: "json"; name: string; json?: unknown }
    | { type: "kv_namespace"; name: string; namespace_id: string }
    | { type: "mtls_certificate"; name: string; certificate_id: string }
    | { type: "plain_text" | "secret_text"; name: string; text: string }
    | { type: "pipelines"; name: string; pipeline: string }
    | { type: "k2"; name: string; stream: string }
    | { type: "queue"; name: string; queue_name: string }
    | {
        type: "ratelimit";
        name: string;
        namespace_id: string;
        simple: {
          limit?: number;
          mitigation_timeout?: number;
          period?: number;
        };
      }
    | {
        type: "r2_bucket";
        name: string;
        bucket_name: string;
        jurisdiction?: version.VersionBindingsJurisdiction;
      }
    | {
        type: "send_email";
        name: string;
        allowed_destination_addresses?: Array<string>;
        allowed_sender_addresses?: Array<string>;
        destination_address?: string;
      }
    | {
        type: "service";
        name: string;
        environment?: string;
        entrypoint?: string;
        service: string;
      }
    | { type: "vectorize"; name: string; index_name: string }
    | {
        type: "secrets_store_secret";
        name: string;
        secret_name: string;
        store_id: string;
      }
    | { type: "flagship"; name: string; app_id: string }
    | {
        type: "secret_key";
        name: string;
        algorithm: unknown;
        format: version.VersionBindingsFormat;
        key_base64?: string;
        key_jwk?: unknown;
        usages: Array<version.VersionBindingsUsages>;
      }
    | {
        type: "workflow";
        name: string;
        class_name?: string;
        script_name?: string;
        workflow_name: string;
      }
    | { type: "vpc_service"; name: string; service_id: string }
    | {
        type: "vpc_network";
        name: string;
        identity?: version.VersionBindingsIdentity;
        network_id?: string;
        tunnel_id?: string;
      }
  >;
  exports?: Record<
    string,
    {
      cache?: { enabled?: boolean };
      state?: version.VersionExportsState;
      type?: version.VersionExportsType;
      container?: string;
      storage?: version.VersionExportsStorage;
      renamed_to?: string;
      transferred_to?: string;
      transfer_from?: string;
    }
  >;
  containers?: Array<{ class_name?: string; name?: string }>;
  migrations?: {
    new_tag?: string;
    old_tag?: string;
    deleted_classes?: Array<string>;
    new_classes?: Array<string>;
    new_sqlite_classes?: Array<string>;
    renamed_classes?: Array<{ from?: string; to?: string }>;
    transferred_classes?: Array<{
      from?: string;
      from_script?: string;
      to?: string;
    }>;
    steps?: Array<{
      deleted_classes?: Array<string>;
      new_classes?: Array<string>;
      new_sqlite_classes?: Array<string>;
      renamed_classes?: Array<{ from?: string; to?: string }>;
      transferred_classes?: Array<{
        from?: string;
        from_script?: string;
        to?: string;
      }>;
    }>;
  };
  assets?: {
    config?: {
      base_path?: string;
      html_handling?: version.VersionAssetsConfigHtmlHandling;
      not_found_handling?: version.VersionAssetsConfigNotFoundHandling;
      run_worker_first?: unknown;
    };
    jwt?: string;
  };
  placement?: {
    mode?: version.VersionPlacementMode;
    region?: string;
    hostname?: string;
    host?: string;
    target?: Array<{ region?: string; hostname?: string; host?: string }>;
  };
  limits?: { cpu_ms?: number; subrequests?: number };
  cache_options?: { cross_version_cache?: boolean; enabled?: boolean };
  package_dependencies?: Array<{
    installedVersion?: string;
    name?: string;
    packageJsonVersion?: string;
  }>;
  env?: Record<string, Record<string, unknown>>;
};

/** What the method `patchLatestVersion` returns. */
export type PatchLatestVersionOutput = {
  id: string;
  number: number;
  annotations: {
    "workers/message"?: string;
    "workers/tag"?: string;
    "workers/triggered_by": string;
  };
  compatibility_date?: string;
  compatibility_flags?: Array<string>;
  main_module?: string;
  modules?: Array<{
    content_base64?: string;
    content_type?: string;
    name?: string;
  }>;
  bindings: Array<{
    type: version.VersionBindingsType;
    name: string;
    instance_name?: string;
    namespace?: string;
    dataset?: string;
    database_id?: string;
    id?: string;
    part?: string;
    outbound?: {
      params?: Array<{ name?: string }>;
      worker?: { entrypoint?: string; environment?: string; service?: string };
    };
    class_name?: string;
    dispatch_namespace?: string;
    environment?: string;
    namespace_id?: string;
    script_name?: string;
    old_name?: string;
    version_id?: string;
    certificate_id?: string;
    text?: string;
    json: unknown;
    pipeline?: string;
    stream?: string;
    queue_name?: string;
    simple?: { limit?: number; mitigation_timeout?: number; period?: number };
    bucket_name?: string;
    jurisdiction?: version.VersionBindingsJurisdiction;
    allowed_destination_addresses?: Array<string>;
    allowed_sender_addresses?: Array<string>;
    destination_address?: string;
    entrypoint?: string;
    service?: string;
    index_name?: string;
    secret_name?: string;
    store_id?: string;
    app_id?: string;
    format?: version.VersionBindingsFormat;
    algorithm?: unknown;
    usages?: Array<version.VersionBindingsUsages>;
    workflow_name?: string;
    service_id?: string;
    identity?: version.VersionBindingsIdentity;
    network_id?: string;
    tunnel_id?: string;
  }>;
  exports?: Record<string, {}>;
  containers: Array<{ class_name?: string; name?: string }>;
  migrations: {
    new_tag?: string;
    old_tag?: string;
    deleted_classes?: Array<string>;
    new_classes?: Array<string>;
    new_sqlite_classes?: Array<string>;
    renamed_classes?: Array<{ from?: string; to?: string }>;
    transferred_classes?: Array<{
      from?: string;
      from_script?: string;
      to?: string;
    }>;
    steps?: Array<{
      deleted_classes?: Array<string>;
      new_classes?: Array<string>;
      new_sqlite_classes?: Array<string>;
      renamed_classes?: Array<{ from?: string; to?: string }>;
      transferred_classes?: Array<{
        from?: string;
        from_script?: string;
        to?: string;
      }>;
    }>;
  };
  assets: {
    config?: {
      base_path?: string;
      html_handling?: version.VersionAssetsConfigHtmlHandling;
      not_found_handling?: version.VersionAssetsConfigNotFoundHandling;
      run_worker_first?: unknown;
    };
    jwt?: string;
  };
  placement: {
    mode?: version.VersionPlacementMode;
    region?: string;
    hostname?: string;
    host?: string;
    target?: Array<{ region?: string; hostname?: string; host?: string }>;
  };
  limits: { cpu_ms?: number; subrequests?: number };
  cache_options: { cross_version_cache: boolean; enabled?: boolean };
  package_dependencies: Array<{
    installedVersion?: string;
    name?: string;
    packageJsonVersion?: string;
  }>;
  migration_tag: string;
  created_on: string;
  author_email: string;
  author_id: string;
  source: string;
  startup_time_ms: number;
  urls: Array<string>;
  env: Record<string, Record<string, unknown>>;
  exports_reconciliation?: {
    created: Array<string>;
    deleted: Array<string>;
    updated: Array<string>;
    renamed: Array<{ from: string; to: string }>;
    transferred: Array<{ class: string; to: string; phase: "committed" }>;
    transfer_pending: Array<{ class: string; from: string }>;
    removable_entries: Array<string>;
    info: Array<{ class: string; scenario: string; message: string }>;
    warnings: Array<{ class: string; scenario: string; message: string }>;
  };
};

/** The input of the method `getVersion`. */
export type GetVersionInput = {
  account_id: string;
  worker_id: string;
  version_id: string;
  include?: "modules" | "modules,sourcemaps";
};

/** What the method `getVersion` returns. */
export type GetVersionOutput = {
  id: string;
  number: number;
  annotations: {
    "workers/message"?: string;
    "workers/tag"?: string;
    "workers/triggered_by": string;
  };
  compatibility_date?: string;
  compatibility_flags?: Array<string>;
  main_module?: string;
  modules?: Array<{
    content_base64?: string;
    content_type?: string;
    name?: string;
  }>;
  bindings: Array<{
    type: version.VersionBindingsType;
    name: string;
    instance_name?: string;
    namespace?: string;
    dataset?: string;
    database_id?: string;
    id?: string;
    part?: string;
    outbound?: {
      params?: Array<{ name?: string }>;
      worker?: { entrypoint?: string; environment?: string; service?: string };
    };
    class_name?: string;
    dispatch_namespace?: string;
    environment?: string;
    namespace_id?: string;
    script_name?: string;
    old_name?: string;
    version_id?: string;
    certificate_id?: string;
    text?: string;
    json: unknown;
    pipeline?: string;
    stream?: string;
    queue_name?: string;
    simple?: { limit?: number; mitigation_timeout?: number; period?: number };
    bucket_name?: string;
    jurisdiction?: version.VersionBindingsJurisdiction;
    allowed_destination_addresses?: Array<string>;
    allowed_sender_addresses?: Array<string>;
    destination_address?: string;
    entrypoint?: string;
    service?: string;
    index_name?: string;
    secret_name?: string;
    store_id?: string;
    app_id?: string;
    format?: version.VersionBindingsFormat;
    algorithm?: unknown;
    usages?: Array<version.VersionBindingsUsages>;
    workflow_name?: string;
    service_id?: string;
    identity?: version.VersionBindingsIdentity;
    network_id?: string;
    tunnel_id?: string;
  }>;
  exports?: Record<
    string,
    {
      cache?: { enabled?: boolean };
      state?: version.VersionExportsState;
      type?: version.VersionExportsType;
      container?: string;
      storage?: version.VersionExportsStorage;
      renamed_to?: string;
      transferred_to?: string;
      transfer_from?: string;
    }
  >;
  containers: Array<{ class_name?: string; name?: string }>;
  migrations: {
    new_tag?: string;
    old_tag?: string;
    deleted_classes?: Array<string>;
    new_classes?: Array<string>;
    new_sqlite_classes?: Array<string>;
    renamed_classes?: Array<{ from?: string; to?: string }>;
    transferred_classes?: Array<{
      from?: string;
      from_script?: string;
      to?: string;
    }>;
    steps?: Array<{
      deleted_classes?: Array<string>;
      new_classes?: Array<string>;
      new_sqlite_classes?: Array<string>;
      renamed_classes?: Array<{ from?: string; to?: string }>;
      transferred_classes?: Array<{
        from?: string;
        from_script?: string;
        to?: string;
      }>;
    }>;
  };
  assets: {
    config?: {
      base_path?: string;
      html_handling?: version.VersionAssetsConfigHtmlHandling;
      not_found_handling?: version.VersionAssetsConfigNotFoundHandling;
      run_worker_first?: unknown;
    };
    jwt?: string;
  };
  placement: {
    mode?: version.VersionPlacementMode;
    region?: string;
    hostname?: string;
    host?: string;
    target?: Array<{ region?: string; hostname?: string; host?: string }>;
  };
  limits: { cpu_ms?: number; subrequests?: number };
  cache_options: { cross_version_cache: boolean; enabled?: boolean };
  package_dependencies: Array<{
    installedVersion?: string;
    name?: string;
    packageJsonVersion?: string;
  }>;
  migration_tag: string;
  created_on: string;
  author_email: string;
  author_id: string;
  source: string;
  startup_time_ms: number;
  urls: Array<string>;
  env: Record<string, Record<string, unknown>>;
};

/** The input of the method `getLatestVersion`. */
export type GetLatestVersionInput = {
  account_id: string;
  worker_id: string;
  include?: "modules" | "modules,sourcemaps";
};

/** What the method `getLatestVersion` returns. */
export type GetLatestVersionOutput = {
  id: string;
  number: number;
  annotations: {
    "workers/message"?: string;
    "workers/tag"?: string;
    "workers/triggered_by": string;
  };
  compatibility_date?: string;
  compatibility_flags?: Array<string>;
  main_module?: string;
  modules?: Array<{
    content_base64?: string;
    content_type?: string;
    name?: string;
  }>;
  bindings: Array<{
    type: version.VersionBindingsType;
    name: string;
    instance_name?: string;
    namespace?: string;
    dataset?: string;
    database_id?: string;
    id?: string;
    part?: string;
    outbound?: {
      params?: Array<{ name?: string }>;
      worker?: { entrypoint?: string; environment?: string; service?: string };
    };
    class_name?: string;
    dispatch_namespace?: string;
    environment?: string;
    namespace_id?: string;
    script_name?: string;
    old_name?: string;
    version_id?: string;
    certificate_id?: string;
    text?: string;
    json: unknown;
    pipeline?: string;
    stream?: string;
    queue_name?: string;
    simple?: { limit?: number; mitigation_timeout?: number; period?: number };
    bucket_name?: string;
    jurisdiction?: version.VersionBindingsJurisdiction;
    allowed_destination_addresses?: Array<string>;
    allowed_sender_addresses?: Array<string>;
    destination_address?: string;
    entrypoint?: string;
    service?: string;
    index_name?: string;
    secret_name?: string;
    store_id?: string;
    app_id?: string;
    format?: version.VersionBindingsFormat;
    algorithm?: unknown;
    usages?: Array<version.VersionBindingsUsages>;
    workflow_name?: string;
    service_id?: string;
    identity?: version.VersionBindingsIdentity;
    network_id?: string;
    tunnel_id?: string;
  }>;
  exports?: Record<
    string,
    {
      cache?: { enabled?: boolean };
      state?: version.VersionExportsState;
      type?: version.VersionExportsType;
      container?: string;
      storage?: version.VersionExportsStorage;
      renamed_to?: string;
      transferred_to?: string;
      transfer_from?: string;
    }
  >;
  containers: Array<{ class_name?: string; name?: string }>;
  migrations: {
    new_tag?: string;
    old_tag?: string;
    deleted_classes?: Array<string>;
    new_classes?: Array<string>;
    new_sqlite_classes?: Array<string>;
    renamed_classes?: Array<{ from?: string; to?: string }>;
    transferred_classes?: Array<{
      from?: string;
      from_script?: string;
      to?: string;
    }>;
    steps?: Array<{
      deleted_classes?: Array<string>;
      new_classes?: Array<string>;
      new_sqlite_classes?: Array<string>;
      renamed_classes?: Array<{ from?: string; to?: string }>;
      transferred_classes?: Array<{
        from?: string;
        from_script?: string;
        to?: string;
      }>;
    }>;
  };
  assets: {
    config?: {
      base_path?: string;
      html_handling?: version.VersionAssetsConfigHtmlHandling;
      not_found_handling?: version.VersionAssetsConfigNotFoundHandling;
      run_worker_first?: unknown;
    };
    jwt?: string;
  };
  placement: {
    mode?: version.VersionPlacementMode;
    region?: string;
    hostname?: string;
    host?: string;
    target?: Array<{ region?: string; hostname?: string; host?: string }>;
  };
  limits: { cpu_ms?: number; subrequests?: number };
  cache_options: { cross_version_cache: boolean; enabled?: boolean };
  package_dependencies: Array<{
    installedVersion?: string;
    name?: string;
    packageJsonVersion?: string;
  }>;
  migration_tag: string;
  created_on: string;
  author_email: string;
  author_id: string;
  source: string;
  startup_time_ms: number;
  urls: Array<string>;
  env: Record<string, Record<string, unknown>>;
};

/** The input of the method `listVersions`. */
export type ListVersionsInput = {
  account_id: string;
  worker_id: string;
  page?: number;
  per_page?: number;
};

/** What the method `listVersions` returns. */
export type ListVersionsOutput = {
  result: Array<{
    id: string;
    number: number;
    annotations: {
      "workers/message"?: string;
      "workers/tag"?: string;
      "workers/triggered_by": string;
    };
    compatibility_date?: string;
    compatibility_flags?: Array<string>;
    main_module?: string;
    bindings: Array<{
      type: version.VersionBindingsType;
      name: string;
      instance_name?: string;
      namespace?: string;
      dataset?: string;
      database_id?: string;
      id?: string;
      part?: string;
      outbound?: {
        params?: Array<{ name?: string }>;
        worker?: {
          entrypoint?: string;
          environment?: string;
          service?: string;
        };
      };
      class_name?: string;
      dispatch_namespace?: string;
      environment?: string;
      namespace_id?: string;
      script_name?: string;
      old_name?: string;
      version_id?: string;
      certificate_id?: string;
      text?: string;
      json: unknown;
      pipeline?: string;
      stream?: string;
      queue_name?: string;
      simple?: { limit?: number; mitigation_timeout?: number; period?: number };
      bucket_name?: string;
      jurisdiction?: version.VersionBindingsJurisdiction;
      allowed_destination_addresses?: Array<string>;
      allowed_sender_addresses?: Array<string>;
      destination_address?: string;
      entrypoint?: string;
      service?: string;
      index_name?: string;
      secret_name?: string;
      store_id?: string;
      app_id?: string;
      format?: version.VersionBindingsFormat;
      algorithm?: unknown;
      usages?: Array<version.VersionBindingsUsages>;
      workflow_name?: string;
      service_id?: string;
      identity?: version.VersionBindingsIdentity;
      network_id?: string;
      tunnel_id?: string;
    }>;
    exports?: Record<
      string,
      {
        cache?: { enabled?: boolean };
        state?: version.VersionExportsState;
        type?: version.VersionExportsType;
        container?: string;
        storage?: version.VersionExportsStorage;
        renamed_to?: string;
        transferred_to?: string;
        transfer_from?: string;
      }
    >;
    containers: Array<{ class_name?: string; name?: string }>;
    migrations: {
      new_tag?: string;
      old_tag?: string;
      deleted_classes?: Array<string>;
      new_classes?: Array<string>;
      new_sqlite_classes?: Array<string>;
      renamed_classes?: Array<{ from?: string; to?: string }>;
      transferred_classes?: Array<{
        from?: string;
        from_script?: string;
        to?: string;
      }>;
      steps?: Array<{
        deleted_classes?: Array<string>;
        new_classes?: Array<string>;
        new_sqlite_classes?: Array<string>;
        renamed_classes?: Array<{ from?: string; to?: string }>;
        transferred_classes?: Array<{
          from?: string;
          from_script?: string;
          to?: string;
        }>;
      }>;
    };
    assets: {
      config?: {
        base_path?: string;
        html_handling?: version.VersionAssetsConfigHtmlHandling;
        not_found_handling?: version.VersionAssetsConfigNotFoundHandling;
        run_worker_first?: unknown;
      };
      jwt?: string;
    };
    placement: {
      mode?: version.VersionPlacementMode;
      region?: string;
      hostname?: string;
      host?: string;
      target?: Array<{ region?: string; hostname?: string; host?: string }>;
    };
    limits: { cpu_ms?: number; subrequests?: number };
    cache_options: { cross_version_cache: boolean; enabled?: boolean };
    package_dependencies: Array<{
      installedVersion?: string;
      name?: string;
      packageJsonVersion?: string;
    }>;
    migration_tag: string;
    created_on: string;
    author_email: string;
    author_id: string;
    source: string;
    startup_time_ms: number;
    urls: Array<string>;
    env: Record<string, Record<string, unknown>>;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
  };
};

/** The input of the method `deleteVersion`. */
export type DeleteVersionInput = {
  account_id: string;
  worker_id: string;
  version_id: string;
};

/** What the method `deleteVersion` returns. */
export type DeleteVersionOutput = unknown;

/** The input of the method `listScriptSecrets`. */
export type ListScriptSecretsInput = {
  account_id: string;
  script_name: string;
};

/** What the method `listScriptSecrets` returns. */
export type ListScriptSecretsOutput = Array<{
  name: string;
  type: version.VersionBindingsType;
}>;

/** The input of the method `editScriptSettings`. */
export type EditScriptSettingsInput = {
  account_id: string;
  script_name: string;
  settings?: Record<string, unknown>;
};

/** What the method `editScriptSettings` returns. */
export type EditScriptSettingsOutput = {
  bindings: Array<Record<string, unknown>>;
};

/** The input of the method `listDurableObjectNamespaces`. */
export type ListDurableObjectNamespacesInput = {
  account_id: string;
  page?: number;
  per_page?: number;
};

/** What the method `listDurableObjectNamespaces` returns. */
export type ListDurableObjectNamespacesOutput = {
  result: Array<{
    id: string;
    name: string;
    script: string;
    class: string;
    use_sqlite: boolean;
    use_containers?: boolean;
    preview?: { id: string; slug: string; name: string };
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
  };
};

/** The input of the method `createWorker`. */
export type CreateWorkerInput = {
  account_id: string;
  name: string;
  subdomain?: { enabled?: boolean; previews_enabled?: boolean };
  logpush?: boolean;
  observability?: {
    enabled?: boolean;
    head_sampling_rate?: number;
    issues?: { enabled?: boolean };
    logs?: {
      destinations?: Array<string>;
      enabled?: boolean;
      head_sampling_rate?: number;
      invocation_logs?: boolean;
      persist?: boolean;
    };
    redact_query_string?: boolean;
    traces?: {
      destinations?: Array<string>;
      enabled?: boolean;
      head_sampling_rate?: number;
      persist?: boolean;
      propagation_policy?: worker.WorkerObservabilityTracesPropagationPolicy;
    };
  };
  tail_consumers?: Array<{ name: string }>;
  tags?: Array<string>;
  previews_base_config?: {
    cache_options?: { cross_version_cache?: boolean; enabled?: boolean };
    env?: Record<string, { type?: string }>;
    limits?: { cpu_ms?: number; subrequests?: number };
    logpush?: boolean;
    observability?: {
      enabled?: boolean;
      head_sampling_rate?: number;
      issues?: { enabled?: boolean };
      logs?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        invocation_logs?: boolean;
        persist?: boolean;
      };
      redact_query_string?: boolean;
      traces?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        persist?: boolean;
        propagation_policy?: worker.WorkerPreviewsBaseConfigObservabilityTracesPropagationPolicy;
      };
    };
    placement?: {
      mode?: worker.WorkerPreviewsBaseConfigPlacementMode;
      region?: string;
      hostname?: string;
      host?: string;
      target?: Array<{ region?: string; hostname?: string; host?: string }>;
    };
    tail_consumers?: Array<{ name?: string }>;
  };
};

/** What the method `createWorker` returns. */
export type CreateWorkerOutput = {
  id: string;
  name: string;
  subdomain: {
    enabled: boolean;
    preview_url_suffix?: string;
    previews_enabled: boolean;
    url?: string;
  };
  logpush: boolean;
  observability: {
    enabled: boolean;
    head_sampling_rate: number;
    issues?: { enabled?: boolean };
    logs: {
      destinations: Array<string>;
      enabled: boolean;
      head_sampling_rate: number;
      invocation_logs: boolean;
      persist: boolean;
    };
    redact_query_string: boolean;
    traces: {
      destinations: Array<string>;
      enabled: boolean;
      head_sampling_rate: number;
      persist: boolean;
      propagation_policy?: worker.WorkerObservabilityTracesPropagationPolicy;
    };
  };
  tail_consumers: Array<{ name: string; service: string }>;
  tags: Array<string>;
  previews_base_config?: {
    cache_options?: { cross_version_cache?: boolean; enabled?: boolean };
    env?: Record<string, {}>;
    limits?: { cpu_ms?: number; subrequests?: number };
    logpush?: boolean;
    observability?: {
      enabled?: boolean;
      head_sampling_rate?: number;
      issues?: { enabled?: boolean };
      logs?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        invocation_logs?: boolean;
        persist?: boolean;
      };
      redact_query_string?: boolean;
      traces?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        persist?: boolean;
        propagation_policy?: worker.WorkerPreviewsBaseConfigObservabilityTracesPropagationPolicy;
      };
    };
    placement?: {
      mode?: worker.WorkerPreviewsBaseConfigPlacementMode;
      region?: string;
      hostname?: string;
      host?: string;
      target?: Array<{ region?: string; hostname?: string; host?: string }>;
    };
    tail_consumers?: Array<{ name?: string }>;
  };
  references: {
    dispatch_namespace_outbounds: Array<{
      namespace_id: string;
      namespace_name: string;
      worker_id: string;
      worker_name: string;
    }>;
    domains: Array<{
      certificate_id: string;
      hostname: string;
      id: string;
      zone_id: string;
      zone_name: string;
    }>;
    durable_objects: Array<{
      namespace_id: string;
      namespace_name: string;
      worker_id: string;
      worker_name: string;
    }>;
    queues: Array<{
      queue_consumer_id: string;
      queue_id: string;
      queue_name: string;
    }>;
    workers: Array<{ id: string; name: string }>;
  };
  created_on: string;
  updated_on: string;
  deployed_on: string;
};

/** The input of the method `getWorker`. */
export type GetWorkerInput = { account_id: string; worker_id: string };

/** What the method `getWorker` returns. */
export type GetWorkerOutput = {
  id: string;
  name: string;
  subdomain: {
    enabled: boolean;
    preview_url_suffix?: string;
    previews_enabled: boolean;
    url?: string;
  };
  logpush: boolean;
  observability: {
    enabled: boolean;
    head_sampling_rate: number;
    issues?: { enabled?: boolean };
    logs: {
      destinations: Array<string>;
      enabled: boolean;
      head_sampling_rate: number;
      invocation_logs: boolean;
      persist: boolean;
    };
    redact_query_string: boolean;
    traces: {
      destinations: Array<string>;
      enabled: boolean;
      head_sampling_rate: number;
      persist: boolean;
      propagation_policy?: worker.WorkerObservabilityTracesPropagationPolicy;
    };
  };
  tail_consumers: Array<{ name: string; service: string }>;
  tags: Array<string>;
  previews_base_config?: {
    cache_options?: { cross_version_cache?: boolean; enabled?: boolean };
    env?: Record<string, { type?: string }>;
    limits?: { cpu_ms?: number; subrequests?: number };
    logpush?: boolean;
    observability?: {
      enabled?: boolean;
      head_sampling_rate?: number;
      issues?: { enabled?: boolean };
      logs?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        invocation_logs?: boolean;
        persist?: boolean;
      };
      redact_query_string?: boolean;
      traces?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        persist?: boolean;
        propagation_policy?: worker.WorkerPreviewsBaseConfigObservabilityTracesPropagationPolicy;
      };
    };
    placement?: {
      mode?: worker.WorkerPreviewsBaseConfigPlacementMode;
      region?: string;
      hostname?: string;
      host?: string;
      target?: Array<{ region?: string; hostname?: string; host?: string }>;
    };
    tail_consumers?: Array<{ name?: string }>;
  };
  references: {
    dispatch_namespace_outbounds: Array<{
      namespace_id: string;
      namespace_name: string;
      worker_id: string;
      worker_name: string;
    }>;
    domains: Array<{
      certificate_id: string;
      hostname: string;
      id: string;
      zone_id: string;
      zone_name: string;
    }>;
    durable_objects: Array<{
      namespace_id: string;
      namespace_name: string;
      worker_id: string;
      worker_name: string;
    }>;
    queues: Array<{
      queue_consumer_id: string;
      queue_id: string;
      queue_name: string;
    }>;
    workers: Array<{ id: string; name: string }>;
  };
  created_on: string;
  updated_on: string;
  deployed_on: string;
};

/** The input of the method `replaceWorker`. */
export type ReplaceWorkerInput = {
  account_id: string;
  worker_id: string;
  name: string;
  subdomain?: { enabled?: boolean; previews_enabled?: boolean };
  logpush?: boolean;
  observability?: {
    enabled?: boolean;
    head_sampling_rate?: number;
    issues?: { enabled?: boolean };
    logs?: {
      destinations?: Array<string>;
      enabled?: boolean;
      head_sampling_rate?: number;
      invocation_logs?: boolean;
      persist?: boolean;
    };
    redact_query_string?: boolean;
    traces?: {
      destinations?: Array<string>;
      enabled?: boolean;
      head_sampling_rate?: number;
      persist?: boolean;
      propagation_policy?: worker.WorkerObservabilityTracesPropagationPolicy;
    };
  };
  tail_consumers?: Array<{ name: string }>;
  tags?: Array<string>;
  previews_base_config?: {
    cache_options?: { cross_version_cache?: boolean; enabled?: boolean };
    env?: Record<string, { type?: string }>;
    limits?: { cpu_ms?: number; subrequests?: number };
    logpush?: boolean;
    observability?: {
      enabled?: boolean;
      head_sampling_rate?: number;
      issues?: { enabled?: boolean };
      logs?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        invocation_logs?: boolean;
        persist?: boolean;
      };
      redact_query_string?: boolean;
      traces?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        persist?: boolean;
        propagation_policy?: worker.WorkerPreviewsBaseConfigObservabilityTracesPropagationPolicy;
      };
    };
    placement?: {
      mode?: worker.WorkerPreviewsBaseConfigPlacementMode;
      region?: string;
      hostname?: string;
      host?: string;
      target?: Array<{ region?: string; hostname?: string; host?: string }>;
    };
    tail_consumers?: Array<{ name?: string }>;
  };
};

/** What the method `replaceWorker` returns. */
export type ReplaceWorkerOutput = {
  id: string;
  name: string;
  subdomain: {
    enabled: boolean;
    preview_url_suffix?: string;
    previews_enabled: boolean;
    url?: string;
  };
  logpush: boolean;
  observability: {
    enabled: boolean;
    head_sampling_rate: number;
    issues?: { enabled?: boolean };
    logs: {
      destinations: Array<string>;
      enabled: boolean;
      head_sampling_rate: number;
      invocation_logs: boolean;
      persist: boolean;
    };
    redact_query_string: boolean;
    traces: {
      destinations: Array<string>;
      enabled: boolean;
      head_sampling_rate: number;
      persist: boolean;
      propagation_policy?: worker.WorkerObservabilityTracesPropagationPolicy;
    };
  };
  tail_consumers: Array<{ name: string; service: string }>;
  tags: Array<string>;
  previews_base_config?: {
    cache_options?: { cross_version_cache?: boolean; enabled?: boolean };
    env?: Record<string, {}>;
    limits?: { cpu_ms?: number; subrequests?: number };
    logpush?: boolean;
    observability?: {
      enabled?: boolean;
      head_sampling_rate?: number;
      issues?: { enabled?: boolean };
      logs?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        invocation_logs?: boolean;
        persist?: boolean;
      };
      redact_query_string?: boolean;
      traces?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        persist?: boolean;
        propagation_policy?: worker.WorkerPreviewsBaseConfigObservabilityTracesPropagationPolicy;
      };
    };
    placement?: {
      mode?: worker.WorkerPreviewsBaseConfigPlacementMode;
      region?: string;
      hostname?: string;
      host?: string;
      target?: Array<{ region?: string; hostname?: string; host?: string }>;
    };
    tail_consumers?: Array<{ name?: string }>;
  };
  references: {
    dispatch_namespace_outbounds: Array<{
      namespace_id: string;
      namespace_name: string;
      worker_id: string;
      worker_name: string;
    }>;
    domains: Array<{
      certificate_id: string;
      hostname: string;
      id: string;
      zone_id: string;
      zone_name: string;
    }>;
    durable_objects: Array<{
      namespace_id: string;
      namespace_name: string;
      worker_id: string;
      worker_name: string;
    }>;
    queues: Array<{
      queue_consumer_id: string;
      queue_id: string;
      queue_name: string;
    }>;
    workers: Array<{ id: string; name: string }>;
  };
  created_on: string;
  updated_on: string;
  deployed_on: string;
};

/** The input of the method `editWorker`. */
export type EditWorkerInput = {
  account_id: string;
  worker_id: string;
  name?: string;
  subdomain?: { enabled?: boolean; previews_enabled?: boolean };
  logpush?: boolean;
  observability?: {
    enabled?: boolean;
    head_sampling_rate?: number;
    issues?: { enabled?: boolean };
    logs?: {
      destinations?: Array<string>;
      enabled?: boolean;
      head_sampling_rate?: number;
      invocation_logs?: boolean;
      persist?: boolean;
    };
    redact_query_string?: boolean;
    traces?: {
      destinations?: Array<string>;
      enabled?: boolean;
      head_sampling_rate?: number;
      persist?: boolean;
      propagation_policy?: worker.WorkerObservabilityTracesPropagationPolicy;
    };
  };
  tail_consumers?: Array<{ name: string }>;
  tags?: Array<string>;
  previews_base_config?: {
    cache_options?: { cross_version_cache?: boolean; enabled?: boolean };
    env?: Record<string, { type?: string }>;
    limits?: { cpu_ms?: number; subrequests?: number };
    logpush?: boolean;
    observability?: {
      enabled?: boolean;
      head_sampling_rate?: number;
      issues?: { enabled?: boolean };
      logs?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        invocation_logs?: boolean;
        persist?: boolean;
      };
      redact_query_string?: boolean;
      traces?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        persist?: boolean;
        propagation_policy?: worker.WorkerPreviewsBaseConfigObservabilityTracesPropagationPolicy;
      };
    };
    placement?: {
      mode?: worker.WorkerPreviewsBaseConfigPlacementMode;
      region?: string;
      hostname?: string;
      host?: string;
      target?: Array<{ region?: string; hostname?: string; host?: string }>;
    };
    tail_consumers?: Array<{ name?: string }>;
  };
};

/** What the method `editWorker` returns. */
export type EditWorkerOutput = {
  id: string;
  name: string;
  subdomain: {
    enabled: boolean;
    preview_url_suffix?: string;
    previews_enabled: boolean;
    url?: string;
  };
  logpush: boolean;
  observability: {
    enabled: boolean;
    head_sampling_rate: number;
    issues?: { enabled?: boolean };
    logs: {
      destinations: Array<string>;
      enabled: boolean;
      head_sampling_rate: number;
      invocation_logs: boolean;
      persist: boolean;
    };
    redact_query_string: boolean;
    traces: {
      destinations: Array<string>;
      enabled: boolean;
      head_sampling_rate: number;
      persist: boolean;
      propagation_policy?: worker.WorkerObservabilityTracesPropagationPolicy;
    };
  };
  tail_consumers: Array<{ name: string; service: string }>;
  tags: Array<string>;
  previews_base_config?: {
    cache_options?: { cross_version_cache?: boolean; enabled?: boolean };
    env?: Record<string, {}>;
    limits?: { cpu_ms?: number; subrequests?: number };
    logpush?: boolean;
    observability?: {
      enabled?: boolean;
      head_sampling_rate?: number;
      issues?: { enabled?: boolean };
      logs?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        invocation_logs?: boolean;
        persist?: boolean;
      };
      redact_query_string?: boolean;
      traces?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        persist?: boolean;
        propagation_policy?: worker.WorkerPreviewsBaseConfigObservabilityTracesPropagationPolicy;
      };
    };
    placement?: {
      mode?: worker.WorkerPreviewsBaseConfigPlacementMode;
      region?: string;
      hostname?: string;
      host?: string;
      target?: Array<{ region?: string; hostname?: string; host?: string }>;
    };
    tail_consumers?: Array<{ name?: string }>;
  };
  references: {
    dispatch_namespace_outbounds: Array<{
      namespace_id: string;
      namespace_name: string;
      worker_id: string;
      worker_name: string;
    }>;
    domains: Array<{
      certificate_id: string;
      hostname: string;
      id: string;
      zone_id: string;
      zone_name: string;
    }>;
    durable_objects: Array<{
      namespace_id: string;
      namespace_name: string;
      worker_id: string;
      worker_name: string;
    }>;
    queues: Array<{
      queue_consumer_id: string;
      queue_id: string;
      queue_name: string;
    }>;
    workers: Array<{ id: string; name: string }>;
  };
  created_on: string;
  updated_on: string;
  deployed_on: string;
};

/** The input of the method `deleteWorker`. */
export type DeleteWorkerInput = {
  account_id: string;
  worker_id: string;
  force?: boolean;
};

/** What the method `deleteWorker` returns. */
export type DeleteWorkerOutput = unknown;

/** The input of the method `listWorkers`. */
export type ListWorkersInput = {
  account_id: string;
  page?: number;
  per_page?: number;
  order_by?: "deployed_on" | "updated_on" | "created_on" | "name";
  order?: "asc" | "desc";
};

/** What the method `listWorkers` returns. */
export type ListWorkersOutput = {
  result: Array<{
    id: string;
    name: string;
    subdomain: {
      enabled: boolean;
      preview_url_suffix?: string;
      previews_enabled: boolean;
      url?: string;
    };
    logpush: boolean;
    observability: {
      enabled: boolean;
      head_sampling_rate: number;
      issues?: { enabled?: boolean };
      logs: {
        destinations: Array<string>;
        enabled: boolean;
        head_sampling_rate: number;
        invocation_logs: boolean;
        persist: boolean;
      };
      redact_query_string: boolean;
      traces: {
        destinations: Array<string>;
        enabled: boolean;
        head_sampling_rate: number;
        persist: boolean;
        propagation_policy?: worker.WorkerObservabilityTracesPropagationPolicy;
      };
    };
    tail_consumers: Array<{ name: string; service: string }>;
    tags: Array<string>;
    previews_base_config?: {
      cache_options?: { cross_version_cache?: boolean; enabled?: boolean };
      env?: Record<string, { type?: string }>;
      limits?: { cpu_ms?: number; subrequests?: number };
      logpush?: boolean;
      observability?: {
        enabled?: boolean;
        head_sampling_rate?: number;
        issues?: { enabled?: boolean };
        logs?: {
          destinations?: Array<string>;
          enabled?: boolean;
          head_sampling_rate?: number;
          invocation_logs?: boolean;
          persist?: boolean;
        };
        redact_query_string?: boolean;
        traces?: {
          destinations?: Array<string>;
          enabled?: boolean;
          head_sampling_rate?: number;
          persist?: boolean;
          propagation_policy?: worker.WorkerPreviewsBaseConfigObservabilityTracesPropagationPolicy;
        };
      };
      placement?: {
        mode?: worker.WorkerPreviewsBaseConfigPlacementMode;
        region?: string;
        hostname?: string;
        host?: string;
        target?: Array<{ region?: string; hostname?: string; host?: string }>;
      };
      tail_consumers?: Array<{ name?: string }>;
    };
    references: {
      dispatch_namespace_outbounds: Array<{
        namespace_id: string;
        namespace_name: string;
        worker_id: string;
        worker_name: string;
      }>;
      domains: Array<{
        certificate_id: string;
        hostname: string;
        id: string;
        zone_id: string;
        zone_name: string;
      }>;
      durable_objects: Array<{
        namespace_id: string;
        namespace_name: string;
        worker_id: string;
        worker_name: string;
      }>;
      queues: Array<{
        queue_consumer_id: string;
        queue_id: string;
        queue_name: string;
      }>;
      workers: Array<{ id: string; name: string }>;
    };
    created_on: string;
    updated_on: string;
    deployed_on: string;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
  };
};

/** The input of the method `getSchedules`. */
export type GetSchedulesInput = { account_id: string; script_name: string };

/** What the method `getSchedules` returns. */
export type GetSchedulesOutput = {
  schedules: Array<{ cron: string; created_on: string; modified_on: string }>;
};

/** The input of the method `updateSchedules`. */
export type UpdateSchedulesInput = {
  account_id: string;
  script_name: string;
  body: Array<{ cron: string }>;
};

/** What the method `updateSchedules` returns. */
export type UpdateSchedulesOutput = {
  schedules: Array<{ cron: string; created_on: string; modified_on: string }>;
};

/** The input of the method `getAccountSubdomain`. */
export type GetAccountSubdomainInput = { account_id: string };

/** What the method `getAccountSubdomain` returns. */
export type GetAccountSubdomainOutput = { subdomain: string };

/** The input of the method `listTailProducers`. */
export type ListTailProducersInput = {
  account_id: string;
  script_name: string;
};

/** What the method `listTailProducers` returns. */
export type ListTailProducersOutput = Array<{
  tag: string;
  producer: { script: string };
  consumer: { script: string };
  created_on: string;
  updated_on: string;
}>;

/** The input of the method `getScriptReferences`. */
export type GetScriptReferencesInput = {
  account_id: string;
  script_name: string;
};

/** What the method `getScriptReferences` returns. */
export type GetScriptReferencesOutput = {
  services: {
    incoming: Array<{ name: string; service: string; environment: string }>;
    outgoing: Array<{ name: string; service: string; environment: string }>;
    pages_function?: boolean;
  };
  domains: Array<Record<string, unknown>>;
  durable_objects?: Array<{
    name: string;
    service: string;
    environment: string;
    durable_object_namespace_id: string;
    durable_object_namespace_name: string;
  }>;
};

/**
 * A client of Cloudflare Workers. Each method makes one call, as `call` from the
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
export class Workers extends CloudflareClient {
  /** `POST /accounts/{account_id}/workers/scripts/{script_name}/deployments` */
  readonly createDeployment = method<
    CreateDeploymentInput,
    CreateDeploymentOutput,
    Errors<"createDeployment">
  >(
    this,
    "POST /accounts/{account_id}/workers/scripts/{script_name}/deployments",
    errors.createDeployment,
    (input) => ({
      path: { account_id: input.account_id, script_name: input.script_name },
      query: { force: input.force },
      body: {
        strategy: input.strategy,
        versions: input.versions,
        annotations: input.annotations,
        code_update_strategy: input.code_update_strategy,
      },
    }),
  );

  /** `GET /accounts/{account_id}/workers/scripts/{script_name}/deployments` */
  readonly listDeployments = pagedMethod<
    ListDeploymentsInput,
    ListDeploymentsOutput,
    Errors<"listDeployments">
  >(
    this,
    "GET /accounts/{account_id}/workers/scripts/{script_name}/deployments",
    errors.listDeployments,
    (input) => ({
      path: { account_id: input.account_id, script_name: input.script_name },
      query: {
        since: input.since,
        until: input.until,
        page: input.page,
        per_page: input.per_page,
      },
    }),
  );

  /** `GET /accounts/{account_id}/workers/scripts/{script_name}/deployments/{deployment_id}` */
  readonly getDeployment = method<
    GetDeploymentInput,
    GetDeploymentOutput,
    Errors<"getDeployment">
  >(
    this,
    "GET /accounts/{account_id}/workers/scripts/{script_name}/deployments/{deployment_id}",
    errors.getDeployment,
    (input) => ({
      path: {
        account_id: input.account_id,
        script_name: input.script_name,
        deployment_id: input.deployment_id,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/workers/scripts/{script_name}/deployments/{deployment_id}` */
  readonly deleteDeployment = method<
    DeleteDeploymentInput,
    DeleteDeploymentOutput,
    Errors<"deleteDeployment">
  >(
    this,
    "DELETE /accounts/{account_id}/workers/scripts/{script_name}/deployments/{deployment_id}",
    errors.deleteDeployment,
    (input) => ({
      path: {
        account_id: input.account_id,
        script_name: input.script_name,
        deployment_id: input.deployment_id,
      },
    }),
  );

  /** `POST /accounts/{account_id}/workers/workers/{worker_id}/versions` */
  readonly createVersion = method<
    CreateVersionInput,
    CreateVersionOutput,
    Errors<"createVersion">
  >(
    this,
    "POST /accounts/{account_id}/workers/workers/{worker_id}/versions",
    errors.createVersion,
    (input) => ({
      path: { account_id: input.account_id, worker_id: input.worker_id },
      query: { deploy: input.deploy },
      body: {
        annotations: input.annotations,
        compatibility_date: input.compatibility_date,
        compatibility_flags: input.compatibility_flags,
        main_module: input.main_module,
        modules: input.modules,
        bindings: input.bindings,
        exports: input.exports,
        containers: input.containers,
        migrations: input.migrations,
        assets: input.assets,
        placement: input.placement,
        limits: input.limits,
        cache_options: input.cache_options,
        package_dependencies: input.package_dependencies,
        env: input.env,
      },
    }),
  );

  /** `PATCH /accounts/{account_id}/workers/workers/{worker_id}/versions/latest` */
  readonly patchLatestVersion = method<
    PatchLatestVersionInput,
    PatchLatestVersionOutput,
    Errors<"patchLatestVersion">
  >(
    this,
    "PATCH /accounts/{account_id}/workers/workers/{worker_id}/versions/latest",
    errors.patchLatestVersion,
    (input) => ({
      path: { account_id: input.account_id, worker_id: input.worker_id },
      query: { deploy: input.deploy },
      body: {
        annotations: input.annotations,
        compatibility_date: input.compatibility_date,
        compatibility_flags: input.compatibility_flags,
        main_module: input.main_module,
        modules: input.modules,
        bindings: input.bindings,
        exports: input.exports,
        containers: input.containers,
        migrations: input.migrations,
        assets: input.assets,
        placement: input.placement,
        limits: input.limits,
        cache_options: input.cache_options,
        package_dependencies: input.package_dependencies,
        env: input.env,
      },
    }),
  );

  /** `GET /accounts/{account_id}/workers/workers/{worker_id}/versions/{version_id}` */
  readonly getVersion = method<
    GetVersionInput,
    GetVersionOutput,
    Errors<"getVersion">
  >(
    this,
    "GET /accounts/{account_id}/workers/workers/{worker_id}/versions/{version_id}",
    errors.getVersion,
    (input) => ({
      path: {
        account_id: input.account_id,
        worker_id: input.worker_id,
        version_id: input.version_id,
      },
      query: { include: input.include },
    }),
  );

  /** `GET /accounts/{account_id}/workers/workers/{worker_id}/versions/latest` */
  readonly getLatestVersion = method<
    GetLatestVersionInput,
    GetLatestVersionOutput,
    Errors<"getLatestVersion">
  >(
    this,
    "GET /accounts/{account_id}/workers/workers/{worker_id}/versions/latest",
    errors.getLatestVersion,
    (input) => ({
      path: { account_id: input.account_id, worker_id: input.worker_id },
      query: { include: input.include },
    }),
  );

  /** `GET /accounts/{account_id}/workers/workers/{worker_id}/versions` */
  readonly listVersions = pagedMethod<
    ListVersionsInput,
    ListVersionsOutput,
    Errors<"listVersions">
  >(
    this,
    "GET /accounts/{account_id}/workers/workers/{worker_id}/versions",
    errors.listVersions,
    (input) => ({
      path: { account_id: input.account_id, worker_id: input.worker_id },
      query: { page: input.page, per_page: input.per_page },
    }),
  );

  /** `DELETE /accounts/{account_id}/workers/workers/{worker_id}/versions/{version_id}` */
  readonly deleteVersion = method<
    DeleteVersionInput,
    DeleteVersionOutput,
    Errors<"deleteVersion">
  >(
    this,
    "DELETE /accounts/{account_id}/workers/workers/{worker_id}/versions/{version_id}",
    errors.deleteVersion,
    (input) => ({
      path: {
        account_id: input.account_id,
        worker_id: input.worker_id,
        version_id: input.version_id,
      },
    }),
  );

  /** `GET /accounts/{account_id}/workers/scripts/{script_name}/secrets` */
  readonly listScriptSecrets = method<
    ListScriptSecretsInput,
    ListScriptSecretsOutput,
    Errors<"listScriptSecrets">
  >(
    this,
    "GET /accounts/{account_id}/workers/scripts/{script_name}/secrets",
    errors.listScriptSecrets,
    (input) => ({
      path: { account_id: input.account_id, script_name: input.script_name },
    }),
  );

  /** `PATCH /accounts/{account_id}/workers/scripts/{script_name}/settings` */
  readonly editScriptSettings = method<
    EditScriptSettingsInput,
    EditScriptSettingsOutput,
    Errors<"editScriptSettings">
  >(
    this,
    "PATCH /accounts/{account_id}/workers/scripts/{script_name}/settings",
    errors.editScriptSettings,
    (input) => ({
      path: { account_id: input.account_id, script_name: input.script_name },
      part: { settings: input.settings },
    }),
  );

  /** `GET /accounts/{account_id}/workers/durable_objects/namespaces` */
  readonly listDurableObjectNamespaces = pagedMethod<
    ListDurableObjectNamespacesInput,
    ListDurableObjectNamespacesOutput,
    Errors<"listDurableObjectNamespaces">
  >(
    this,
    "GET /accounts/{account_id}/workers/durable_objects/namespaces",
    errors.listDurableObjectNamespaces,
    (input) => ({
      path: { account_id: input.account_id },
      query: { page: input.page, per_page: input.per_page },
    }),
  );

  /** `POST /accounts/{account_id}/workers/workers` */
  readonly createWorker = method<
    CreateWorkerInput,
    CreateWorkerOutput,
    Errors<"createWorker">
  >(
    this,
    "POST /accounts/{account_id}/workers/workers",
    errors.createWorker,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        name: input.name,
        subdomain: input.subdomain,
        logpush: input.logpush,
        observability: input.observability,
        tail_consumers: input.tail_consumers,
        tags: input.tags,
        previews_base_config: input.previews_base_config,
      },
    }),
  );

  /** `GET /accounts/{account_id}/workers/workers/{worker_id}` */
  readonly getWorker = method<
    GetWorkerInput,
    GetWorkerOutput,
    Errors<"getWorker">
  >(
    this,
    "GET /accounts/{account_id}/workers/workers/{worker_id}",
    errors.getWorker,
    (input) => ({
      path: { account_id: input.account_id, worker_id: input.worker_id },
    }),
  );

  /** `PUT /accounts/{account_id}/workers/workers/{worker_id}` */
  readonly replaceWorker = method<
    ReplaceWorkerInput,
    ReplaceWorkerOutput,
    Errors<"replaceWorker">
  >(
    this,
    "PUT /accounts/{account_id}/workers/workers/{worker_id}",
    errors.replaceWorker,
    (input) => ({
      path: { account_id: input.account_id, worker_id: input.worker_id },
      body: {
        name: input.name,
        subdomain: input.subdomain,
        logpush: input.logpush,
        observability: input.observability,
        tail_consumers: input.tail_consumers,
        tags: input.tags,
        previews_base_config: input.previews_base_config,
      },
    }),
  );

  /** `PATCH /accounts/{account_id}/workers/workers/{worker_id}` */
  readonly editWorker = method<
    EditWorkerInput,
    EditWorkerOutput,
    Errors<"editWorker">
  >(
    this,
    "PATCH /accounts/{account_id}/workers/workers/{worker_id}",
    errors.editWorker,
    (input) => ({
      path: { account_id: input.account_id, worker_id: input.worker_id },
      body: {
        name: input.name,
        subdomain: input.subdomain,
        logpush: input.logpush,
        observability: input.observability,
        tail_consumers: input.tail_consumers,
        tags: input.tags,
        previews_base_config: input.previews_base_config,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/workers/workers/{worker_id}` */
  readonly deleteWorker = method<
    DeleteWorkerInput,
    DeleteWorkerOutput,
    Errors<"deleteWorker">
  >(
    this,
    "DELETE /accounts/{account_id}/workers/workers/{worker_id}",
    errors.deleteWorker,
    (input) => ({
      path: { account_id: input.account_id, worker_id: input.worker_id },
      query: { force: input.force },
    }),
  );

  /** `GET /accounts/{account_id}/workers/workers` */
  readonly listWorkers = pagedMethod<
    ListWorkersInput,
    ListWorkersOutput,
    Errors<"listWorkers">
  >(
    this,
    "GET /accounts/{account_id}/workers/workers",
    errors.listWorkers,
    (input) => ({
      path: { account_id: input.account_id },
      query: {
        page: input.page,
        per_page: input.per_page,
        order_by: input.order_by,
        order: input.order,
      },
    }),
  );

  /** `GET /accounts/{account_id}/workers/scripts/{script_name}/schedules` */
  readonly getSchedules = method<
    GetSchedulesInput,
    GetSchedulesOutput,
    Errors<"getSchedules">
  >(
    this,
    "GET /accounts/{account_id}/workers/scripts/{script_name}/schedules",
    errors.getSchedules,
    (input) => ({
      path: { account_id: input.account_id, script_name: input.script_name },
    }),
  );

  /** `PUT /accounts/{account_id}/workers/scripts/{script_name}/schedules` */
  readonly updateSchedules = method<
    UpdateSchedulesInput,
    UpdateSchedulesOutput,
    Errors<"updateSchedules">
  >(
    this,
    "PUT /accounts/{account_id}/workers/scripts/{script_name}/schedules",
    errors.updateSchedules,
    (input) => ({
      path: { account_id: input.account_id, script_name: input.script_name },
      body: input.body,
    }),
  );

  /** `GET /accounts/{account_id}/workers/subdomain` */
  readonly getAccountSubdomain = method<
    GetAccountSubdomainInput,
    GetAccountSubdomainOutput,
    Errors<"getAccountSubdomain">
  >(
    this,
    "GET /accounts/{account_id}/workers/subdomain",
    errors.getAccountSubdomain,
    (input) => ({ path: { account_id: input.account_id } }),
  );

  /** `GET /accounts/{account_id}/workers/tails/by-consumer/{script_name}` */
  readonly listTailProducers = method<
    ListTailProducersInput,
    ListTailProducersOutput,
    Errors<"listTailProducers">
  >(
    this,
    "GET /accounts/{account_id}/workers/tails/by-consumer/{script_name}",
    errors.listTailProducers,
    (input) => ({
      path: { account_id: input.account_id, script_name: input.script_name },
    }),
  );

  /** `GET /accounts/{account_id}/workers/scripts/{script_name}/references` */
  readonly getScriptReferences = method<
    GetScriptReferencesInput,
    GetScriptReferencesOutput,
    Errors<"getScriptReferences">
  >(
    this,
    "GET /accounts/{account_id}/workers/scripts/{script_name}/references",
    errors.getScriptReferences,
    (input) => ({
      path: { account_id: input.account_id, script_name: input.script_name },
    }),
  );
}
