/* Generated from schema/blueprint.schema.ts by `pok schema`. */

/**
 * How a resource is managed through its provider's API. When a property that records a behaviour is missing, the behaviour isn't recorded. It may not have been tested. A behaviour that is known not to occur has a property that says so, such as `neverReturned`, `createOnly`, `immutable` or `cannotClear`.
 */
export interface Blueprint {
  claims?: Claims;
  /**
   * List each conflicting pair once. A missing citation is not a conflict.
   */
  conflicts?: [Conflict, ...Conflict[]];
  $schema?: string;
  /**
   * Group source locations by URL and basis. Cite locations by ID on each claim.
   */
  sources?: [Source, ...Source[]];
  /**
   * Tests cited by ID in this blueprint. Reuse the ID wherever the same test supports another claim.
   *
   * - Include at least one test.
   */
  tests?: { [key: string]: Test };
  /**
   * The resource's identifier in this repository.
   */
  id: string;
  /**
   * Semantic version of the blueprint. Bumped whenever a recorded fact changes.
   */
  version: string;
  /**
   * Provider name, such as `Cloudflare` or `AWS`.
   */
  provider: string;
  /**
   * Service name, such as `R2` or `Lambda`.
   */
  service: string;
  /**
   * The resource's name in the provider's API model.
   */
  name: string;
  /**
   * Human-readable name of the resource.
   */
  title: string;
  /**
   * Short description of what the resource does.
   */
  summary: string;
  identity: {
    claims?: Claims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
    /**
     * Fields whose combined values uniquely identify a resource.
     */
    fields: [FieldPath, ...FieldPath[]];
    /**
     * Alternative ways to locate candidates without the canonical ID.
     */
    lookups?: [
      {
        /**
         * Match all fields, including the account or parent scope.
         */
        fields: [FieldPath, ...FieldPath[]];
        via: "read" | "list";
        /**
         * At most one match in this scope according to the cited evidence. This does not establish ownership or stability.
         */
        unique: boolean;
        /**
         * A lookup field can change without changing identity.
         */
        mutable?: boolean;
        /**
         * Observed behaviour of the lookup name or title on create, not an exhaustive equivalence rule.
         */
        normalization?:
          "preserve-whitespace" | "trim-or-null" | "reject-uppercase";
        claims: SupportedClaims;
        /**
         * List each conflicting pair once. A missing citation is not a conflict.
         */
        conflicts?: [Conflict, ...Conflict[]];
      },
      ...{
        /**
         * Match all fields, including the account or parent scope.
         */
        fields: [FieldPath, ...FieldPath[]];
        via: "read" | "list";
        /**
         * At most one match in this scope according to the cited evidence. This does not establish ownership or stability.
         */
        unique: boolean;
        /**
         * A lookup field can change without changing identity.
         */
        mutable?: boolean;
        /**
         * Observed behaviour of the lookup name or title on create, not an exhaustive equivalence rule.
         */
        normalization?:
          "preserve-whitespace" | "trim-or-null" | "reject-uppercase";
        claims: SupportedClaims;
        /**
         * List each conflicting pair once. A missing citation is not a conflict.
         */
        conflicts?: [Conflict, ...Conflict[]];
      }[],
    ];
    /**
     * How long after deletion before the same identifier can be reused.
     */
    reuseDelay?: {
      /**
       * Delay in seconds, or `0` if the identifier can be reused immediately.
       */
      seconds: number;
      /**
       * Error returned when creating a resource during the reuse delay.
       */
      error?: ErrorRef;
      claims?: Claims;
      /**
       * List each conflicting pair once. A missing citation is not a conflict.
       */
      conflicts?: [Conflict, ...Conflict[]];
    };
    /**
     * Other behaviours of the resource's identity.
     */
    notes: Note[];
  };
  /**
   * Other resources referenced by fields of this resource.
   */
  referencedResources: {
    /**
     * The `id` of the referenced resource, which may not have a blueprint yet.
     */
    id: string;
    /**
     * The provider's name for the referenced resource.
     */
    name: string;
  }[];
  /**
   * Properties stored on the resource by the provider.
   */
  fields: Field[];
  /**
   * API calls used to manage or interact with the resource.
   */
  calls: Call[];
  /**
   * Lifecycle operations for the resource.
   */
  operations: Operation[];
  /**
   * Calls in `calls` outside `operations`, such as generating short-lived credentials.
   */
  nonLifecycleCalls?: {
    /**
     * Name of a call in `calls`.
     */
    call: string;
    /**
     * What the call is for.
     */
    description: string;
  }[];
  /**
   * Errors the provider can return for this resource's calls.
   */
  errors: Error[];
  /**
   * Provider limits that apply to the resource or its calls.
   */
  limits: Limit[];
}

/**
 * Name each assertion about this object. Cite only the sources and tests supporting that assertion.
 *
 * - Include at least one claim.
 */
export interface Claims {
  [key: string]: Claim;
}

export interface Claim {
  /**
   * A single assertion and the conditions under which it applies.
   */
  statement: string;
  /**
   * Location IDs for material published by the provider.
   */
  provider?: [string, ...string[]];
  /**
   * Location IDs for material published by other authors.
   */
  thirdParty?: [string, ...string[]];
  /**
   * Test IDs for observations under the tested conditions. A passing test alone cannot establish a provider guarantee.
   */
  tests?: [string, ...string[]];
}

export interface Conflict {
  /**
   * Two distinct keys in the same claims object, in either order.
   */
  between: [string, string];
  /**
   * Why the statements disagree under the same conditions.
   */
  reason: string;
}

export interface Source {
  url: string;
  basis?: "specification" | "example" | "implementation";
  /**
   * Map each source ID to the section, property or lines supporting the claim. Each ID must be unique across the blueprint.
   *
   * - Include at least one location.
   */
  locations: { [key: string]: string };
}

/**
 * A test in this repository and the date its assertions passed.
 */
export interface Test {
  /**
   * Path to the test file in this repository.
   */
  path: string;
  /**
   * Name of the test that proves the claim.
   */
  name: string;
  /**
   * Date the test last passed, as `YYYY-MM-DD`.
   */
  verifiedAt: string;
}

/**
 * Dot-separated path to a field, with `[]` for list or map entries, such as `cors.rules[].allowed.origins`.
 */
export type FieldPath = string;

/**
 * - At least one claim must cite a source or test.
 */
export interface SupportedClaims {
  [key: string]: Claim;
}

/**
 * The kind of error.
 */
export type ErrorKind =
  | "refused"
  | "not found"
  | "already exists"
  | "retry"
  | "quota"
  | "invalid input"
  | "permission"
  | "unknown";

/**
 * Reference to an entry in `errors`.
 */
export interface ErrorRef {
  claims?: Claims;
  /**
   * List each conflicting pair once. A missing citation is not a conflict.
   */
  conflicts?: [Conflict, ...Conflict[]];
  /**
   * Provider error code.
   */
  code?: string;
  kind: ErrorKind;
  /**
   * Template of the provider's error message, such as `The bucket you tried to delete ({bucket_name}) is not empty (account {account_id}).`.
   */
  message?: string;
}

/**
 * A provider behaviour that callers need to handle and that isn't captured elsewhere in the blueprint.
 *
 * - A `verified` or `assumed` note must include a claim with supporting evidence.
 * - An `unverified` note must include `testBlockedBy` and `testBlockReason`, and cannot include `appliesTo` or `claims`.
 */
export interface Note {
  /**
   * What the provider does.
   */
  behaviour: string;
  /**
   * Path of the property that this note is about, relative to the object containing `notes`.
   */
  appliesTo?: string;
  /**
   * How well the behaviour is proved. Use `verified` for direct evidence, `assumed` for partial support and `unverified` when the behaviour has no supporting evidence.
   */
  status: "verified" | "assumed" | "unverified";
  claims?: Claims;
  /**
   * List each conflicting pair once. A missing citation is not a conflict.
   */
  conflicts?: [Conflict, ...Conflict[]];
  /**
   * Why the behaviour couldn't be tested.
   */
  testBlockedBy?:
    | "credentials-lack-permission"
    | "account-lacks-feature"
    | "needs-other-partition"
    | "needs-other-region"
    | "provider-error-not-reproducible"
    | "would-exhaust-shared-rate-limit"
    | "needs-long-wait"
    | "needs-older-resource"
    | string;
  /**
   * Details of what prevents testing the behaviour.
   */
  testBlockReason?: string;
}

/**
 * A property stored on the resource, set or read through the resource's API calls. When an enum selects an object variant, use `acceptedWhen` and `requiredWhen` on members whose acceptance or requirement depends on it.
 *
 * - `clearedBy` and `clearRequest` must be set together.
 * - Only an `input` field can have `updatedBy` or `createOnly`. An `output` field that calls change as a side effect has `changedBy`, and one that can't change has `immutable`.
 * - Only an `output` field can have `changedBy` or `immutable`. An `input` field that calls can change has `updatedBy`, and one that can't be changed has `createOnly`.
 * - Only a `sensitive` `output` field can have `issuance` or `rotation`.
 * - `createOnly` says that no call changes the field, so a field with it has no `updatedBy`.
 * - `immutable` says that no call changes the field, so a field with it has no `changedBy`.
 * - `neverReturned` says that no call returns the field, so a field with it has no `returnedBy`, `readWhenNeverSet` or `omittedFromResponseWhen`.
 * - `cannotClear` says that no call removes the field's value, so a field with it has no `clearedBy`.
 * - `fields` is required when `type` is `object`, `list<object>`, `map<string, object>`, or `map<string, map<string, object>>`, and disallowed otherwise.
 * - `uniqueBy` is only allowed on `list<object>` fields.
 * - A `string` field with fixed `values` must use type `enum`.
 */
export interface Field {
  claims?: Claims;
  /**
   * List each conflicting pair once. A missing citation is not a conflict.
   */
  conflicts?: [Conflict, ...Conflict[]];
  /**
   * The property's name in the provider's API model.
   */
  name: string;
  /**
   * What the field is for.
   */
  description?: string;
  /**
   * The type of the field's value: a scalar type, such as `string`, a list or map of one, such as `list<string>` or `map<string, string>`, or a map of maps of one, such as `map<string, map<string, string>>`.
   */
  type: string;
  /**
   * Nested fields of an `object`, `list<object>`, `map<string, object>`, or `map<string, map<string, object>>`.
   */
  fields?: Field[];
  /**
   * Allowed values for the field. Keep documented values even when the test account lacks access to them.
   */
  values?: [string, ...string[]];
  /**
   * Values of an `enum` field that reads can return and requests can't send, such as a kind that only the provider gives. Show both a read returning the value and a rejected request that sends it. Record the refusal in `rejectedInputs`. Note: the client's request types leave them out, and its response and resource types keep them.
   */
  readOnlyValues?: {
    /**
     * Values in the field's `values` that requests can't send.
     */
    values: [string, ...string[]];
    claims?: Claims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
  /**
   * Each read returns the object that has this `enum` field as one of the variants that a request's type gives it: with the members that the field's value requires, and only those that it accepts. Send and read back every variant before making this claim. Note: the client's response types give the object the same union as its request types. Its resource type stays one type.
   */
  preservesVariantsOnRead?: {
    claims?: Claims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
  /**
   * Validation rules on the value, such as length, pattern, range, or item count.
   */
  constraints?: string;
  /**
   * Link the field that represents a sub-resource to its blueprint. For a collection, put the link on the list or map itself, such as `Tags.Items` rather than its wrapper `Tags`.
   */
  subResource?: SubResource;
  /**
   * The resource that the field's value identifies.
   */
  references?: {
    /**
     * The `id` of a resource in `referencedResources`.
     */
    resource: string;
    /**
     * Referenced field on the target resource.
     */
    field: FieldPath;
    /**
     * Apply this link only when the condition matches. Test each entry separately using the resulting resource state. Use `true` and `false` as strings for boolean fields.
     */
    when?: Condition;
    /**
     * Provider behaviour when the referenced resource doesn't exist.
     */
    whenMissing?: {
      result: "refused" | "accepted";
      /**
       * The only calls with this behaviour. Omit when it isn't recorded whether each call that sets the field has it. At least one of them does.
       */
      calls?: [string, ...string[]];
      /**
       * Every call that sets the field has this behaviour. The proof shows it for each of them.
       */
      everySetter?: {
        claims: SupportedClaims;
        /**
         * List each conflicting pair once. A missing citation is not a conflict.
         */
        conflicts?: [Conflict, ...Conflict[]];
      };
      /**
       * Error returned when the call is refused.
       */
      error?: ErrorRef;
      claims?: Claims;
      /**
       * List each conflicting pair once. A missing citation is not a conflict.
       */
      conflicts?: [Conflict, ...Conflict[]];
    };
    /**
     * How the resource behaves after the referenced resource is deleted.
     */
    whenDeleted?: Note;
  };
  /**
   * The value is a secret that the provider stores on the resource. Note: a secret that a call returns without storing it, such as short-lived credentials, is an unmapped name with `sensitive` instead.
   */
  sensitive?: true;
  /**
   * Who sets the field.
   */
  role: "input" | "output";
  /**
   * Calls that reject requests missing this field, whether to write the field or identify the resource. An SDK type alone cannot show that the provider rejects omission. Note: it isn't recorded that a call outside the list needs the field, so the client lets a caller leave it out.
   */
  requiredBy?: [
    {
      /**
       * Name of the call in `calls`.
       */
      call: string;
      /**
       * Error returned when the field is omitted.
       */
      error?: ErrorRef;
      claims?: Claims;
      /**
       * List each conflicting pair once. A missing citation is not a conflict.
       */
      conflicts?: [Conflict, ...Conflict[]];
    },
    ...{
      /**
       * Name of the call in `calls`.
       */
      call: string;
      /**
       * Error returned when the field is omitted.
       */
      error?: ErrorRef;
      claims?: Claims;
      /**
       * List each conflicting pair once. A missing citation is not a conflict.
       */
      conflicts?: [Conflict, ...Conflict[]];
    }[],
  ];
  /**
   * Condition under which the provider requires this field.
   */
  requiredWhen?: RequiredCondition;
  /**
   * Combinations of entry fields that must be unique across the list.
   */
  uniqueBy?: [
    {
      /**
       * Field paths within each entry, such as `id` or `condition.type`. Duplicate entries are rejected when all listed fields match.
       */
      fields: [string, ...string[]];
      /**
       * Error returned on duplicate entries.
       */
      error?: ErrorRef;
      claims?: Claims;
      /**
       * List each conflicting pair once. A missing citation is not a conflict.
       */
      conflicts?: [Conflict, ...Conflict[]];
    },
    ...{
      /**
       * Field paths within each entry, such as `id` or `condition.type`. Duplicate entries are rejected when all listed fields match.
       */
      fields: [string, ...string[]];
      /**
       * Error returned on duplicate entries.
       */
      error?: ErrorRef;
      claims?: Claims;
      /**
       * List each conflicting pair once. A missing citation is not a conflict.
       */
      conflicts?: [Conflict, ...Conflict[]];
    }[],
  ];
  /**
   * Condition under which the provider accepts this field.
   */
  acceptedWhen?: Condition;
  /**
   * Input values the provider rejects for this field.
   */
  rejectedInputs?: RejectedInput[];
  /**
   * Calls that set this field when creating the resource.
   */
  setOnCreateBy?: Calls;
  /**
   * Calls with which a caller can change this input field after the resource is created. Omit when this isn't recorded, which doesn't mean that the field can't be changed. Note: an input field that no call can change has `createOnly` instead.
   */
  updatedBy?: CallRefs;
  /**
   * No call can change this input field once the resource is created. Changing the value needs the resource to be replaced. A missing update operation alone does not prove this.
   */
  createOnly?: true;
  /**
   * Calls that set this field on create and ignore it when updating an existing resource. The field stays unchanged on update whether it is sent or omitted, regardless of `onOmittedFields`. Each call must be in `setOnCreateBy`, not `updatedBy` or `clearedBy`.
   */
  ignoredOnUpdateBy?: {
    /**
     * Calls in `setOnCreateBy` that ignore this field on update.
     */
    calls: Calls;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
    /**
     * Sources or tests proving each call ignores this field on update. A test sets the field on create, runs the call with a different value and again with the field omitted, and checks after each that the initial value is unchanged.
     */
    claims: SupportedClaims;
  };
  /**
   * Calls that change the value of this output field as a side effect. Omit when this isn't recorded. A consumer must then assume that any update of the resource may change the field. Note: an output field that can't change has `immutable` instead.
   */
  changedBy?: CallRefs;
  /**
   * Availability of a sensitive output after create, independent of resource read lag.
   */
  issuance?: {
    propagation: "eventual" | "immediate";
    /**
     * The recorded returnedBy calls are exhaustive for this credential.
     */
    onlyReturnedBy: boolean;
    claims: SupportedClaims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
  /**
   * Effect of rotating this sensitive output. Omission means unknown.
   */
  rotation?: {
    /**
     * Call that returns a replacement credential.
     */
    call: string;
    preservesIdentity: boolean;
    invalidatesPrevious: boolean;
    propagation?: "eventual" | "immediate";
    claims: SupportedClaims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
  /**
   * The output field is set when the resource is created, and keeps its value until the resource is deleted. No call changes it, and neither does a change made elsewhere, such as to a setting of the account. Omit when this isn't recorded. A consumer must then assume that any update of the resource may change the field. Note: an input field that can't be changed has `createOnly` instead.
   */
  immutable?: {
    /**
     * What the proof covers, such as the calls that the test makes between its reads.
     */
    note?: string;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
    /**
     * Sources and tests that show that the value doesn't change. Change the resource through every update call and compare the field before and after each change. For an identity field, finding the resource by the same key also counts. Rule out changes to any underlying value elsewhere. Omit this claim for resources without updates or values assigned after creation.
     */
    claims: SupportedClaims;
  };
  /**
   * What the calls in `updatedBy` do to map or list entries omitted from the request.
   */
  onOmittedEntries?: {
    entries: "kept" | "removed";
    claims?: Claims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
  /**
   * Calls that support optimistic concurrency using this field. The provider rejects the call if the sent value doesn't match the resource's current value.
   */
  precondition?: {
    /**
     * Calls that accept this field as a precondition.
     */
    calls: string[];
    /**
     * Error returned when the precondition fails.
     */
    error?: ErrorRef;
    claims?: Claims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
  /**
   * Calls that remove this field's value.
   */
  clearedBy?: Calls;
  /**
   * How the calls in `clearedBy` are asked to remove the field's value.
   *
   * - `clearRequest` must set exactly one of `value`, `omit`, and `removes`.
   */
  clearRequest?: {
    /**
     * JSON value sent to clear the field.
     */
    value?: string;
    /**
     * Omit the field from the request to clear it.
     */
    omit?: true;
    /**
     * The call itself deletes the value, such as deleting a policy.
     */
    removes?: true;
    claims?: Claims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
  /**
   * Once set, the field's value can't be removed by any call, so removing it needs the resource to be replaced. Test every removal method the API suggests, including omission, null or an empty string where applicable. Record side effects in a note. A field with `clearedBy` has no `cannotClear`.
   */
  cannotClear?: {
    claims?: Claims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
  /**
   * Calls that return this field, with which a consumer can read it. Another call may return it too, when the call's `returns` map the field. Omit when this isn't recorded. Note: a field that no call returns has `neverReturned` instead.
   */
  returnedBy?: CallRefs;
  /**
   * No call returns this field as a value of its own, so a consumer can't read it back to compare it.
   */
  neverReturned?: {
    /**
     * Where an answer shows the value in another form, such as a queue's name inside its URL.
     */
    note?: string;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
    /**
     * Sources and tests that show that the answers leave the field out, for each call in `calls` that reads or changes the resource. Set a distinct value and check that each response omits both the field name and its value.
     */
    claims: SupportedClaims;
  };
  /**
   * What reads return when the field was never set.
   *
   * - `readWhenNeverSet` must set exactly one of `value`, `omitted`, and `assigned`.
   */
  readWhenNeverSet?: {
    /**
     * Default value returned by reads.
     */
    value?: string;
    /**
     * Read responses omit the field.
     */
    omitted?: true;
    /**
     * Provider assigns a dynamic value.
     */
    assigned?: true;
    note?: string;
    claims?: Claims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
  /**
   * When a read's answer leaves the field out although the field has a value, such as while the resource is being created. Note: the field keeps its `readWhenNeverSet`, which says what reads return when no caller has set it.
   */
  omittedFromResponseWhen?: string;
  /**
   * Returned by a call, but missing from the provider's API model.
   */
  missingFromApiModel?: true;
  /**
   * Calls that fail while this output field has one of the listed values.
   */
  blocksCalls?: {
    /**
     * Values of this field that block the calls.
     */
    values: string[];
    /**
     * Calls that fail.
     */
    calls: string[];
    claims?: Claims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
  /**
   * Other behaviours of the field.
   */
  notes: Note[];
}

/**
 * A condition on the value of another field. It tests the field's value after the call: the value that the call sends or, when the call leaves the field out and the resource keeps it, the resource's current value.
 *
 * - A condition must set exactly one of `is`, `not`, `set`, and `unset`.
 */
export interface Condition {
  /**
   * Field this condition tests.
   */
  field: FieldPath;
  /**
   * Matches when the field has one of these values.
   */
  is?: string[];
  /**
   * Matches when the field has none of these values.
   */
  not?: string[];
  /**
   * Matches when the field is set.
   */
  set?: true;
  /**
   * Matches when the field is unset.
   */
  unset?: true;
  claims?: Claims;
  /**
   * List each conflicting pair once. A missing citation is not a conflict.
   */
  conflicts?: [Conflict, ...Conflict[]];
}

/**
 * Where a sub-resource field gets its value.
 */
export type SubResourceMapping =
  | {
      /**
       * Path from a top-level field of the parent, such as `ARN` or `Tags.Items[].Key`. A list or map entry must belong to the linked collection or an enclosing collection.
       */
      parent: FieldPath;
      /**
       * Field in the sub-resource blueprint.
       */
      child: FieldPath;
      /**
       * Use the key of this map entry instead of its value. `parent` must name the linked map or an enclosing map.
       */
      mapKey?: true;
    }
  | {
      /**
       * Name of the request template that builds the child field from this parent's fields. Define the template on the mapped request property in the sub-resource blueprint.
       */
      builderFunction: string;
      /**
       * Field in the sub-resource blueprint.
       */
      child: FieldPath;
    };

/**
 * The resource represented by this field or by each entry in a list or map. Each parent links to the same blueprint when the provider uses the same calls to manage the sub-resource.
 */
export interface SubResource {
  /**
   * The ID of the sub-resource blueprint.
   */
  blueprintId: string;
  /**
   * Apply this link only when the condition matches. Test each entry separately using the resulting resource state. Use `true` and `false` as strings for boolean fields.
   */
  when?: Condition;
  /**
   * Map every identity field and every other property the parent supplies. Map each child field once. For a collection, at least one identity field must come from the entry or its map key.
   */
  mappings: [SubResourceMapping, ...SubResourceMapping[]];
}

/**
 * A condition on the value of another field under which the provider requires this field. It tests the field's value after the call: the value that the call sends or, when the call leaves the field out and the resource keeps it, the resource's current value.
 *
 * - A condition must set exactly one of `is`, `not`, `set`, and `unset`.
 */
export interface RequiredCondition {
  /**
   * Field this condition tests.
   */
  field: FieldPath;
  /**
   * Matches when the field has one of these values.
   */
  is?: string[];
  /**
   * Matches when the field has none of these values.
   */
  not?: string[];
  /**
   * Matches when the field is set.
   */
  set?: true;
  /**
   * Matches when the field is unset.
   */
  unset?: true;
  claims?: Claims;
  /**
   * List each conflicting pair once. A missing citation is not a conflict.
   */
  conflicts?: [Conflict, ...Conflict[]];
  /**
   * Error returned when the field is omitted.
   */
  error?: ErrorRef;
}

/**
 * Input values the provider rejects for this field.
 *
 * - A rejected input has `calls` or `everySetter`, or neither when it isn't recorded which setters reject the values.
 * - A rejected input proved by `tests` must include `error.message`.
 */
export interface RejectedInput {
  /**
   * The rejected value, or a description of the values that are rejected.
   */
  valueOrPattern: string;
  /**
   * Condition on another field under which these values are rejected.
   */
  when?: Condition;
  /**
   * The only calls that reject these values. Omit when it isn't recorded whether each call that sets the field rejects them. At least one of them does. Note: the `error` names an entry in the `errors` of the blueprint that lists each call.
   */
  calls?: CallRefs;
  /**
   * Every call that sets the field rejects these values. Send the values through each call in `setOnCreateBy` and `updatedBy` to prove this.
   */
  everySetter?: {
    claims: SupportedClaims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
  /**
   * Error returned by the provider.
   */
  error: ErrorRef;
  claims?: Claims;
  /**
   * List each conflicting pair once. A missing citation is not a conflict.
   */
  conflicts?: [Conflict, ...Conflict[]];
}

/**
 * A call, by its name in `calls`, or by `blueprintId` and `call` when another blueprint of the same service lists it. The call must identify this resource through a request template or a field mapped by a `subResource` link.
 */
export type CallRef =
  | string
  | {
      /**
       * The `id` of another blueprint of the same service, which lists the call.
       */
      blueprintId: string;
      /**
       * Name of a call in that blueprint's `calls`.
       */
      call: string;
    };

/**
 * Calls, which may include calls that another blueprint of the service lists.
 */
export type CallRefs = [CallRef, ...CallRef[]];

/**
 * Names of calls in `calls`.
 */
export type Calls = [string, ...string[]];

/**
 * A call to the provider's API.
 *
 * - REST calls (method and path) must set `clientFunction`, and non-REST calls cannot.
 */
export interface Call {
  /**
   * The call's name in the provider's API model, such as `CreateQueue`. For REST APIs, use the HTTP method and path, such as `GET /accounts/{account_id}/workers/scripts`.
   */
  name: string;
  /**
   * Name of the generated client's function for a REST call, such as `getCustomDomain`. Must be unique within the service.
   */
  clientFunction?: string;
  /**
   * The provider's API model doesn't list the call.
   */
  missingFromApiModel?: true;
  /**
   * Properties sent in the call's request.
   */
  sends: (Mapping | Unmapped)[];
  /**
   * Top-level request properties that are individually optional but cannot all be omitted. Show the refusal when all are absent and a successful request with each alternative on its own.
   */
  requiresAtLeastOneOf?: string[];
  /**
   * Choices the request must make independently. Each property belongs to at most one set across all choices and requiresAtLeastOneOf. Show that each complete alternative succeeds and that missing, partial and combined alternatives fail.
   */
  inputChoices?: [
    {
      /**
       * Mutually exclusive sets of top-level request properties. Supply every property in exactly one set, such as an index ARN or both the bucket and index names.
       */
      oneOf: [string, ...string[]][];
    },
    ...{
      /**
       * Mutually exclusive sets of top-level request properties. Supply every property in exactly one set, such as an index ARN or both the bucket and index names.
       */
      oneOf: [string, ...string[]][];
    }[],
  ];
  /**
   * Properties returned in the call's response.
   */
  returns: (AnswerMapping | AnswerUnmapped)[];
  /**
   * Request property that accepts the pagination token for the next page.
   */
  pageParameter?: string;
  /**
   * What the provider does to fields omitted from the request. Note: fields with this call in `ignoredOnUpdateBy.calls` stay unchanged when omitted.
   */
  onOmittedFields?: "kept" | "removed";
  /**
   * What the call returns when the resource doesn't exist.
   *
   * - `notFound` must set exactly one of `error`, `emptyListAt`, and `succeeds`.
   */
  notFound?: {
    /**
     * Error returned when the resource doesn't exist.
     */
    error?: ErrorRef;
    /**
     * Response property that returns an empty list.
     */
    emptyListAt?: string;
    /**
     * The call succeeds.
     */
    succeeds?: true;
    claims?: Claims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
  /**
   * Permissions required to make the call, such as `events:PutRule; iam:PassRole with RoleArn`.
   */
  permission?: string;
  claims?: Claims;
  /**
   * List each conflicting pair once. A missing citation is not a conflict.
   */
  conflicts?: [Conflict, ...Conflict[]];
  /**
   * Other behaviours of the call.
   */
  notes?: Note[];
}

/**
 * A mapping between a call's request or response and a field.
 */
export interface Mapping {
  claims?: Claims;
  /**
   * List each conflicting pair once. A missing citation is not a conflict.
   */
  conflicts?: [Conflict, ...Conflict[]];
  /**
   * Path to the property in the request or response, such as `result.id` or `logGroups[].arn`. Use `$` for the whole body, `[]` for list items, `[n]` for a list index, and `{field}` for a response map keyed by a sent field. Note: a call that carries many resources, such as a call that deletes many at once, maps the identity fields inside the list, such as `ids[]` or `$[]`.
   */
  path: string;
  /**
   * The field that this path maps to.
   */
  field: FieldPath;
  /**
   * How the value is built from fields, one form for each resource that the call takes, such as the ARN of an API and of its stage. Note: the generated client exports a function for each that builds the value. Only used in `sends`, on a `string`.
   */
  template?: [Template, ...Template[]];
  /**
   * Description of what is sent or returned at this path.
   */
  text?: string;
  /**
   * Part of the HTTP request containing this property. Omit when the property is in the body.
   */
  in?: RequestPart;
  /**
   * The query parameter is sent as a comma-separated list, such as `scopes=a,b`, rather than repeated for each entry. Test with multiple entries and check that the provider used entries beyond the first. Only used in `sends`.
   */
  commaSeparated?: true;
}

/**
 * A form of a value that a call is sent, built from fields.
 */
export interface Template {
  /**
   * The value, with a placeholder in braces for each part that varies, such as `arn:aws:apigateway:{region}::/apis/{ApiId}`. A placeholder names a top-level field of the resource, of type `string`, `enum`, `integer`, `long` or `number`, or `region` or `account`, the client's region and account.
   */
  value: string;
  /**
   * The `id` of the blueprint of the service whose fields the placeholders name. Omit for the blueprint that lists the call.
   */
  blueprintId?: string;
  /**
   * Name of the function that the generated client exports to build the value, such as `apiArn`. Must name one form within the service.
   */
  builderFunction: string;
}

export type RequestPart = "path" | "query" | "header" | "part";

/**
 * A property in a call's request or response that doesn't map to a field.
 */
export interface Unmapped {
  claims?: Claims;
  /**
   * List each conflicting pair once. A missing citation is not a conflict.
   */
  conflicts?: [Conflict, ...Conflict[]];
  /**
   * Path to the property in the request or response, using the same syntax as a mapping path. Use the API model or provider reference to identify the members. Extend an unmapped object or list path to describe its members, such as `dataSources[].name` or `QueueUrls[]`.
   */
  path: string;
  /**
   * The type of the value.
   */
  type: string;
  /**
   * Description of what is sent or returned at this path.
   */
  text?: string;
  /**
   * Allowed values when `type` is `enum`.
   */
  values?: [string, ...string[]];
  /**
   * When the response omits this property, such as a pagination cursor on the last page. Only used in `returns`. An unmapped `object` with `omittedFromResponseWhen` or `nullWhen` can contain names that map fields. For example, Lambda's reads leave out `Configuration.ImageConfigResponse` for a Zip function, and it contains `ImageConfig`, which maps a field.
   */
  omittedFromResponseWhen?: string;
  /**
   * The call rejects requests that omit this property. On a nested member, the parent object or list must include the member. Only used in `sends`.
   */
  required?: true;
  /**
   * Fixed value sent in every request without caller input. Only used in `sends`.
   */
  const?: string | number | boolean;
  /**
   * Part of the HTTP request containing this property. Omit when the property is in the body.
   */
  in?: RequestPart;
  /**
   * The query parameter is sent as a comma-separated list, such as `scopes=a,b`, rather than repeated for each entry. Test with multiple entries and check that the provider used entries beyond the first. Only used in `sends`.
   */
  commaSeparated?: true;
  /**
   * How the value is built from fields, one form for each resource that the call takes, such as the ARN of an API and of its stage. Note: the generated client exports a function for each that builds the value. Only used in `sends`, on a `string`.
   */
  template?: [Template, ...Template[]];
}

/**
 * A mapping between a call's response and a field.
 */
export interface AnswerMapping {
  claims?: Claims;
  /**
   * List each conflicting pair once. A missing citation is not a conflict.
   */
  conflicts?: [Conflict, ...Conflict[]];
  /**
   * Path to the property in the request or response, such as `result.id` or `logGroups[].arn`. Use `$` for the whole body, `[]` for list items, `[n]` for a list index, and `{field}` for a response map keyed by a sent field. Note: a call that carries many resources, such as a call that deletes many at once, maps the identity fields inside the list, such as `ids[]` or `$[]`.
   */
  path: string;
  /**
   * The field that this path maps to.
   */
  field: FieldPath;
  /**
   * Description of what is sent or returned at this path.
   */
  text?: string;
  /**
   * Part of the HTTP response containing this property. Omit when the property is in the body.
   */
  in?: "header";
  /**
   * The query parameter is sent as a comma-separated list, such as `scopes=a,b`, rather than repeated for each entry. Test with multiple entries and check that the provider used entries beyond the first. Only used in `sends`.
   */
  commaSeparated?: true;
  /**
   * When the response has this property with the value `null`, such as a category that some entries don't have, or a token's name when the name sent was only whitespace. Record this only on calls proved to return null. Note: the client's type of the property allows `null`.
   */
  nullWhen?: string;
}

/**
 * A property in a call's response that doesn't map to a field. For a Cloudflare endpoint that returns either an octet stream or a JSON envelope, describe the stream as a binary `$` with `omittedFromResponseWhen` and the JSON response under `result`.
 */
export interface AnswerUnmapped {
  claims?: Claims;
  /**
   * List each conflicting pair once. A missing citation is not a conflict.
   */
  conflicts?: [Conflict, ...Conflict[]];
  /**
   * Path to the property in the request or response, using the same syntax as a mapping path. Use the API model or provider reference to identify the members. Extend an unmapped object or list path to describe its members, such as `dataSources[].name` or `QueueUrls[]`.
   */
  path: string;
  /**
   * The type of the value.
   */
  type: string;
  /**
   * Description of what is sent or returned at this path.
   */
  text?: string;
  /**
   * Allowed values when `type` is `enum`.
   */
  values?: [string, ...string[]];
  /**
   * When the response omits this property, such as a pagination cursor on the last page. Only used in `returns`. An unmapped `object` with `omittedFromResponseWhen` or `nullWhen` can contain names that map fields. For example, Lambda's reads leave out `Configuration.ImageConfigResponse` for a Zip function, and it contains `ImageConfig`, which maps a field.
   */
  omittedFromResponseWhen?: string;
  /**
   * The call rejects requests that omit this property. On a nested member, the parent object or list must include the member. Only used in `sends`.
   */
  required?: true;
  /**
   * Fixed value sent in every request without caller input. Only used in `sends`.
   */
  const?: string | number | boolean;
  /**
   * Part of the HTTP response containing this property. Omit when the property is in the body.
   */
  in?: "header";
  /**
   * The query parameter is sent as a comma-separated list, such as `scopes=a,b`, rather than repeated for each entry. Test with multiple entries and check that the provider used entries beyond the first. Only used in `sends`.
   */
  commaSeparated?: true;
  /**
   * How the value is built from fields, one form for each resource that the call takes, such as the ARN of an API and of its stage. Note: the generated client exports a function for each that builds the value. Only used in `sends`, on a `string`.
   */
  template?: [Template, ...Template[]];
  /**
   * The value is a secret that the call returns without storing it, such as short-lived credentials. Only used on calls in `nonLifecycleCalls`. Note: a secret that the provider stores on the resource is a field with `sensitive`.
   */
  sensitive?: true;
  /**
   * When the response has this property with the value `null`, such as a category that some entries don't have, or a token's name when the name sent was only whitespace. Record this only on calls proved to return null. Note: the client's type of the property allows `null`.
   */
  nullWhen?: string;
}

export interface Operation {
  claims?: Claims;
  /**
   * List each conflicting pair once. A missing citation is not a conflict.
   */
  conflicts?: [Conflict, ...Conflict[]];
  name: "create" | "read" | "update" | "delete" | "list";
  /**
   * Steps of the operation. Array order has no meaning. Use `dependsOn` to express required ordering.
   */
  steps: [Step, ...Step[]];
  /**
   * Provider behaviour when a create request matches an existing identifier or lookup.
   *
   * - `onCreateIfExists` cannot be empty.
   */
  onCreateIfExists?: {
    /**
     * Outcome when the request matches the existing resource.
     */
    sameInput?: CreateResult;
    /**
     * Outcome when the request differs from the existing resource.
     */
    differentInput?: CreateResult;
    /**
     * Error returned when the request is refused.
     */
    error?: ErrorRef;
    claims?: Claims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
  /**
   * How long after the operation a read can still return stale state.
   */
  readLag?: {
    /**
     * Reported delay in seconds. Zero can mean no lag was observed; a test is not a guaranteed upper bound.
     */
    seconds: number;
    claims?: Claims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
  /**
   * Other behaviours of the operation.
   */
  notes: Note[];
}

/**
 * A step in an operation.
 */
export interface Step {
  claims?: Claims;
  /**
   * List each conflicting pair once. A missing citation is not a conflict.
   */
  conflicts?: [Conflict, ...Conflict[]];
  /**
   * Calls that can perform this step. The caller makes one of them.
   */
  oneOfCalls: Calls;
  /**
   * Condition under which this step runs, such as `tags are removed`. Omit when no condition is recorded. The caller then runs the step.
   */
  when?: string;
  /**
   * Calls in the same operation that must complete before this step. Cite a test or source showing that this step fails or behaves differently when run first. Skipped conditional steps don't block this step. Omit when no required ordering is recorded.
   */
  dependsOn?: {
    /**
     * Names of the prerequisite calls.
     *
     * - Prerequisite calls must be unique.
     */
    calls: [string, ...string[]];
    claims: SupportedClaims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
  /**
   * Read call to poll after this step until a field reaches a target value or is absent. Record measured delays in a note. The caller chooses the timeout.
   */
  poll?: {
    /**
     * Read call to poll.
     */
    call: string;
    /**
     * Field checked in each poll response.
     */
    field: FieldPath;
    /**
     * Field values that indicate the step succeeded, or `{ absent: true }` when the step succeeded once the poll response leaves the field out.
     */
    succeedsWhen:
      | string[]
      | {
          /**
           * The poll response leaves the field out.
           */
          absent: true;
        };
    /**
     * Field values that indicate the operation failed.
     */
    failsWhen?: string[];
    claims?: Claims;
    /**
     * List each conflicting pair once. A missing citation is not a conflict.
     */
    conflicts?: [Conflict, ...Conflict[]];
  };
}

export type CreateResult = "refused" | "duplicate" | "kept" | "changed";

/**
 * An error the provider can return. Entries with the same code and kind must have different message templates and explicitly name disjoint sets of calls.
 *
 * - An error has `calls` or `everyCall`, or neither when it isn't recorded which calls can return it.
 * - An error with `withoutCode` has no `code`.
 */
export type Error =
  | {
      /**
       * The provider doesn't allow the call in the resource's current state.
       */
      kind: "refused";
      /**
       * Why the provider refuses the call.
       */
      reason?: string;
      /**
       * Provider error code. Omit when it isn't recorded. Note: an error whose answer has no code has `withoutCode` instead. An entry with a `status` and no `code`, `withoutCode` or `message` describes any error with that status, whatever its code, that no other entry describes.
       */
      code?: string;
      /**
       * The provider's answer has no error code.
       */
      withoutCode?: {
        claims: SupportedClaims;
        /**
         * List each conflicting pair once. A missing citation is not a conflict.
         */
        conflicts?: [Conflict, ...Conflict[]];
      };
      /**
       * Template of the provider's error message, such as `The bucket you tried to delete ({bucket_name}) is not empty (account {account_id}).`.
       */
      message?: string;
      /**
       * HTTP status code.
       */
      status?: number;
      /**
       * The only calls that can return this error. Omit when it isn't recorded which calls can return it. Note: an error that every call can return has `everyCall` instead.
       */
      calls?: [string, ...string[]];
      /**
       * Every call in `calls` of the blueprint can return this error. The proof covers each of them, such as an API model that gives the error for each call. A service-wide list of possible errors is insufficient.
       */
      everyCall?: {
        claims: SupportedClaims;
        /**
         * List each conflicting pair once. A missing citation is not a conflict.
         */
        conflicts?: [Conflict, ...Conflict[]];
      };
      /**
       * The error is returned by the provider but missing from its API model.
       */
      missingFromApiModel?: true;
      claims?: Claims;
      /**
       * List each conflicting pair once. A missing citation is not a conflict.
       */
      conflicts?: [Conflict, ...Conflict[]];
      /**
       * Whether the call may have modified the resource despite returning this error.
       */
      callMayHaveApplied?: {
        /**
         * `true` if the call may have modified the resource, `false` if it had no effect.
         */
        value: boolean;
        claims?: Claims;
        /**
         * List each conflicting pair once. A missing citation is not a conflict.
         */
        conflicts?: [Conflict, ...Conflict[]];
      };
      /**
       * Other behaviours of the error.
       */
      notes?: Note[];
    }
  | {
      kind:
        | "not found"
        | "already exists"
        | "retry"
        | "quota"
        | "invalid input"
        | "permission"
        | "unknown";
      /**
       * Provider error code. Omit when it isn't recorded. Note: an error whose answer has no code has `withoutCode` instead. An entry with a `status` and no `code`, `withoutCode` or `message` describes any error with that status, whatever its code, that no other entry describes.
       */
      code?: string;
      /**
       * The provider's answer has no error code.
       */
      withoutCode?: {
        claims: SupportedClaims;
        /**
         * List each conflicting pair once. A missing citation is not a conflict.
         */
        conflicts?: [Conflict, ...Conflict[]];
      };
      /**
       * Template of the provider's error message, such as `The bucket you tried to delete ({bucket_name}) is not empty (account {account_id}).`.
       */
      message?: string;
      /**
       * HTTP status code.
       */
      status?: number;
      /**
       * The only calls that can return this error. Omit when it isn't recorded which calls can return it. Note: an error that every call can return has `everyCall` instead.
       */
      calls?: [string, ...string[]];
      /**
       * Every call in `calls` of the blueprint can return this error. The proof covers each of them, such as an API model that gives the error for each call. A service-wide list of possible errors is insufficient.
       */
      everyCall?: {
        claims: SupportedClaims;
        /**
         * List each conflicting pair once. A missing citation is not a conflict.
         */
        conflicts?: [Conflict, ...Conflict[]];
      };
      /**
       * The error is returned by the provider but missing from its API model.
       */
      missingFromApiModel?: true;
      claims?: Claims;
      /**
       * List each conflicting pair once. A missing citation is not a conflict.
       */
      conflicts?: [Conflict, ...Conflict[]];
      /**
       * Whether the call may have modified the resource despite returning this error.
       */
      callMayHaveApplied?: {
        /**
         * `true` if the call may have modified the resource, `false` if it had no effect.
         */
        value: boolean;
        claims?: Claims;
        /**
         * List each conflicting pair once. A missing citation is not a conflict.
         */
        conflicts?: [Conflict, ...Conflict[]];
      };
      /**
       * Other behaviours of the error.
       */
      notes?: Note[];
    };

/**
 * A limit that applies to a call or to the resource as a whole.
 */
export interface Limit {
  /**
   * What the limit applies to.
   */
  scope: "resource" | "call";
  /**
   * What is counted or measured.
   */
  measure: string;
  /**
   * Maximum allowed amount, including units.
   */
  max: string;
  /**
   * Error returned when the limit is exceeded.
   */
  error?: ErrorRef;
  /**
   * Whether the provider can raise the limit on request.
   */
  adjustable?: boolean;
  claims?: Claims;
  /**
   * List each conflicting pair once. A missing citation is not a conflict.
   */
  conflicts?: [Conflict, ...Conflict[]];
}
