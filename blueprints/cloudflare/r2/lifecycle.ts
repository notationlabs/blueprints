// Generated from lifecycle.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  jurisdiction: ["default", "eu", "us", "fedramp", "fedramp-high"],
  "rules[].deleteObjectsTransition.condition.type": ["Age", "Date"],
  "rules[].abortMultipartUploadsTransition.condition.type": ["Age"],
  "rules[].storageClassTransitions[].condition.type": ["Age", "Date"],
  "rules[].storageClassTransitions[].storageClass": ["InfrequentAccess"],
} as const;

/** The values of `jurisdiction`. */
export type LifecycleConfigurationJurisdiction =
  (typeof values.jurisdiction)[number];

/** The values of `rules[].deleteObjectsTransition.condition.type`. */
export type LifecycleConfigurationRulesDeleteObjectsTransitionConditionType =
  (typeof values)["rules[].deleteObjectsTransition.condition.type"][number];

/** The values of `rules[].abortMultipartUploadsTransition.condition.type`. */
export type LifecycleConfigurationRulesAbortMultipartUploadsTransitionConditionType =
  (typeof values)["rules[].abortMultipartUploadsTransition.condition.type"][number];

/** The values of `rules[].storageClassTransitions[].condition.type`. */
export type LifecycleConfigurationRulesStorageClassTransitionsConditionType =
  (typeof values)["rules[].storageClassTransitions[].condition.type"][number];

/** The values of `rules[].storageClassTransitions[].storageClass`. */
export type LifecycleConfigurationRulesStorageClassTransitionsStorageClass =
  (typeof values)["rules[].storageClassTransitions[].storageClass"][number];

/** The R2 object lifecycle rules, with the fields of all of its calls. */
export type LifecycleConfiguration = {
  account_id: string;
  bucket_name: string;
  jurisdiction: LifecycleConfigurationJurisdiction;
  rules?: Array<{
    id?: string;
    enabled?: boolean;
    conditions?: { prefix?: string };
    deleteObjectsTransition?: {
      condition?: {
        type?: LifecycleConfigurationRulesDeleteObjectsTransitionConditionType;
        maxAge?: number;
        date?: string;
      };
    };
    abortMultipartUploadsTransition?: {
      condition?: {
        type?: LifecycleConfigurationRulesAbortMultipartUploadsTransitionConditionType;
        maxAge?: number;
      };
    };
    storageClassTransitions?: Array<{
      condition?: {
        type?: LifecycleConfigurationRulesStorageClassTransitionsConditionType;
        maxAge?: number;
        date?: string;
      };
      storageClass?: LifecycleConfigurationRulesStorageClassTransitionsStorageClass;
    }>;
  }>;
};
