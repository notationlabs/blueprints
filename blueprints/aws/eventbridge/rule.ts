// Generated from rule.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  State: [
    "ENABLED",
    "DISABLED",
    "ENABLED_WITH_ALL_CLOUDTRAIL_MANAGEMENT_EVENTS",
  ],
} as const;

/** The values of `State`. */
export type RuleState = (typeof values.State)[number];

/** The EventBridge rule, with the fields of all of its calls. */
export type Rule = {
  Name: string;
  EventBusName: string;
  EventPattern?: string;
  ScheduleExpression?: string;
  State?: RuleState;
  Description?: string;
  RoleArn?: string;
  Tags?: Array<{ Key?: string; Value?: string }>;
  Arn?: string;
  ManagedBy?: string;
  CreatedBy?: string;
};
