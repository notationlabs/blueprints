// Generated from deployment.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  strategy: ["percentage"],
  "code_update_strategy.mode": ["immediate", "deferred"],
} as const;

/** The values of `strategy`. */
export type DeploymentStrategy = (typeof values.strategy)[number];

/** The values of `code_update_strategy.mode`. */
export type DeploymentCodeUpdateStrategyMode =
  (typeof values)["code_update_strategy.mode"][number];

/** The Worker deployment, with the fields of all of its calls. */
export type Deployment = {
  account_id: string;
  script_name: string;
  id: string;
  strategy?: DeploymentStrategy;
  versions?: Array<{ version_id?: string; percentage?: number }>;
  annotations?: { "workers/message"?: string; "workers/triggered_by"?: string };
  code_update_strategy?: {
    mode?: DeploymentCodeUpdateStrategyMode;
    max_delay?: number;
  };
  source?: string;
  author_email?: string;
  created_on?: string;
};
