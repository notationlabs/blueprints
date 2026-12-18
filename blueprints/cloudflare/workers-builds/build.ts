// Generated from build.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  status: ["queued", "initializing", "running", "stopped"],
  build_outcome: ["success", "fail", "skipped", "cancelled", "terminated"],
  "build_trigger_metadata.build_trigger_source": [
    "push_event",
    "pull_request",
    "manual",
    "retry",
    "deploy_hook",
    "api",
    "push",
  ],
} as const;

/** The values of `status`. */
export type BuildStatus = (typeof values.status)[number];

/** The values of `build_outcome`. */
export type BuildOutcome = (typeof values.build_outcome)[number];

/** The values of `build_trigger_metadata.build_trigger_source`. */
export type BuildTriggerMetadataBuildTriggerSource =
  (typeof values)["build_trigger_metadata.build_trigger_source"][number];

/** The Workers Builds build, with the fields of all of its calls. */
export type Build = {
  account_id: string;
  build_uuid: string;
  status?: BuildStatus;
  build_outcome?: BuildOutcome;
  created_on?: string;
  initializing_on?: string;
  running_on?: string;
  stopped_on?: string;
  modified_on?: string;
  preview_url?: string;
  trigger?: {
    trigger_uuid?: string;
    external_script_id?: string;
    trigger_name?: string;
    build_token_name?: string;
    build_command?: string;
    deploy_command?: string;
    root_directory?: string;
    branch_includes?: Array<string>;
    branch_excludes?: Array<string>;
    path_includes?: Array<string>;
    path_excludes?: Array<string>;
    build_caching_enabled?: boolean;
    created_on?: string;
    modified_on?: string;
    deleted_on?: string;
    repo_connection?: {
      repo_connection_uuid?: string;
      provider_type?: string;
      provider_account_id?: string;
      provider_account_name?: string;
      repo_id?: string;
      repo_name?: string;
      grant_id?: string;
      created_on?: string;
      modified_on?: string;
      deleted_on?: string;
    };
  };
  build_trigger_metadata?: {
    build_trigger_source?: BuildTriggerMetadataBuildTriggerSource;
    branch?: string;
    commit_hash?: string;
    commit_message?: string;
    author?: string;
    build_command?: string;
    deploy_command?: string;
    root_directory?: string;
    build_token_uuid?: string;
    build_token_name?: string;
    environment_variables?: Record<string, unknown>;
    repo_name?: string;
    provider_account_name?: string;
    provider_type?: string;
  };
  pull_request?: {
    pull_request_url?: string;
    created_on?: string;
    closed_on?: string;
  };
  deploy_hook?: { deploy_hook_name?: string };
};
