// Generated from trigger.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The Workers Builds trigger, with the fields of all of its calls. */
export type Trigger = {
  account_id: string;
  trigger_uuid: string;
  external_script_id?: string;
  repo_connection_uuid?: string;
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
  trigger_name?: string;
  branch_includes?: Array<string>;
  branch_excludes?: Array<string>;
  build_command?: string;
  deploy_command?: string;
  root_directory?: string;
  path_includes?: Array<string>;
  path_excludes?: Array<string>;
  build_token_uuid?: string;
  build_caching_enabled?: boolean;
  build_token_name?: string;
  created_on?: string;
  modified_on?: string;
  deleted_on?: string;
};
