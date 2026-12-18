// Generated from repo-connection.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  provider_type: [
    "github",
    "gitlab",
    "gitlab_internal",
    "origin",
    "cloudflare_artifacts",
  ],
} as const;

/** The values of `provider_type`. */
export type RepoConnectionProviderType = (typeof values.provider_type)[number];

/** The Workers Builds repository connection, with the fields of all of its calls. */
export type RepoConnection = {
  account_id: string;
  repo_connection_uuid: string;
  provider_type?: RepoConnectionProviderType;
  provider_account_id?: string;
  provider_account_name?: string;
  repo_id?: string;
  repo_name?: string;
  grant_id?: string;
  created_on?: string;
  modified_on?: string;
  deleted_on?: string;
};
