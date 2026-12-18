// Generated from the blueprints of cloudflare/workers-builds by `pok generate`. Do not edit.

import type { ErrorEntry } from "@notation/blueprints-core";
import { CloudflareClient, method, pagedMethod } from "./client.ts";
import type * as build from "./workers-builds/build.ts";
import type * as repoConnection from "./workers-builds/repo-connection.ts";
import type * as workerBuildConfig from "./workers-builds/worker-build-config.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  createBuildToken: [
    {
      kind: "invalid input",
      code: "12002",
      status: 400,
      message: "Invalid request body",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  listBuildTokens: [
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  deleteBuildToken: [
    {
      kind: "invalid input",
      code: "12003",
      status: 400,
      message: "Invalid path parameter",
    },
    {
      kind: "not found",
      code: "12012",
      status: 404,
      message: "No build token associated with that uuid",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  createTriggerBuild: [
    {
      kind: "invalid input",
      code: "12002",
      status: 400,
      message: "Invalid request body",
    },
    {
      kind: "not found",
      code: "12019",
      status: 404,
      message:
        "No trigger associated with that uuid was found for this account",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
  ],
  createBuild: [
    {
      kind: "invalid input",
      code: "12002",
      status: 400,
      message: "Invalid request body",
    },
    {
      kind: "not found",
      code: "12011",
      status: 404,
      message: "No build associated with that uuid was found for this account",
    },
    {
      kind: "not found",
      code: "12040",
      status: 404,
      message:
        "No build configuration associated with that script tag was found for this account",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
  ],
  createPreviewBuild: [
    {
      kind: "invalid input",
      code: "12002",
      status: 400,
      message: "Invalid request body",
    },
    {
      kind: "not found",
      code: "12043",
      status: 404,
      message: "No preview associated with that id was found for this Worker",
    },
    {
      kind: "not found",
      code: "12040",
      status: 404,
      message:
        "No build configuration associated with that script tag was found for this account",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
  ],
  retryBuild: [
    {
      kind: "not found",
      code: "12011",
      status: 404,
      message: "No build associated with that uuid was found for this account",
    },
    {
      kind: "invalid input",
      code: "12027",
      status: 400,
      message: "Cannot retry a build that is still running",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
  ],
  getBuild: [
    {
      kind: "not found",
      code: "12011",
      status: 404,
      message: "No build associated with that uuid was found for this account",
    },
    { kind: "permission", code: "12004", status: 403, message: "Forbidden" },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
  ],
  listBuilds: [
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
  ],
  listPreviewBuilds: [
    {
      kind: "not found",
      code: "12043",
      status: 404,
      message: "No preview associated with that id was found for this Worker",
    },
    {
      kind: "not found",
      code: "12040",
      status: 404,
      message:
        "No build configuration associated with that script tag was found for this account",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
  ],
  getBuildsByVersion: [
    {
      kind: "invalid input",
      code: "12013",
      status: 400,
      message: "Invalid query parameter",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
  ],
  getLatestBuilds: [
    {
      kind: "invalid input",
      code: "12013",
      status: 400,
      message: "Invalid query parameter",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
  ],
  cancelBuild: [
    {
      kind: "not found",
      code: "12011",
      status: 404,
      message: "No build associated with that uuid was found for this account",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
  ],
  getBuildLogs: [
    {
      kind: "not found",
      code: "12011",
      status: 404,
      message: "No build associated with that uuid was found for this account",
    },
    { kind: "permission", code: "12004", status: 403, message: "Forbidden" },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
  ],
  createDeployHook: [
    {
      kind: "invalid input",
      code: "12002",
      status: 400,
      message: "Invalid request body",
    },
    {
      kind: "already exists",
      code: "12049",
      status: 409,
      message:
        "A deploy hook with that name already exists for this Worker. Choose a different name.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "12050",
      status: 404,
      message:
        "No build configuration exists for this Worker. Set up a build configuration before creating deploy hooks.",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  listDeployHooks: [
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  getDeployHook: [
    { kind: "not found", code: "12000", status: 404, message: "Not found" },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  updateDeployHook: [
    {
      kind: "invalid input",
      code: "12002",
      status: 400,
      message: "Invalid request body",
    },
    {
      kind: "already exists",
      code: "12049",
      status: 409,
      message:
        "A deploy hook with that name already exists for this Worker. Choose a different name.",
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "12000", status: 404, message: "Not found" },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  deleteDeployHook: [
    { kind: "not found", code: "12000", status: 404, message: "Not found" },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  triggerDeployHook: [
    {
      kind: "invalid input",
      code: "12003",
      status: 400,
      message: "Invalid path parameter",
    },
    { kind: "not found", code: "12000", status: 404, message: "Not found" },
    {
      kind: "not found",
      code: "12050",
      status: 404,
      message:
        "No build configuration exists for this Worker. Set up a build configuration before creating deploy hooks.",
    },
    { kind: "retry", status: 429 },
  ],
  upsertEnvironmentVariables: [
    {
      kind: "invalid input",
      code: "12002",
      status: 400,
      message: "Invalid request body",
    },
    {
      kind: "invalid input",
      code: "12036",
      status: 400,
      message:
        "Individual environment variable values cannot exceed: 5000 bytes",
    },
    {
      kind: "invalid input",
      code: "12037",
      status: 400,
      message:
        "Too many environment variables. Maximum of 64 user environment variables allowed",
    },
    {
      kind: "not found",
      code: "12019",
      status: 404,
      message:
        "No trigger associated with that uuid was found for this account",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  listEnvironmentVariables: [
    {
      kind: "not found",
      code: "12019",
      status: 404,
      message:
        "No trigger associated with that uuid was found for this account",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  deleteEnvironmentVariable: [
    {
      kind: "not found",
      code: "12021",
      status: 404,
      message:
        "Deleting environment variable failed as no environment variable was found to delete by that key",
    },
    {
      kind: "not found",
      code: "12019",
      status: 404,
      message:
        "No trigger associated with that uuid was found for this account",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  listPreviews: [
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  getPreview: [
    {
      kind: "not found",
      code: "12043",
      status: 404,
      message: "No preview associated with that id was found for this Worker",
    },
    {
      kind: "not found",
      code: "12040",
      status: 404,
      message:
        "No build configuration associated with that script tag was found for this account",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  updatePreview: [
    {
      kind: "not found",
      code: "12043",
      status: 404,
      message: "No preview associated with that id was found for this Worker",
    },
    {
      kind: "not found",
      code: "12040",
      status: 404,
      message:
        "No build configuration associated with that script tag was found for this account",
    },
    {
      kind: "already exists",
      code: "12061",
      status: 409,
      message:
        "Another preview for this Worker is already tracking that branch",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12002",
      status: 400,
      message: "Invalid request body",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  upsertRepoConnection: [
    {
      kind: "invalid input",
      code: "12065",
      status: 400,
      message: "The Cloudflare Artifacts repository configuration is invalid",
    },
    { kind: "not found", code: "8000008", status: 404 },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  deleteRepoConnection: [
    {
      kind: "not found",
      code: "12022",
      status: 404,
      message:
        "No repo connection associated with that uuid was found for this account",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  getConfigAutofill: [
    { kind: "not found", code: "8000008", status: 404 },
    {
      kind: "not found",
      code: "12064",
      status: 404,
      message:
        "The Cloudflare Artifacts repository was not found or is not accessible",
    },
    { kind: "not found", code: "12000", status: 404, message: "Not found" },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  createTrigger: [
    {
      kind: "invalid input",
      code: "12002",
      status: 400,
      message: "Invalid request body",
    },
    {
      kind: "already exists",
      code: "12042",
      status: 409,
      message: "A trigger already exists for this configuration",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "12012",
      status: 404,
      message: "No build token associated with that uuid",
    },
    {
      kind: "not found",
      code: "12011",
      status: 404,
      message: "No build associated with that uuid was found for this account",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  updateTrigger: [
    {
      kind: "invalid input",
      code: "12002",
      status: 400,
      message: "Invalid request body",
    },
    {
      kind: "not found",
      code: "12019",
      status: 404,
      message:
        "No trigger associated with that uuid was found for this account",
    },
    {
      kind: "not found",
      code: "12014",
      status: 404,
      message: "No build token associated with that uuid",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  deleteTrigger: [
    {
      kind: "not found",
      code: "12019",
      status: 404,
      message:
        "No trigger associated with that uuid was found for this account",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  listTriggers: [
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  purgeTriggerBuildCache: [
    {
      kind: "not found",
      code: "12019",
      status: 404,
      message:
        "No trigger associated with that uuid was found for this account",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  createWorkerBuildConfig: [
    {
      kind: "invalid input",
      code: "12002",
      status: 400,
      message: "Invalid request body",
    },
    { kind: "invalid input", code: "12002", status: 400 },
    {
      kind: "already exists",
      code: "12041",
      status: 409,
      message: "A build configuration already exists for this Worker",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "12062",
      status: 401,
      message:
        "The Workers Builds token cannot authenticate with Cloudflare Artifacts",
    },
    {
      kind: "not found",
      code: "12012",
      status: 404,
      message: "No build token associated with that uuid",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  getWorkerBuildConfig: [
    {
      kind: "not found",
      code: "12040",
      status: 404,
      message:
        "No build configuration associated with that script tag was found for this account",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  updateWorkerBuildConfig: [
    {
      kind: "invalid input",
      code: "12002",
      status: 400,
      message: "Invalid request body",
    },
    { kind: "invalid input", code: "12002", status: 400 },
    {
      kind: "invalid input",
      code: "12037",
      status: 400,
      message:
        "Too many environment variables. Maximum of 64 user environment variables allowed",
    },
    {
      kind: "invalid input",
      code: "12059",
      status: 400,
      message:
        "Cannot enable previews before preview settings exist. Send previews_base_config in the same request.",
    },
    {
      kind: "not found",
      code: "12040",
      status: 404,
      message:
        "No build configuration associated with that script tag was found for this account",
    },
    {
      kind: "not found",
      code: "12014",
      status: 404,
      message: "No build token associated with that uuid",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  deleteWorkerBuildConfig: [
    {
      kind: "not found",
      code: "12040",
      status: 404,
      message:
        "No build configuration associated with that script tag was found for this account",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  migrateWorkerToPreviews: [
    {
      kind: "not found",
      code: "12040",
      status: 404,
      message:
        "No build configuration associated with that script tag was found for this account",
    },
    {
      kind: "invalid input",
      code: "12046",
      status: 400,
      message: "No non-production trigger found to migrate",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  purgeWorkerBuildCache: [
    {
      kind: "not found",
      code: "12040",
      status: 404,
      message:
        "No build configuration associated with that script tag was found for this account",
    },
    {
      kind: "permission",
      code: "12006",
      status: 401,
      message: "Invalid token",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createBuildToken`. */
export type CreateBuildTokenInput = {
  account_id: string;
  build_token_name: string;
  build_token_secret?: string;
  cloudflare_token_id?: string;
};

/** What the method `createBuildToken` returns. */
export type CreateBuildTokenOutput = {
  build_token_uuid: string;
  build_token_name: string;
  cloudflare_token_id?: string;
  owner_type: string;
};

/** The input of the method `listBuildTokens`. */
export type ListBuildTokensInput = {
  account_id: string;
  page?: number;
  per_page?: number;
};

/** What the method `listBuildTokens` returns. */
export type ListBuildTokensOutput = {
  result: Array<{
    build_token_uuid: string;
    build_token_name: string;
    cloudflare_token_id?: string;
    owner_type: string;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
    next_page: boolean;
  };
};

/** The input of the method `deleteBuildToken`. */
export type DeleteBuildTokenInput = {
  account_id: string;
  build_token_uuid: string;
};

/** What the method `deleteBuildToken` returns. */
export type DeleteBuildTokenOutput = string;

/** The input of the method `createTriggerBuild`. */
export type CreateTriggerBuildInput =
  | {
      account_id: string;
      trigger_uuid: string;
      branch: string;
      commit_hash?: string;
      seed_repo?: Record<string, unknown>;
    }
  | {
      account_id: string;
      trigger_uuid: string;
      branch?: string;
      commit_hash: string;
      seed_repo?: Record<string, unknown>;
    };

/** What the method `createTriggerBuild` returns. */
export type CreateTriggerBuildOutput = {
  build_uuid: string;
  status: build.BuildStatus;
  build_outcome: build.BuildOutcome | null;
  created_on: string;
  initializing_on: string | null;
  running_on: string | null;
  stopped_on: string | null;
  modified_on: string;
  trigger: {
    trigger_uuid: string;
    external_script_id: string;
    trigger_name: string;
    build_token_name: string;
    build_command: string;
    deploy_command: string;
    root_directory: string;
    branch_includes: Array<string>;
    branch_excludes: Array<string>;
    path_includes: Array<string>;
    path_excludes: Array<string>;
    build_caching_enabled: boolean;
    created_on: string;
    modified_on: string;
    deleted_on: string | null;
    repo_connection: {
      repo_connection_uuid: string;
      provider_type: string;
      provider_account_id: string;
      provider_account_name: string;
      repo_id: string;
      repo_name: string;
      grant_id: string | null;
      created_on: string;
      modified_on: string;
      deleted_on: string | null;
    };
  };
  build_trigger_metadata: {
    build_trigger_source: build.BuildTriggerMetadataBuildTriggerSource;
    branch: string;
    commit_hash: string;
    commit_message: string;
    author: string;
    build_command: string;
    deploy_command: string;
    root_directory: string;
    build_token_uuid: string;
    build_token_name: string;
    environment_variables: Record<string, unknown>;
    repo_name: string;
    provider_account_name: string;
    provider_type: string;
  };
  pull_request: {
    pull_request_url: string;
    created_on: string;
    closed_on: string;
  } | null;
  deploy_hook: { deploy_hook_name: string } | null;
};

/** The input of the method `createBuild`. */
export type CreateBuildInput =
  | {
      account_id: string;
      external_script_id: string;
      branch: string;
      commit_hash?: string;
      seed_repo?: Record<string, unknown>;
    }
  | {
      account_id: string;
      external_script_id: string;
      branch?: string;
      commit_hash: string;
      seed_repo?: Record<string, unknown>;
    };

/** What the method `createBuild` returns. */
export type CreateBuildOutput = {
  build_uuid: string;
  status: build.BuildStatus;
  build_outcome: build.BuildOutcome | null;
  created_on: string;
  initializing_on: string | null;
  running_on: string | null;
  stopped_on: string | null;
  modified_on: string;
  trigger: {
    trigger_uuid: string;
    external_script_id: string;
    trigger_name: string;
    build_token_name: string;
    build_command: string;
    deploy_command: string;
    root_directory: string;
    branch_includes: Array<string>;
    branch_excludes: Array<string>;
    path_includes: Array<string>;
    path_excludes: Array<string>;
    build_caching_enabled: boolean;
    created_on: string;
    modified_on: string;
    deleted_on: string | null;
    repo_connection: {
      repo_connection_uuid: string;
      provider_type: string;
      provider_account_id: string;
      provider_account_name: string;
      repo_id: string;
      repo_name: string;
      grant_id: string | null;
      created_on: string;
      modified_on: string;
      deleted_on: string | null;
    };
  };
  build_trigger_metadata: {
    build_trigger_source: build.BuildTriggerMetadataBuildTriggerSource;
    branch: string;
    commit_hash: string;
    commit_message: string;
    author: string;
    build_command: string;
    deploy_command: string;
    root_directory: string;
    build_token_uuid: string;
    build_token_name: string;
    environment_variables: Record<string, unknown>;
    repo_name: string;
    provider_account_name: string;
    provider_type: string;
  };
  pull_request: {
    pull_request_url: string;
    created_on: string;
    closed_on: string;
  } | null;
  deploy_hook: { deploy_hook_name: string } | null;
};

/** The input of the method `createPreviewBuild`. */
export type CreatePreviewBuildInput =
  | {
      account_id: string;
      script_tag: string;
      preview_id: string;
      branch: string;
      commit_hash?: string;
      seed_repo?: Record<string, unknown>;
    }
  | {
      account_id: string;
      script_tag: string;
      preview_id: string;
      branch?: string;
      commit_hash: string;
      seed_repo?: Record<string, unknown>;
    };

/** What the method `createPreviewBuild` returns. */
export type CreatePreviewBuildOutput = {
  build_uuid: string;
  status: build.BuildStatus;
  build_outcome: build.BuildOutcome | null;
  created_on: string;
  initializing_on: string | null;
  running_on: string | null;
  stopped_on: string | null;
  modified_on: string;
  trigger: {
    trigger_uuid: string;
    external_script_id: string;
    trigger_name: string;
    build_token_name: string;
    build_command: string;
    deploy_command: string;
    root_directory: string;
    branch_includes: Array<string>;
    branch_excludes: Array<string>;
    path_includes: Array<string>;
    path_excludes: Array<string>;
    build_caching_enabled: boolean;
    created_on: string;
    modified_on: string;
    deleted_on: string | null;
    repo_connection: {
      repo_connection_uuid: string;
      provider_type: string;
      provider_account_id: string;
      provider_account_name: string;
      repo_id: string;
      repo_name: string;
      grant_id: string | null;
      created_on: string;
      modified_on: string;
      deleted_on: string | null;
    };
  };
  build_trigger_metadata: {
    build_trigger_source: build.BuildTriggerMetadataBuildTriggerSource;
    branch: string;
    commit_hash: string;
    commit_message: string;
    author: string;
    build_command: string;
    deploy_command: string;
    root_directory: string;
    build_token_uuid: string;
    build_token_name: string;
    environment_variables: Record<string, unknown>;
    repo_name: string;
    provider_account_name: string;
    provider_type: string;
  };
  pull_request: {
    pull_request_url: string;
    created_on: string;
    closed_on: string;
  } | null;
  deploy_hook: { deploy_hook_name: string } | null;
};

/** The input of the method `retryBuild`. */
export type RetryBuildInput = {
  account_id: string;
  script_tag: string;
  build_uuid: string;
};

/** What the method `retryBuild` returns. */
export type RetryBuildOutput = {
  build_uuid: string;
  status: build.BuildStatus;
  build_outcome: build.BuildOutcome | null;
  created_on: string;
  initializing_on: string | null;
  running_on: string | null;
  stopped_on: string | null;
  modified_on: string;
  trigger: {
    trigger_uuid: string;
    external_script_id: string;
    trigger_name: string;
    build_token_name: string;
    build_command: string;
    deploy_command: string;
    root_directory: string;
    branch_includes: Array<string>;
    branch_excludes: Array<string>;
    path_includes: Array<string>;
    path_excludes: Array<string>;
    build_caching_enabled: boolean;
    created_on: string;
    modified_on: string;
    deleted_on: string | null;
    repo_connection: {
      repo_connection_uuid: string;
      provider_type: string;
      provider_account_id: string;
      provider_account_name: string;
      repo_id: string;
      repo_name: string;
      grant_id: string | null;
      created_on: string;
      modified_on: string;
      deleted_on: string | null;
    };
  };
  build_trigger_metadata: {
    build_trigger_source: build.BuildTriggerMetadataBuildTriggerSource;
    branch: string;
    commit_hash: string;
    commit_message: string;
    author: string;
    build_command: string;
    deploy_command: string;
    root_directory: string;
    build_token_uuid: string;
    build_token_name: string;
    environment_variables: Record<string, unknown>;
    repo_name: string;
    provider_account_name: string;
    provider_type: string;
  };
  pull_request: {
    pull_request_url: string;
    created_on: string;
    closed_on: string;
  } | null;
  deploy_hook: { deploy_hook_name: string } | null;
};

/** The input of the method `getBuild`. */
export type GetBuildInput = { account_id: string; build_uuid: string };

/** What the method `getBuild` returns. */
export type GetBuildOutput = {
  build_uuid: string;
  status: build.BuildStatus;
  build_outcome: build.BuildOutcome | null;
  created_on: string;
  initializing_on: string | null;
  running_on: string | null;
  stopped_on: string | null;
  modified_on: string;
  trigger: {
    trigger_uuid: string;
    external_script_id: string;
    trigger_name: string;
    build_token_name: string;
    build_command: string;
    deploy_command: string;
    root_directory: string;
    branch_includes: Array<string>;
    branch_excludes: Array<string>;
    path_includes: Array<string>;
    path_excludes: Array<string>;
    build_caching_enabled: boolean;
    created_on: string;
    modified_on: string;
    deleted_on: string | null;
    repo_connection: {
      repo_connection_uuid: string;
      provider_type: string;
      provider_account_id: string;
      provider_account_name: string;
      repo_id: string;
      repo_name: string;
      grant_id: string | null;
      created_on: string;
      modified_on: string;
      deleted_on: string | null;
    };
  };
  build_trigger_metadata: {
    build_trigger_source: build.BuildTriggerMetadataBuildTriggerSource;
    branch: string;
    commit_hash: string;
    commit_message: string;
    author: string;
    build_command: string;
    deploy_command: string;
    root_directory: string;
    build_token_uuid: string;
    build_token_name: string;
    environment_variables: Record<string, unknown>;
    repo_name: string;
    provider_account_name: string;
    provider_type: string;
  };
  pull_request: {
    pull_request_url: string;
    created_on: string;
    closed_on: string;
  } | null;
  deploy_hook: { deploy_hook_name: string } | null;
  preview_url?: string;
};

/** The input of the method `listBuilds`. */
export type ListBuildsInput = {
  account_id: string;
  external_script_id: string;
  page?: number;
  per_page?: number;
};

/** What the method `listBuilds` returns. */
export type ListBuildsOutput = {
  result: Array<{
    build_uuid: string;
    status: build.BuildStatus;
    build_outcome: build.BuildOutcome | null;
    created_on: string;
    initializing_on: string | null;
    running_on: string | null;
    stopped_on: string | null;
    modified_on: string;
    trigger: {
      trigger_uuid: string;
      external_script_id: string;
      trigger_name: string;
      build_token_name: string;
      build_command: string;
      deploy_command: string;
      root_directory: string;
      branch_includes: Array<string>;
      branch_excludes: Array<string>;
      path_includes: Array<string>;
      path_excludes: Array<string>;
      build_caching_enabled: boolean;
      created_on: string;
      modified_on: string;
      deleted_on: string | null;
      repo_connection: {
        repo_connection_uuid: string;
        provider_type: string;
        provider_account_id: string;
        provider_account_name: string;
        repo_id: string;
        repo_name: string;
        grant_id: string | null;
        created_on: string;
        modified_on: string;
        deleted_on: string | null;
      };
    };
    build_trigger_metadata: {
      build_trigger_source: build.BuildTriggerMetadataBuildTriggerSource;
      branch: string;
      commit_hash: string;
      commit_message: string;
      author: string;
      build_command: string;
      deploy_command: string;
      root_directory: string;
      build_token_uuid: string;
      build_token_name: string;
      environment_variables: Record<string, unknown>;
      repo_name: string;
      provider_account_name: string;
      provider_type: string;
    };
    pull_request: {
      pull_request_url: string;
      created_on: string;
      closed_on: string;
    } | null;
    deploy_hook: { deploy_hook_name: string } | null;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
    next_page: boolean;
  };
};

/** The input of the method `listPreviewBuilds`. */
export type ListPreviewBuildsInput = {
  account_id: string;
  script_tag: string;
  preview_id: string;
  page?: number;
  per_page?: number;
};

/** What the method `listPreviewBuilds` returns. */
export type ListPreviewBuildsOutput = {
  result: Array<{
    build_uuid: string;
    status: build.BuildStatus;
    build_outcome: build.BuildOutcome | null;
    created_on: string;
    initializing_on: string | null;
    running_on: string | null;
    stopped_on: string | null;
    modified_on: string;
    trigger: {
      trigger_uuid: string;
      external_script_id: string;
      trigger_name: string;
      build_token_name: string;
      build_command: string;
      deploy_command: string;
      root_directory: string;
      branch_includes: Array<string>;
      branch_excludes: Array<string>;
      path_includes: Array<string>;
      path_excludes: Array<string>;
      build_caching_enabled: boolean;
      created_on: string;
      modified_on: string;
      deleted_on: string | null;
      repo_connection: {
        repo_connection_uuid: string;
        provider_type: string;
        provider_account_id: string;
        provider_account_name: string;
        repo_id: string;
        repo_name: string;
        grant_id: string | null;
        created_on: string;
        modified_on: string;
        deleted_on: string | null;
      };
    };
    build_trigger_metadata: {
      build_trigger_source: build.BuildTriggerMetadataBuildTriggerSource;
      branch: string;
      commit_hash: string;
      commit_message: string;
      author: string;
      build_command: string;
      deploy_command: string;
      root_directory: string;
      build_token_uuid: string;
      build_token_name: string;
      environment_variables: Record<string, unknown>;
      repo_name: string;
      provider_account_name: string;
      provider_type: string;
    };
    pull_request: {
      pull_request_url: string;
      created_on: string;
      closed_on: string;
    } | null;
    deploy_hook: { deploy_hook_name: string } | null;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
    next_page: boolean;
  };
};

/** The input of the method `getBuildsByVersion`. */
export type GetBuildsByVersionInput = {
  account_id: string;
  version_ids: Array<string>;
};

/** What the method `getBuildsByVersion` returns. */
export type GetBuildsByVersionOutput = {
  builds: Record<string, Record<string, unknown>>;
};

/** The input of the method `getLatestBuilds`. */
export type GetLatestBuildsInput = {
  account_id: string;
  external_script_ids: Array<string>;
};

/** What the method `getLatestBuilds` returns. */
export type GetLatestBuildsOutput = {
  builds: Record<string, Record<string, unknown>>;
};

/** The input of the method `cancelBuild`. */
export type CancelBuildInput = { account_id: string; build_uuid: string };

/** What the method `cancelBuild` returns. */
export type CancelBuildOutput = {
  build_uuid: string;
  build_outcome: "success" | "fail" | "skipped" | "cancelled" | "terminated";
  stopped_on: string;
};

/** The input of the method `getBuildLogs`. */
export type GetBuildLogsInput = {
  account_id: string;
  build_uuid: string;
  cursor?: string;
};

/** What the method `getBuildLogs` returns. */
export type GetBuildLogsOutput = {
  lines: Array<unknown>;
  cursor: string;
  truncated: boolean;
  events: Array<{ type: string; started_on: string; ended_on: string }>;
};

/** The input of the method `createDeployHook`. */
export type CreateDeployHookInput = {
  account_id: string;
  script_name: string;
  deploy_hook_name: string;
  branch: string;
};

/** What the method `createDeployHook` returns. */
export type CreateDeployHookOutput = {
  deploy_hook_uuid: string;
  deploy_hook_name: string;
  external_script_id?: string;
  branch: string;
  created_on: string;
  modified_on: string;
};

/** The input of the method `listDeployHooks`. */
export type ListDeployHooksInput = { account_id: string; script_name: string };

/** What the method `listDeployHooks` returns. */
export type ListDeployHooksOutput = Array<{
  deploy_hook_uuid: string;
  deploy_hook_name: string;
  external_script_id?: string;
  branch: string;
  created_on: string;
  modified_on: string;
  latest_build: { created_on: string } | null;
}>;

/** The input of the method `getDeployHook`. */
export type GetDeployHookInput = {
  account_id: string;
  script_name: string;
  deploy_hook_uuid: string;
};

/** What the method `getDeployHook` returns. */
export type GetDeployHookOutput = {
  deploy_hook_uuid: string;
  deploy_hook_name: string;
  external_script_id?: string;
  branch: string;
  created_on: string;
  modified_on: string;
};

/** The input of the method `updateDeployHook`. */
export type UpdateDeployHookInput = {
  account_id: string;
  script_name: string;
  deploy_hook_uuid: string;
  deploy_hook_name: string;
  branch: string;
};

/** What the method `updateDeployHook` returns. */
export type UpdateDeployHookOutput = {
  deploy_hook_uuid: string;
  deploy_hook_name: string;
  external_script_id?: string;
  branch: string;
  created_on: string;
  modified_on: string;
};

/** The input of the method `deleteDeployHook`. */
export type DeleteDeployHookInput = {
  account_id: string;
  script_name: string;
  deploy_hook_uuid: string;
};

/** What the method `deleteDeployHook` returns. */
export type DeleteDeployHookOutput = {
  deploy_hook_uuid: string;
  deploy_hook_name: string;
  external_script_id?: string;
  branch: string;
  created_on: string;
  modified_on: string;
};

/** The input of the method `triggerDeployHook`. */
export type TriggerDeployHookInput = { deploy_hook_uuid: string };

/** What the method `triggerDeployHook` returns. */
export type TriggerDeployHookOutput = {
  build_uuid: string;
  status: "queued" | "initializing" | "running" | "stopped";
  created_on: string;
  already_exists: boolean;
};

/** The input of the method `upsertEnvironmentVariables`. */
export type UpsertEnvironmentVariablesInput = {
  account_id: string;
  trigger_uuid: string;
  body: Record<string, { value?: string; is_secret: boolean }>;
};

/** What the method `upsertEnvironmentVariables` returns. */
export type UpsertEnvironmentVariablesOutput =
  | Record<string, { value?: string; is_secret: boolean; created_on: string }>
  | undefined;

/** The input of the method `listEnvironmentVariables`. */
export type ListEnvironmentVariablesInput = {
  account_id: string;
  trigger_uuid: string;
};

/** What the method `listEnvironmentVariables` returns. */
export type ListEnvironmentVariablesOutput =
  | Record<string, { value?: string; is_secret: boolean; created_on: string }>
  | undefined;

/** The input of the method `deleteEnvironmentVariable`. */
export type DeleteEnvironmentVariableInput = {
  account_id: string;
  trigger_uuid: string;
  environment_variable_key: string;
};

/** What the method `deleteEnvironmentVariable` returns. */
export type DeleteEnvironmentVariableOutput = string;

/** The input of the method `listPreviews`. */
export type ListPreviewsInput = {
  account_id: string;
  script_tag: string;
  page?: number;
  per_page?: number;
};

/** What the method `listPreviews` returns. */
export type ListPreviewsOutput = {
  result: Array<{
    preview_id: string;
    branch?: string;
    auto_build: boolean;
    auto_delete: boolean;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
    next_page: boolean;
  };
};

/** The input of the method `getPreview`. */
export type GetPreviewInput = {
  account_id: string;
  script_tag: string;
  preview_id: string;
};

/** What the method `getPreview` returns. */
export type GetPreviewOutput = {
  preview_id: string;
  branch?: string;
  auto_build: boolean;
  auto_delete: boolean;
  settings?: {
    build_command?: string;
    deploy_command?: string;
    root_directory?: string;
    build_caching_enabled?: boolean;
    path_includes?: Array<string>;
    path_excludes?: Array<string>;
    build_token_uuid?: string;
    environment_variables?: Record<
      string,
      { value: string; is_secret: boolean; created_on: string }
    >;
  };
};

/** The input of the method `updatePreview`. */
export type UpdatePreviewInput = {
  account_id: string;
  script_tag: string;
  preview_id: string;
  branch?: string;
  auto_build?: boolean;
  auto_delete?: boolean;
  settings?: {
    build_command?: string;
    deploy_command?: string;
    root_directory?: string;
    build_caching_enabled?: boolean;
    path_includes?: Array<string>;
    path_excludes?: Array<string>;
    build_token_uuid?: string;
    environment_variables?: Record<
      string,
      { value: string; is_secret: boolean }
    >;
  };
};

/** What the method `updatePreview` returns. */
export type UpdatePreviewOutput = {
  preview_id: string;
  branch?: string;
  auto_build: boolean;
  auto_delete: boolean;
  settings?: {
    build_command?: string;
    deploy_command?: string;
    root_directory?: string;
    build_caching_enabled?: boolean;
    path_includes?: Array<string>;
    path_excludes?: Array<string>;
    build_token_uuid?: string;
    environment_variables?: Record<
      string,
      { value: string; is_secret: boolean; created_on: string }
    >;
  };
};

/** The input of the method `upsertRepoConnection`. */
export type UpsertRepoConnectionInput = {
  account_id: string;
  provider_type: Exclude<
    repoConnection.RepoConnectionProviderType,
    "cloudflare_artifacts"
  >;
  provider_account_id: string;
  provider_account_name: string;
  repo_id: string;
  repo_name: string;
};

/** What the method `upsertRepoConnection` returns. */
export type UpsertRepoConnectionOutput = {
  repo_connection_uuid: string;
  provider_type: repoConnection.RepoConnectionProviderType;
  provider_account_id: string;
  provider_account_name: string;
  repo_id: string;
  repo_name: string;
  created_on: string;
  modified_on: string;
  deleted_on: string | null;
};

/** The input of the method `deleteRepoConnection`. */
export type DeleteRepoConnectionInput = {
  account_id: string;
  repo_connection_uuid: string;
};

/** What the method `deleteRepoConnection` returns. */
export type DeleteRepoConnectionOutput = string;

/** The input of the method `getConfigAutofill`. */
export type GetConfigAutofillInput = {
  account_id: string;
  provider_type: "github" | "gitlab" | "gitlab_internal" | "origin";
  provider_account_id: string;
  repo_id: string;
  branch: string;
  root_directory?: string;
};

/** What the method `getConfigAutofill` returns. */
export type GetConfigAutofillOutput = {
  config_file: string | null;
  default_worker_name: string | null;
  deploy_tool: "cf" | "wrangler" | null;
  env_worker_names: Record<string, string> | null;
  package_manager: "npm" | "yarn" | "pnpm" | "bun" | "uv";
  scripts: Record<string, string> | null;
};

/** The input of the method `createTrigger`. */
export type CreateTriggerInput = {
  account_id: string;
  trigger_name: string;
  external_script_id: string;
  repo_connection_uuid: string;
  build_token_uuid: string;
  build_command: string;
  deploy_command: string;
  root_directory: string;
  branch_includes: Array<string>;
  branch_excludes: Array<string>;
  path_includes: Array<string>;
  path_excludes: Array<string>;
  build_caching_enabled?: boolean;
};

/** What the method `createTrigger` returns. */
export type CreateTriggerOutput = {
  trigger_uuid: string;
  external_script_id: string;
  trigger_name: string;
  build_token_uuid: string;
  build_token_name: string;
  build_command: string;
  deploy_command: string;
  root_directory: string;
  branch_includes: Array<string>;
  branch_excludes: Array<string>;
  path_includes: Array<string>;
  path_excludes: Array<string>;
  build_caching_enabled: boolean;
  created_on: string;
  modified_on: string;
  deleted_on: string | null;
  repo_connection: {
    repo_connection_uuid: string;
    provider_type: string;
    provider_account_id: string;
    provider_account_name: string;
    repo_id: string;
    repo_name: string;
    grant_id: string | null;
    created_on: string;
    modified_on: string;
    deleted_on: string | null;
  };
};

/** The input of the method `updateTrigger`. */
export type UpdateTriggerInput = {
  account_id: string;
  trigger_uuid: string;
  trigger_name?: string;
  build_token_uuid?: string;
  build_command?: string;
  deploy_command?: string;
  root_directory?: string;
  branch_includes?: Array<string>;
  branch_excludes?: Array<string>;
  path_includes?: Array<string>;
  path_excludes?: Array<string>;
  build_caching_enabled?: boolean;
};

/** What the method `updateTrigger` returns. */
export type UpdateTriggerOutput = {
  trigger_uuid: string;
  external_script_id: string;
  trigger_name: string;
  build_token_uuid: string;
  build_token_name: string;
  build_command: string;
  deploy_command: string;
  root_directory: string;
  branch_includes: Array<string>;
  branch_excludes: Array<string>;
  path_includes: Array<string>;
  path_excludes: Array<string>;
  build_caching_enabled: boolean;
  created_on: string;
  modified_on: string;
  deleted_on: string | null;
  repo_connection: {
    repo_connection_uuid: string;
    provider_type: string;
    provider_account_id: string;
    provider_account_name: string;
    repo_id: string;
    repo_name: string;
    grant_id: string | null;
    created_on: string;
    modified_on: string;
    deleted_on: string | null;
  };
};

/** The input of the method `deleteTrigger`. */
export type DeleteTriggerInput = { account_id: string; trigger_uuid: string };

/** What the method `deleteTrigger` returns. */
export type DeleteTriggerOutput = string;

/** The input of the method `listTriggers`. */
export type ListTriggersInput = {
  account_id: string;
  external_script_id: string;
};

/** What the method `listTriggers` returns. */
export type ListTriggersOutput = Array<{
  trigger_uuid: string;
  external_script_id: string;
  trigger_name: string;
  build_token_uuid: string;
  build_token_name: string;
  build_command: string;
  deploy_command: string;
  root_directory: string;
  branch_includes: Array<string>;
  branch_excludes: Array<string>;
  path_includes: Array<string>;
  path_excludes: Array<string>;
  build_caching_enabled: boolean;
  created_on: string;
  modified_on: string;
  deleted_on: string | null;
  repo_connection: {
    repo_connection_uuid: string;
    provider_type: string;
    provider_account_id: string;
    provider_account_name: string;
    repo_id: string;
    repo_name: string;
    grant_id: string | null;
    created_on: string;
    modified_on: string;
    deleted_on: string | null;
  };
}>;

/** The input of the method `purgeTriggerBuildCache`. */
export type PurgeTriggerBuildCacheInput = {
  account_id: string;
  trigger_uuid: string;
};

/** What the method `purgeTriggerBuildCache` returns. */
export type PurgeTriggerBuildCacheOutput = string;

/** The input of the method `createWorkerBuildConfig`. */
export type CreateWorkerBuildConfigInput = {
  account_id: string;
  script_tag: string;
  git_repository:
    | {
        provider_type: "github" | "gitlab" | "cloudflare_artifacts";
        provider_account_id: string;
        provider_account_name: string;
        repo_id: string;
        repo_name: string;
        branch: string;
      }
    | {
        provider_type: "gitlab_internal" | "origin";
        provider_account_id: string;
        provider_account_name: string;
        repo_id: string;
        repo_name: string;
        branch: string;
        grant_id: string;
      };
  production_settings: {
    build_command: string;
    deploy_command: string;
    root_directory?: string;
    build_caching_enabled?: boolean;
    path_includes?: Array<string>;
    path_excludes?: Array<string>;
    build_token_uuid: string;
    environment_variables?: Record<
      string,
      { value: string; is_secret: boolean }
    >;
  };
  previews_enabled: boolean;
  previews_base_config: {
    build_command: string;
    deploy_command: string;
    root_directory?: string;
    build_caching_enabled?: boolean;
    path_includes?: Array<string>;
    path_excludes?: Array<string>;
    build_token_uuid: string;
    environment_variables?: Record<
      string,
      { value: string; is_secret: boolean }
    >;
  };
  auto_build_enabled?: boolean;
};

/** What the method `createWorkerBuildConfig` returns. */
export type CreateWorkerBuildConfigOutput = {
  script_tag: string;
  git_repository: {
    provider_type: workerBuildConfig.WorkerBuildConfigGitRepositoryProviderType;
    provider_account_id: string;
    provider_account_name: string;
    repo_id: string;
    repo_name: string;
    branch?: string;
    grant_id?: string | null;
  };
  production_settings: {
    build_command?: string;
    deploy_command?: string;
    root_directory: string;
    build_caching_enabled: boolean;
    path_includes: Array<string>;
    path_excludes: Array<string>;
    build_token_uuid?: string;
    environment_variables?: Record<
      string,
      { value: string; is_secret: boolean; created_on: string }
    >;
  };
  previews_enabled: boolean;
  previews_base_config?: {
    build_command?: string;
    deploy_command?: string;
    root_directory?: string;
    build_caching_enabled?: boolean;
    path_includes?: Array<string>;
    path_excludes?: Array<string>;
    build_token_uuid?: string;
    environment_variables?: Record<
      string,
      { value?: string; is_secret?: boolean; created_on: string }
    >;
    proposed_deploy_command?: string | null;
  };
  auto_build_enabled: boolean;
};

/** The input of the method `getWorkerBuildConfig`. */
export type GetWorkerBuildConfigInput = {
  account_id: string;
  script_tag: string;
};

/** What the method `getWorkerBuildConfig` returns. */
export type GetWorkerBuildConfigOutput = {
  script_tag: string;
  git_repository: {
    provider_type: workerBuildConfig.WorkerBuildConfigGitRepositoryProviderType;
    provider_account_id: string;
    provider_account_name: string;
    repo_id: string;
    repo_name: string;
    branch?: string;
    grant_id?: string | null;
  };
  production_settings: {
    build_command?: string;
    deploy_command?: string;
    root_directory: string;
    build_caching_enabled: boolean;
    path_includes: Array<string>;
    path_excludes: Array<string>;
    build_token_uuid?: string;
    environment_variables?: Record<
      string,
      { value: string; is_secret: boolean; created_on: string }
    >;
  };
  previews_enabled: boolean;
  previews_base_config?: {
    build_command?: string;
    deploy_command?: string;
    root_directory?: string;
    build_caching_enabled?: boolean;
    path_includes?: Array<string>;
    path_excludes?: Array<string>;
    build_token_uuid?: string;
    environment_variables?: Record<
      string,
      { value?: string; is_secret?: boolean; created_on: string }
    >;
    proposed_deploy_command?: string | null;
  };
  auto_build_enabled: boolean;
};

/** The input of the method `updateWorkerBuildConfig`. */
export type UpdateWorkerBuildConfigInput = {
  account_id: string;
  script_tag: string;
  patch_existing_previews?: "true" | "false";
  git_repository?: { branch?: string };
  production_settings?: {
    build_command?: string;
    deploy_command?: string;
    root_directory?: string;
    build_caching_enabled?: boolean;
    path_includes?: Array<string>;
    path_excludes?: Array<string>;
    build_token_uuid?: string;
    environment_variables?: Record<
      string,
      { value: string; is_secret: boolean }
    >;
  };
  previews_enabled?: boolean;
  previews_base_config?: {
    build_command?: string;
    deploy_command?: string;
    root_directory?: string;
    build_caching_enabled?: boolean;
    path_includes?: Array<string>;
    path_excludes?: Array<string>;
    build_token_uuid?: string;
    environment_variables?: Record<
      string,
      { value: string; is_secret: boolean }
    >;
  };
  auto_build_enabled?: boolean;
};

/** What the method `updateWorkerBuildConfig` returns. */
export type UpdateWorkerBuildConfigOutput = {
  script_tag: string;
  git_repository: {
    provider_type: workerBuildConfig.WorkerBuildConfigGitRepositoryProviderType;
    provider_account_id: string;
    provider_account_name: string;
    repo_id: string;
    repo_name: string;
    branch?: string;
    grant_id?: string | null;
  };
  production_settings: {
    build_command?: string;
    deploy_command?: string;
    root_directory: string;
    build_caching_enabled: boolean;
    path_includes: Array<string>;
    path_excludes: Array<string>;
    build_token_uuid?: string;
    environment_variables?: Record<
      string,
      { value: string; is_secret: boolean; created_on: string }
    >;
  };
  previews_enabled: boolean;
  previews_base_config?: {
    build_command?: string;
    deploy_command?: string;
    root_directory?: string;
    build_caching_enabled?: boolean;
    path_includes?: Array<string>;
    path_excludes?: Array<string>;
    build_token_uuid?: string;
    environment_variables?: Record<
      string,
      { value?: string; is_secret?: boolean; created_on: string }
    >;
    proposed_deploy_command?: string | null;
  };
  auto_build_enabled: boolean;
};

/** The input of the method `deleteWorkerBuildConfig`. */
export type DeleteWorkerBuildConfigInput = {
  account_id: string;
  script_tag: string;
};

/** What the method `deleteWorkerBuildConfig` returns. */
export type DeleteWorkerBuildConfigOutput = string;

/** The input of the method `migrateWorkerToPreviews`. */
export type MigrateWorkerToPreviewsInput = {
  account_id: string;
  script_tag: string;
  deploy_command?: string;
};

/** What the method `migrateWorkerToPreviews` returns. */
export type MigrateWorkerToPreviewsOutput = {
  script_tag: string;
  git_repository: {
    provider_type: workerBuildConfig.WorkerBuildConfigGitRepositoryProviderType;
    provider_account_id: string;
    provider_account_name: string;
    repo_id: string;
    repo_name: string;
    branch?: string;
    grant_id?: string | null;
  };
  production_settings: {
    build_command?: string;
    deploy_command?: string;
    root_directory: string;
    build_caching_enabled: boolean;
    path_includes: Array<string>;
    path_excludes: Array<string>;
    build_token_uuid?: string;
    environment_variables?: Record<
      string,
      { value: string; is_secret: boolean; created_on: string }
    >;
  };
  previews_enabled: boolean;
  previews_base_config?: {
    build_command?: string;
    deploy_command?: string;
    root_directory?: string;
    build_caching_enabled?: boolean;
    path_includes?: Array<string>;
    path_excludes?: Array<string>;
    build_token_uuid?: string;
    environment_variables?: Record<
      string,
      { value?: string; is_secret?: boolean; created_on: string }
    >;
  };
  auto_build_enabled: boolean;
};

/** The input of the method `purgeWorkerBuildCache`. */
export type PurgeWorkerBuildCacheInput = {
  account_id: string;
  script_tag: string;
};

/** What the method `purgeWorkerBuildCache` returns. */
export type PurgeWorkerBuildCacheOutput = string;

/**
 * A client of Cloudflare Workers Builds. Each method makes one call, as `call` from the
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
export class WorkersBuilds extends CloudflareClient {
  /** `POST /accounts/{account_id}/builds/tokens` */
  readonly createBuildToken = method<
    CreateBuildTokenInput,
    CreateBuildTokenOutput,
    Errors<"createBuildToken">
  >(
    this,
    "POST /accounts/{account_id}/builds/tokens",
    errors.createBuildToken,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        build_token_name: input.build_token_name,
        build_token_secret: input.build_token_secret,
        cloudflare_token_id: input.cloudflare_token_id,
      },
    }),
  );

  /** `GET /accounts/{account_id}/builds/tokens` */
  readonly listBuildTokens = pagedMethod<
    ListBuildTokensInput,
    ListBuildTokensOutput,
    Errors<"listBuildTokens">
  >(
    this,
    "GET /accounts/{account_id}/builds/tokens",
    errors.listBuildTokens,
    (input) => ({
      path: { account_id: input.account_id },
      query: { page: input.page, per_page: input.per_page },
    }),
  );

  /** `DELETE /accounts/{account_id}/builds/tokens/{build_token_uuid}` */
  readonly deleteBuildToken = method<
    DeleteBuildTokenInput,
    DeleteBuildTokenOutput,
    Errors<"deleteBuildToken">
  >(
    this,
    "DELETE /accounts/{account_id}/builds/tokens/{build_token_uuid}",
    errors.deleteBuildToken,
    (input) => ({
      path: {
        account_id: input.account_id,
        build_token_uuid: input.build_token_uuid,
      },
    }),
  );

  /** `POST /accounts/{account_id}/builds/triggers/{trigger_uuid}/builds` */
  readonly createTriggerBuild = method<
    CreateTriggerBuildInput,
    CreateTriggerBuildOutput,
    Errors<"createTriggerBuild">
  >(
    this,
    "POST /accounts/{account_id}/builds/triggers/{trigger_uuid}/builds",
    errors.createTriggerBuild,
    (input) => ({
      path: { account_id: input.account_id, trigger_uuid: input.trigger_uuid },
      body: {
        branch: input.branch,
        commit_hash: input.commit_hash,
        seed_repo: input.seed_repo,
      },
    }),
  );

  /** `POST /accounts/{account_id}/builds/workers/{external_script_id}/builds` */
  readonly createBuild = method<
    CreateBuildInput,
    CreateBuildOutput,
    Errors<"createBuild">
  >(
    this,
    "POST /accounts/{account_id}/builds/workers/{external_script_id}/builds",
    errors.createBuild,
    (input) => ({
      path: {
        account_id: input.account_id,
        external_script_id: input.external_script_id,
      },
      body: {
        branch: input.branch,
        commit_hash: input.commit_hash,
        seed_repo: input.seed_repo,
      },
    }),
  );

  /** `POST /accounts/{account_id}/builds/workers/{script_tag}/previews/{preview_id}/builds` */
  readonly createPreviewBuild = method<
    CreatePreviewBuildInput,
    CreatePreviewBuildOutput,
    Errors<"createPreviewBuild">
  >(
    this,
    "POST /accounts/{account_id}/builds/workers/{script_tag}/previews/{preview_id}/builds",
    errors.createPreviewBuild,
    (input) => ({
      path: {
        account_id: input.account_id,
        script_tag: input.script_tag,
        preview_id: input.preview_id,
      },
      body: {
        branch: input.branch,
        commit_hash: input.commit_hash,
        seed_repo: input.seed_repo,
      },
    }),
  );

  /** `POST /accounts/{account_id}/builds/workers/{script_tag}/builds/{build_uuid}/retry` */
  readonly retryBuild = method<
    RetryBuildInput,
    RetryBuildOutput,
    Errors<"retryBuild">
  >(
    this,
    "POST /accounts/{account_id}/builds/workers/{script_tag}/builds/{build_uuid}/retry",
    errors.retryBuild,
    (input) => ({
      path: {
        account_id: input.account_id,
        script_tag: input.script_tag,
        build_uuid: input.build_uuid,
      },
    }),
  );

  /** `GET /accounts/{account_id}/builds/builds/{build_uuid}` */
  readonly getBuild = method<GetBuildInput, GetBuildOutput, Errors<"getBuild">>(
    this,
    "GET /accounts/{account_id}/builds/builds/{build_uuid}",
    errors.getBuild,
    (input) => ({
      path: { account_id: input.account_id, build_uuid: input.build_uuid },
    }),
  );

  /** `GET /accounts/{account_id}/builds/workers/{external_script_id}/builds` */
  readonly listBuilds = pagedMethod<
    ListBuildsInput,
    ListBuildsOutput,
    Errors<"listBuilds">
  >(
    this,
    "GET /accounts/{account_id}/builds/workers/{external_script_id}/builds",
    errors.listBuilds,
    (input) => ({
      path: {
        account_id: input.account_id,
        external_script_id: input.external_script_id,
      },
      query: { page: input.page, per_page: input.per_page },
    }),
  );

  /** `GET /accounts/{account_id}/builds/workers/{script_tag}/previews/{preview_id}/builds` */
  readonly listPreviewBuilds = pagedMethod<
    ListPreviewBuildsInput,
    ListPreviewBuildsOutput,
    Errors<"listPreviewBuilds">
  >(
    this,
    "GET /accounts/{account_id}/builds/workers/{script_tag}/previews/{preview_id}/builds",
    errors.listPreviewBuilds,
    (input) => ({
      path: {
        account_id: input.account_id,
        script_tag: input.script_tag,
        preview_id: input.preview_id,
      },
      query: { page: input.page, per_page: input.per_page },
    }),
  );

  /** `GET /accounts/{account_id}/builds/builds` */
  readonly getBuildsByVersion = method<
    GetBuildsByVersionInput,
    GetBuildsByVersionOutput,
    Errors<"getBuildsByVersion">
  >(
    this,
    "GET /accounts/{account_id}/builds/builds",
    errors.getBuildsByVersion,
    (input) => ({
      path: { account_id: input.account_id },
      query: { version_ids: input.version_ids },
      commaSeparated: ["version_ids"],
    }),
  );

  /** `GET /accounts/{account_id}/builds/builds/latest` */
  readonly getLatestBuilds = method<
    GetLatestBuildsInput,
    GetLatestBuildsOutput,
    Errors<"getLatestBuilds">
  >(
    this,
    "GET /accounts/{account_id}/builds/builds/latest",
    errors.getLatestBuilds,
    (input) => ({
      path: { account_id: input.account_id },
      query: { external_script_ids: input.external_script_ids },
      commaSeparated: ["external_script_ids"],
    }),
  );

  /** `PUT /accounts/{account_id}/builds/builds/{build_uuid}/cancel` */
  readonly cancelBuild = method<
    CancelBuildInput,
    CancelBuildOutput,
    Errors<"cancelBuild">
  >(
    this,
    "PUT /accounts/{account_id}/builds/builds/{build_uuid}/cancel",
    errors.cancelBuild,
    (input) => ({
      path: { account_id: input.account_id, build_uuid: input.build_uuid },
    }),
  );

  /** `GET /accounts/{account_id}/builds/builds/{build_uuid}/logs` */
  readonly getBuildLogs = method<
    GetBuildLogsInput,
    GetBuildLogsOutput,
    Errors<"getBuildLogs">
  >(
    this,
    "GET /accounts/{account_id}/builds/builds/{build_uuid}/logs",
    errors.getBuildLogs,
    (input) => ({
      path: { account_id: input.account_id, build_uuid: input.build_uuid },
      query: { cursor: input.cursor },
    }),
  );

  /** `POST /accounts/{account_id}/builds/workers/{script_name}/deploy_hooks` */
  readonly createDeployHook = method<
    CreateDeployHookInput,
    CreateDeployHookOutput,
    Errors<"createDeployHook">
  >(
    this,
    "POST /accounts/{account_id}/builds/workers/{script_name}/deploy_hooks",
    errors.createDeployHook,
    (input) => ({
      path: { account_id: input.account_id, script_name: input.script_name },
      body: { deploy_hook_name: input.deploy_hook_name, branch: input.branch },
    }),
  );

  /** `GET /accounts/{account_id}/builds/workers/{script_name}/deploy_hooks` */
  readonly listDeployHooks = method<
    ListDeployHooksInput,
    ListDeployHooksOutput,
    Errors<"listDeployHooks">
  >(
    this,
    "GET /accounts/{account_id}/builds/workers/{script_name}/deploy_hooks",
    errors.listDeployHooks,
    (input) => ({
      path: { account_id: input.account_id, script_name: input.script_name },
    }),
  );

  /** `GET /accounts/{account_id}/builds/workers/{script_name}/deploy_hooks/{deploy_hook_uuid}` */
  readonly getDeployHook = method<
    GetDeployHookInput,
    GetDeployHookOutput,
    Errors<"getDeployHook">
  >(
    this,
    "GET /accounts/{account_id}/builds/workers/{script_name}/deploy_hooks/{deploy_hook_uuid}",
    errors.getDeployHook,
    (input) => ({
      path: {
        account_id: input.account_id,
        script_name: input.script_name,
        deploy_hook_uuid: input.deploy_hook_uuid,
      },
    }),
  );

  /** `PUT /accounts/{account_id}/builds/workers/{script_name}/deploy_hooks/{deploy_hook_uuid}` */
  readonly updateDeployHook = method<
    UpdateDeployHookInput,
    UpdateDeployHookOutput,
    Errors<"updateDeployHook">
  >(
    this,
    "PUT /accounts/{account_id}/builds/workers/{script_name}/deploy_hooks/{deploy_hook_uuid}",
    errors.updateDeployHook,
    (input) => ({
      path: {
        account_id: input.account_id,
        script_name: input.script_name,
        deploy_hook_uuid: input.deploy_hook_uuid,
      },
      body: { deploy_hook_name: input.deploy_hook_name, branch: input.branch },
    }),
  );

  /** `DELETE /accounts/{account_id}/builds/workers/{script_name}/deploy_hooks/{deploy_hook_uuid}` */
  readonly deleteDeployHook = method<
    DeleteDeployHookInput,
    DeleteDeployHookOutput,
    Errors<"deleteDeployHook">
  >(
    this,
    "DELETE /accounts/{account_id}/builds/workers/{script_name}/deploy_hooks/{deploy_hook_uuid}",
    errors.deleteDeployHook,
    (input) => ({
      path: {
        account_id: input.account_id,
        script_name: input.script_name,
        deploy_hook_uuid: input.deploy_hook_uuid,
      },
    }),
  );

  /** `POST /workers/builds/deploy_hooks/{deploy_hook_uuid}` */
  readonly triggerDeployHook = method<
    TriggerDeployHookInput,
    TriggerDeployHookOutput,
    Errors<"triggerDeployHook">
  >(
    this,
    "POST /workers/builds/deploy_hooks/{deploy_hook_uuid}",
    errors.triggerDeployHook,
    (input) => ({ path: { deploy_hook_uuid: input.deploy_hook_uuid } }),
  );

  /** `PATCH /accounts/{account_id}/builds/triggers/{trigger_uuid}/environment_variables` */
  readonly upsertEnvironmentVariables = method<
    UpsertEnvironmentVariablesInput,
    UpsertEnvironmentVariablesOutput,
    Errors<"upsertEnvironmentVariables">
  >(
    this,
    "PATCH /accounts/{account_id}/builds/triggers/{trigger_uuid}/environment_variables",
    errors.upsertEnvironmentVariables,
    (input) => ({
      path: { account_id: input.account_id, trigger_uuid: input.trigger_uuid },
      body: input.body,
    }),
  );

  /** `GET /accounts/{account_id}/builds/triggers/{trigger_uuid}/environment_variables` */
  readonly listEnvironmentVariables = method<
    ListEnvironmentVariablesInput,
    ListEnvironmentVariablesOutput,
    Errors<"listEnvironmentVariables">
  >(
    this,
    "GET /accounts/{account_id}/builds/triggers/{trigger_uuid}/environment_variables",
    errors.listEnvironmentVariables,
    (input) => ({
      path: { account_id: input.account_id, trigger_uuid: input.trigger_uuid },
    }),
  );

  /** `DELETE /accounts/{account_id}/builds/triggers/{trigger_uuid}/environment_variables/{environment_variable_key}` */
  readonly deleteEnvironmentVariable = method<
    DeleteEnvironmentVariableInput,
    DeleteEnvironmentVariableOutput,
    Errors<"deleteEnvironmentVariable">
  >(
    this,
    "DELETE /accounts/{account_id}/builds/triggers/{trigger_uuid}/environment_variables/{environment_variable_key}",
    errors.deleteEnvironmentVariable,
    (input) => ({
      path: {
        account_id: input.account_id,
        trigger_uuid: input.trigger_uuid,
        environment_variable_key: input.environment_variable_key,
      },
    }),
  );

  /** `GET /accounts/{account_id}/builds/workers/{script_tag}/previews` */
  readonly listPreviews = pagedMethod<
    ListPreviewsInput,
    ListPreviewsOutput,
    Errors<"listPreviews">
  >(
    this,
    "GET /accounts/{account_id}/builds/workers/{script_tag}/previews",
    errors.listPreviews,
    (input) => ({
      path: { account_id: input.account_id, script_tag: input.script_tag },
      query: { page: input.page, per_page: input.per_page },
    }),
  );

  /** `GET /accounts/{account_id}/builds/workers/{script_tag}/previews/{preview_id}` */
  readonly getPreview = method<
    GetPreviewInput,
    GetPreviewOutput,
    Errors<"getPreview">
  >(
    this,
    "GET /accounts/{account_id}/builds/workers/{script_tag}/previews/{preview_id}",
    errors.getPreview,
    (input) => ({
      path: {
        account_id: input.account_id,
        script_tag: input.script_tag,
        preview_id: input.preview_id,
      },
    }),
  );

  /** `PATCH /accounts/{account_id}/builds/workers/{script_tag}/previews/{preview_id}` */
  readonly updatePreview = method<
    UpdatePreviewInput,
    UpdatePreviewOutput,
    Errors<"updatePreview">
  >(
    this,
    "PATCH /accounts/{account_id}/builds/workers/{script_tag}/previews/{preview_id}",
    errors.updatePreview,
    (input) => ({
      path: {
        account_id: input.account_id,
        script_tag: input.script_tag,
        preview_id: input.preview_id,
      },
      body: {
        branch: input.branch,
        auto_build: input.auto_build,
        auto_delete: input.auto_delete,
        settings: input.settings,
      },
    }),
  );

  /** `PUT /accounts/{account_id}/builds/repos/connections` */
  readonly upsertRepoConnection = method<
    UpsertRepoConnectionInput,
    UpsertRepoConnectionOutput,
    Errors<"upsertRepoConnection">
  >(
    this,
    "PUT /accounts/{account_id}/builds/repos/connections",
    errors.upsertRepoConnection,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        provider_type: input.provider_type,
        provider_account_id: input.provider_account_id,
        provider_account_name: input.provider_account_name,
        repo_id: input.repo_id,
        repo_name: input.repo_name,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/builds/repos/connections/{repo_connection_uuid}` */
  readonly deleteRepoConnection = method<
    DeleteRepoConnectionInput,
    DeleteRepoConnectionOutput,
    Errors<"deleteRepoConnection">
  >(
    this,
    "DELETE /accounts/{account_id}/builds/repos/connections/{repo_connection_uuid}",
    errors.deleteRepoConnection,
    (input) => ({
      path: {
        account_id: input.account_id,
        repo_connection_uuid: input.repo_connection_uuid,
      },
    }),
  );

  /** `GET /accounts/{account_id}/builds/repos/{provider_type}/{provider_account_id}/{repo_id}/config_autofill` */
  readonly getConfigAutofill = method<
    GetConfigAutofillInput,
    GetConfigAutofillOutput,
    Errors<"getConfigAutofill">
  >(
    this,
    "GET /accounts/{account_id}/builds/repos/{provider_type}/{provider_account_id}/{repo_id}/config_autofill",
    errors.getConfigAutofill,
    (input) => ({
      path: {
        account_id: input.account_id,
        provider_type: input.provider_type,
        provider_account_id: input.provider_account_id,
        repo_id: input.repo_id,
      },
      query: { branch: input.branch, root_directory: input.root_directory },
    }),
  );

  /** `POST /accounts/{account_id}/builds/triggers` */
  readonly createTrigger = method<
    CreateTriggerInput,
    CreateTriggerOutput,
    Errors<"createTrigger">
  >(
    this,
    "POST /accounts/{account_id}/builds/triggers",
    errors.createTrigger,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        trigger_name: input.trigger_name,
        external_script_id: input.external_script_id,
        repo_connection_uuid: input.repo_connection_uuid,
        build_token_uuid: input.build_token_uuid,
        build_command: input.build_command,
        deploy_command: input.deploy_command,
        root_directory: input.root_directory,
        branch_includes: input.branch_includes,
        branch_excludes: input.branch_excludes,
        path_includes: input.path_includes,
        path_excludes: input.path_excludes,
        build_caching_enabled: input.build_caching_enabled,
      },
    }),
  );

  /** `PATCH /accounts/{account_id}/builds/triggers/{trigger_uuid}` */
  readonly updateTrigger = method<
    UpdateTriggerInput,
    UpdateTriggerOutput,
    Errors<"updateTrigger">
  >(
    this,
    "PATCH /accounts/{account_id}/builds/triggers/{trigger_uuid}",
    errors.updateTrigger,
    (input) => ({
      path: { account_id: input.account_id, trigger_uuid: input.trigger_uuid },
      body: {
        trigger_name: input.trigger_name,
        build_token_uuid: input.build_token_uuid,
        build_command: input.build_command,
        deploy_command: input.deploy_command,
        root_directory: input.root_directory,
        branch_includes: input.branch_includes,
        branch_excludes: input.branch_excludes,
        path_includes: input.path_includes,
        path_excludes: input.path_excludes,
        build_caching_enabled: input.build_caching_enabled,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/builds/triggers/{trigger_uuid}` */
  readonly deleteTrigger = method<
    DeleteTriggerInput,
    DeleteTriggerOutput,
    Errors<"deleteTrigger">
  >(
    this,
    "DELETE /accounts/{account_id}/builds/triggers/{trigger_uuid}",
    errors.deleteTrigger,
    (input) => ({
      path: { account_id: input.account_id, trigger_uuid: input.trigger_uuid },
    }),
  );

  /** `GET /accounts/{account_id}/builds/workers/{external_script_id}/triggers` */
  readonly listTriggers = method<
    ListTriggersInput,
    ListTriggersOutput,
    Errors<"listTriggers">
  >(
    this,
    "GET /accounts/{account_id}/builds/workers/{external_script_id}/triggers",
    errors.listTriggers,
    (input) => ({
      path: {
        account_id: input.account_id,
        external_script_id: input.external_script_id,
      },
    }),
  );

  /** `POST /accounts/{account_id}/builds/triggers/{trigger_uuid}/purge_build_cache` */
  readonly purgeTriggerBuildCache = method<
    PurgeTriggerBuildCacheInput,
    PurgeTriggerBuildCacheOutput,
    Errors<"purgeTriggerBuildCache">
  >(
    this,
    "POST /accounts/{account_id}/builds/triggers/{trigger_uuid}/purge_build_cache",
    errors.purgeTriggerBuildCache,
    (input) => ({
      path: { account_id: input.account_id, trigger_uuid: input.trigger_uuid },
    }),
  );

  /** `POST /accounts/{account_id}/builds/workers` */
  readonly createWorkerBuildConfig = method<
    CreateWorkerBuildConfigInput,
    CreateWorkerBuildConfigOutput,
    Errors<"createWorkerBuildConfig">
  >(
    this,
    "POST /accounts/{account_id}/builds/workers",
    errors.createWorkerBuildConfig,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        script_tag: input.script_tag,
        git_repository: input.git_repository,
        production_settings: input.production_settings,
        previews_enabled: input.previews_enabled,
        previews_base_config: input.previews_base_config,
        auto_build_enabled: input.auto_build_enabled,
      },
    }),
  );

  /** `GET /accounts/{account_id}/builds/workers/{script_tag}` */
  readonly getWorkerBuildConfig = method<
    GetWorkerBuildConfigInput,
    GetWorkerBuildConfigOutput,
    Errors<"getWorkerBuildConfig">
  >(
    this,
    "GET /accounts/{account_id}/builds/workers/{script_tag}",
    errors.getWorkerBuildConfig,
    (input) => ({
      path: { account_id: input.account_id, script_tag: input.script_tag },
    }),
  );

  /** `PATCH /accounts/{account_id}/builds/workers/{script_tag}` */
  readonly updateWorkerBuildConfig = method<
    UpdateWorkerBuildConfigInput,
    UpdateWorkerBuildConfigOutput,
    Errors<"updateWorkerBuildConfig">
  >(
    this,
    "PATCH /accounts/{account_id}/builds/workers/{script_tag}",
    errors.updateWorkerBuildConfig,
    (input) => ({
      path: { account_id: input.account_id, script_tag: input.script_tag },
      query: { patch_existing_previews: input.patch_existing_previews },
      body: {
        git_repository: input.git_repository,
        production_settings: input.production_settings,
        previews_enabled: input.previews_enabled,
        previews_base_config: input.previews_base_config,
        auto_build_enabled: input.auto_build_enabled,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/builds/workers/{script_tag}` */
  readonly deleteWorkerBuildConfig = method<
    DeleteWorkerBuildConfigInput,
    DeleteWorkerBuildConfigOutput,
    Errors<"deleteWorkerBuildConfig">
  >(
    this,
    "DELETE /accounts/{account_id}/builds/workers/{script_tag}",
    errors.deleteWorkerBuildConfig,
    (input) => ({
      path: { account_id: input.account_id, script_tag: input.script_tag },
    }),
  );

  /** `POST /accounts/{account_id}/builds/workers/{script_tag}/migrate_to_previews` */
  readonly migrateWorkerToPreviews = method<
    MigrateWorkerToPreviewsInput,
    MigrateWorkerToPreviewsOutput,
    Errors<"migrateWorkerToPreviews">
  >(
    this,
    "POST /accounts/{account_id}/builds/workers/{script_tag}/migrate_to_previews",
    errors.migrateWorkerToPreviews,
    (input) => ({
      path: { account_id: input.account_id, script_tag: input.script_tag },
      body: { deploy_command: input.deploy_command },
    }),
  );

  /** `POST /accounts/{account_id}/builds/workers/{script_tag}/purge_build_cache` */
  readonly purgeWorkerBuildCache = method<
    PurgeWorkerBuildCacheInput,
    PurgeWorkerBuildCacheOutput,
    Errors<"purgeWorkerBuildCache">
  >(
    this,
    "POST /accounts/{account_id}/builds/workers/{script_tag}/purge_build_cache",
    errors.purgeWorkerBuildCache,
    (input) => ({
      path: { account_id: input.account_id, script_tag: input.script_tag },
    }),
  );
}
