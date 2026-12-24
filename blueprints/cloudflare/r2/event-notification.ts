// Generated from event-notification.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  jurisdiction: ["default", "eu", "us", "fedramp", "fedramp-high"],
  "rules[].actions": [
    "PutObject",
    "CopyObject",
    "DeleteObject",
    "CompleteMultipartUpload",
    "AbortMultipartUpload",
    "LifecycleDeletion",
  ],
} as const;

/** The values of `jurisdiction`. */
export type EventNotificationJurisdiction =
  (typeof values.jurisdiction)[number];

/** The values of `rules[].actions`. */
export type EventNotificationRulesActions =
  (typeof values)["rules[].actions"][number];

/** The R2 event notification rules, with the fields of all of its calls. */
export type EventNotification = {
  account_id: string;
  jurisdiction: EventNotificationJurisdiction;
  bucket_name: string;
  queue_id: string;
  queueName?: string;
  rules?: Array<{
    ruleId?: string;
    createdAt?: string;
    actions?: Array<EventNotificationRulesActions>;
    prefix?: string;
    suffix?: string;
    description?: string;
  }>;
};
