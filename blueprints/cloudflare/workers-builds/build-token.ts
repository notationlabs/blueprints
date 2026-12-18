// Generated from build-token.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The Workers Builds build token, with the fields of all of its calls. */
export type BuildToken = {
  account_id: string;
  build_token_uuid: string;
  build_token_name?: string;
  build_token_secret?: string;
  cloudflare_token_id?: string;
  owner_type?: string;
};
