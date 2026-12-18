// Generated from worker-build-config.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "git_repository.provider_type": [
    "github",
    "gitlab",
    "gitlab_internal",
    "origin",
    "cloudflare_artifacts",
  ],
} as const;

/** The values of `git_repository.provider_type`. */
export type WorkerBuildConfigGitRepositoryProviderType =
  (typeof values)["git_repository.provider_type"][number];

/** The Workers Builds configuration of a Worker, with the fields of all of its calls. */
export type WorkerBuildConfig = {
  account_id: string;
  script_tag: string;
  git_repository?: {
    provider_type?: WorkerBuildConfigGitRepositoryProviderType;
    provider_account_id?: string;
    provider_account_name?: string;
    repo_id?: string;
    repo_name?: string;
    branch?: string;
    grant_id?: string;
  };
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
      { value?: string; is_secret?: boolean; created_on?: string }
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
      { value?: string; is_secret?: boolean; created_on?: string }
    >;
    proposed_deploy_command?: string;
  };
  auto_build_enabled?: boolean;
};
