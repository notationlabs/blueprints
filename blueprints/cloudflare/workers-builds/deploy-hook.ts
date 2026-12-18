// Generated from deploy-hook.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The Workers Builds deploy hook, with the fields of all of its calls. */
export type DeployHook = {
  account_id: string;
  external_script_id: string;
  deploy_hook_uuid: string;
  deploy_hook_name?: string;
  branch?: string;
  created_on?: string;
  modified_on?: string;
  latest_build?: { created_on?: string };
};
