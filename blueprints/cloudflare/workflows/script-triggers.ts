// Generated from script-triggers.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = { "triggers[].targets[].type": ["workflow"] } as const;

/** The values of `triggers[].targets[].type`. */
export type ScriptTriggersTriggersTargetsType =
  (typeof values)["triggers[].targets[].type"][number];

/** The Workflow script triggers, with the fields of all of its calls. */
export type ScriptTriggers = {
  account_id: string;
  script_name: string;
  triggers?: Array<{
    type?: string;
    filter?: Record<string, unknown>;
    targets?: Array<{
      type?: ScriptTriggersTriggersTargetsType;
      script_name?: string;
      workflow_name?: string;
    }>;
  }>;
};
