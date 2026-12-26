// Generated from lock.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  jurisdiction: ["default", "eu", "us", "fedramp", "fedramp-high"],
  "rules[].condition.type": ["Age", "Date", "Indefinite"],
} as const;

/** The values of `jurisdiction`. */
export type BucketLockConfigurationJurisdiction =
  (typeof values.jurisdiction)[number];

/** The values of `rules[].condition.type`. */
export type BucketLockConfigurationRulesConditionType =
  (typeof values)["rules[].condition.type"][number];

/** The R2 bucket lock rules, with the fields of all of its calls. */
export type BucketLockConfiguration = {
  account_id: string;
  bucket_name: string;
  jurisdiction: BucketLockConfigurationJurisdiction;
  rules?: Array<{
    id?: string;
    enabled?: boolean;
    prefix?: string;
    condition?: {
      type?: BucketLockConfigurationRulesConditionType;
      maxAgeSeconds?: number;
      date?: string;
    };
  }>;
};
