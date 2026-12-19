// Generated from suppression.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "scope.type": ["account", "sending_domain"],
  reason: ["manual", "complaint", "hard_bounce", "soft_bounce", "policy"],
} as const;

/** The values of `scope.type`. */
export type SuppressionScopeType = (typeof values)["scope.type"][number];

/** The values of `reason`. */
export type SuppressionReason = (typeof values.reason)[number];

/** The Email Sending suppression, with the fields of all of its calls. */
export type Suppression = {
  account_id: string;
  id: string;
  email?: string;
  scope?: { type?: SuppressionScopeType; value?: string };
  note?: string;
  expires_at?: string;
  reason?: SuppressionReason;
  read_only?: boolean;
  created_at?: string;
};
