// Generated from preview-build-config.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The Workers Builds settings of a Preview, with the fields of all of its calls. */
export type PreviewBuildConfig = {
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
      { value?: string; is_secret?: boolean; created_on?: string }
    >;
  };
};
