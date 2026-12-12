/* Generated from schema/blueprint.ts by `pok schema`. */

/**
 * How a resource is managed through its provider's API.
 */
export interface Blueprint {
  $schema?: string;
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
    /**
     * Field or fields whose combined values uniquely identify a resource.
     */
    key: FieldPath | [FieldPath, ...FieldPath[]];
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
      proof?: Proof;
    };
    /**
     * Other behaviours of the resource's identity.
     */
    notes: Note[];
  };
  /**
   * Other resources referenced by fields of this resource.
   */
  related: {
    /**
     * The `id` of the related resource.
     */
    id: string;
    /**
     * The provider's name for the related resource.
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
  otherCalls?: {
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
 * Dot-separated path to a field, with `[]` for list or map entries, such as `cors.rules[].allowed.origins`.
 */
export type FieldPath = string;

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
  /**
   * Provider error code. Omit when unknown.
   */
  code?: string;
  kind: ErrorKind;
  /**
   * Template of the provider's error message, such as `The bucket you tried to delete ({bucket_name}) is not empty (account {account_id}).`.
   */
  message?: string;
}

/**
 * Sources and tests that prove a behaviour.
 */
export interface Proof {
  source?: Source;
  /**
   * Tests that prove the behaviour.
   */
  tests?: [Test, ...Test[]];
  /**
   * Source whose claim is disproved by a test.
   */
  contradicts?: Source;
}

/**
 * URL of the provider's docs, API model, or source code.
 */
export type Source = string;

/**
 * A test in this repository. A test outranks a source that disagrees with it.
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
 * A provider behaviour that callers need to handle and that isn't captured elsewhere in the blueprint.
 */
export interface Note {
  /**
   * What the provider does.
   */
  behaviour: string;
  /**
   * Property path this note applies to, relative to the object containing `notes`.
   */
  path?: string;
  proof?: Proof;
  /**
   * The cited source or test doesn't conclusively prove the behaviour.
   */
  assumed?: true;
  /**
   * No source or test supports the behaviour.
   */
  unknown?: true;
  /**
   * Why the behaviour couldn't be tested.
   */
  blockedBy?:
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
  reason?: string;
}

/**
 * A property stored on the resource, set or read through the resource's API calls.
 */
export interface Field {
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
   * Allowed values for the field.
   */
  values?: [string, ...string[]];
  /**
   * Values of an `enum` field that reads can return and requests can't send, such as a kind that only the provider gives. The client's request types leave them out, and its response and resource types keep them.
   */
  readOnlyValues?: {
    /**
     * Values in the field's `values` that requests can't send.
     */
    values: [string, ...string[]];
    proof?: Proof;
  };
  /**
   * Each read returns the object that has this `enum` field as one of the variants that a request's type gives it: with the members that the field's value requires, and only those that it accepts. The client's response types give the object the same union as its request types. Its resource type stays one type.
   */
  readsAsVariants?: {
    proof?: Proof;
  };
  /**
   * Validation rules on the value, such as length, pattern, range, or item count.
   */
  constraint?: string;
  /**
   * The related resource that the field's value identifies.
   */
  references?: {
    /**
     * The `id` of a resource in `related`.
     */
    resource: string;
    /**
     * Referenced field on the target resource.
     */
    field: FieldPath;
    /**
     * Provider behaviour when the referenced resource doesn't exist.
     */
    whenMissing?: {
      result: "refused" | "accepted";
      /**
       * Calls with this behaviour. Omit if the behaviour applies to every call that sets the field.
       */
      calls?: [string, ...string[]];
      /**
       * Error returned when the call is refused.
       */
      error?: ErrorRef;
      proof?: Proof;
    };
    /**
     * How the resource behaves after the referenced resource is deleted.
     */
    whenDeleted?: Note;
  };
  /**
   * The value is a secret.
   */
  sensitive?: true;
  /**
   * Who sets the field.
   */
  role: "input" | "output";
  /**
   * Calls that reject requests missing this field, whether to write the field or identify the resource. Unlisted calls treat the field as optional.
   */
  required?: [
    {
      /**
       * Name of the call in `calls`.
       */
      call: string;
      /**
       * Error returned when the field is omitted.
       */
      error?: ErrorRef;
      proof?: Proof;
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
      proof?: Proof;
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
      proof?: Proof;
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
      proof?: Proof;
    }[],
  ];
  /**
   * Condition under which the provider accepts this field.
   */
  acceptedWhen?: Condition;
  /**
   * Input values the provider rejects for this field.
   */
  refuses?: Refusal[];
  /**
   * Call that sets this field when creating the resource.
   */
  createCall?: Calls;
  /**
   * Call that updates this field, or `null` if the field is an input that no call can change. On an output field, the calls that change its value as a side effect. An output field that can't change has `immutable` instead of `null`.
   */
  changeCall?: CallRefs | null;
  /**
   * The output field is set when the resource is created, and keeps its value until the resource is deleted: no call changes it, and neither does a change made elsewhere, such as to a setting of the account. Omit when this isn't recorded. A consumer must then assume that any update of the resource may change the field. A note whose `path` is `immutable` gives the proof. An input field that can't be changed has `changeCall` `null` instead.
   */
  immutable?: true;
  /**
   * What `changeCall` does to map or list entries omitted from the request.
   */
  omittedEntries?: {
    entries: "kept" | "removed";
    proof?: Proof;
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
    proof?: Proof;
  };
  /**
   * Call that removes this field's value.
   */
  unsetCall?: Calls;
  /**
   * How to clear the field's value in `unsetCall`.
   */
  unsetRequest?: {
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
    proof?: Proof;
  };
  /**
   * Once set, the field can't be unset: no call removes its value, so removing it needs the resource to be replaced. A field with an `unsetCall` has no `unsetReplaces`.
   */
  unsetReplaces?: {
    proof?: Proof;
  };
  /**
   * Call that returns this field. Omit if the provider never returns the field.
   */
  readCall?: CallRefs;
  /**
   * What reads return when the field was never set.
   */
  default?: {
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
    proof?: Proof;
  };
  /**
   * When a read's answer leaves the field out although the field has a value, such as while the resource is being created. The field keeps its `default`, which says what reads return when no caller has set it.
   */
  omittedWhen?: string;
  /**
   * Returned by a call, but missing from the provider's API model.
   */
  unlisted?: true;
  /**
   * Calls that fail while this output field has one of the listed values.
   */
  blocks?: {
    values: string[];
    calls: string[];
    proof?: Proof;
  };
  /**
   * Other behaviours of the field.
   */
  notes: Note[];
}

/**
 * A condition on the value of another field under which the provider requires this field. It tests the field's value after the call: the value that the call sends or, when the call leaves the field out and the resource keeps it, the resource's current value.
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
  proof?: Proof;
  /**
   * Error returned when the field is omitted.
   */
  error?: ErrorRef;
}

/**
 * A condition on the value of another field. It tests the field's value after the call: the value that the call sends or, when the call leaves the field out and the resource keeps it, the resource's current value.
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
  proof?: Proof;
}

/**
 * Input values the provider rejects for this field.
 */
export interface Refusal {
  /**
   * Input value or pattern the provider rejects.
   */
  input: string;
  /**
   * Condition on another field under which these values are rejected.
   */
  when?: Condition;
  /**
   * Calls that reject these values. Omit if every call that sets the field rejects them. The `error` names an entry in the `errors` of the blueprint that lists each call.
   */
  calls?: [CallRef, ...CallRef[]];
  /**
   * Error returned by the provider.
   */
  error: ErrorRef;
  proof?: Proof;
}

/**
 * A call, by its name in `calls`, or by `blueprint` and `call` when another blueprint of the same service lists it. That call must send a name whose `template` has a form whose `resource` is this blueprint, such as the ARN of this resource that the service's tagging calls take.
 */
export type CallRef =
  | string
  | {
      /**
       * The `id` of another blueprint of the same service, which lists the call.
       */
      blueprint: string;
      /**
       * Name of a call in that blueprint's `calls`.
       */
      call: string;
    };

/**
 * API calls capable of performing an operation.
 */
export type Calls = string | [string, ...string[]];

/**
 * API calls capable of performing an operation, which may include calls that another blueprint of the service lists.
 */
export type CallRefs = CallRef | [CallRef, ...CallRef[]];

/**
 * A call to the provider's API.
 */
export interface Call {
  /**
   * The call's name in the provider's API model, such as `CreateQueue`. For REST APIs, use the HTTP method and path, such as `GET /accounts/{account_id}/workers/scripts`.
   */
  name: string;
  /**
   * Generated function name for a REST call, such as `getCustomDomain`. Must be unique within the service.
   */
  function?: string;
  /**
   * The provider's API model doesn't list the call.
   */
  unlisted?: true;
  /**
   * Properties sent in the call's request.
   */
  sends: (Mapping | Unmapped)[];
  /**
   * Properties returned in the call's response.
   */
  returns: (AnswerMapping | AnswerUnmapped)[];
  /**
   * Request property that accepts the pagination token for the next page.
   */
  pages?: string;
  /**
   * What the call does to fields omitted from the request.
   */
  omitted?: "kept" | "removed";
  /**
   * What the call returns when the resource doesn't exist.
   */
  notFound?: {
    /**
     * Error returned when the resource doesn't exist.
     */
    error?: ErrorRef;
    /**
     * Response property that returns an empty list.
     */
    empty?: string;
    /**
     * The call succeeds.
     */
    succeeds?: true;
    proof?: Proof;
  };
  /**
   * Permissions required to make the call, such as `events:PutRule; iam:PassRole with RoleArn`.
   */
  permission?: string;
  /**
   * Sources and tests that prove this call's `sends`, `returns`, `pages`, `omitted`, and `permission`.
   */
  proof?: Proof;
  /**
   * Other behaviours of the call.
   */
  notes?: Note[];
}

/**
 * A mapping between a call's request or response and a field.
 */
export interface Mapping {
  /**
   * Path to the property in the request or response, such as `result.id` or `logGroups[].arn`. Use `$` for the whole body, `[]` for list items, `[n]` for a list index, and `{field}` for a response map keyed by a sent field.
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
   * Part of the HTTP request containing this property. Omit when the property is in the body.
   */
  in?: RequestPart;
  /**
   * The query parameter is sent as a comma-separated list, such as `scopes=a,b`, rather than repeated for each entry. Only used in `sends`.
   */
  commaSeparated?: true;
}

export type RequestPart = "path" | "query" | "header" | "part";

/**
 * A property in a call's request or response that doesn't map to a field.
 */
export interface Unmapped {
  /**
   * Path to the property in the request or response, using the same syntax as a mapping path. Extend an unmapped object or list path to describe its members, such as `dataSources[].name` or `QueueUrls[]`.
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
   * When the response omits this property, such as a pagination cursor on the last page. Only used in `returns`.
   */
  omittedWhen?: string;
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
   * The query parameter is sent as a comma-separated list, such as `scopes=a,b`, rather than repeated for each entry. Only used in `sends`.
   */
  commaSeparated?: true;
  /**
   * How the value is built from fields, one form for each resource that the call takes, such as the ARN of an API and of its stage. The generated client exports a function for each that builds the value. Only used in `sends`, on a `string`.
   */
  template?: [Template, ...Template[]];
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
  resource?: string;
  /**
   * Name of the function that the generated client exports to build the value, such as `apiArn`. Must name one form within the service.
   */
  function: string;
}

/**
 * A mapping between a call's response and a field.
 */
export interface AnswerMapping {
  /**
   * Path to the property in the request or response, such as `result.id` or `logGroups[].arn`. Use `$` for the whole body, `[]` for list items, `[n]` for a list index, and `{field}` for a response map keyed by a sent field.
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
   * The query parameter is sent as a comma-separated list, such as `scopes=a,b`, rather than repeated for each entry. Only used in `sends`.
   */
  commaSeparated?: true;
  /**
   * When the response has this property with the value `null`, such as a category that some entries don't have, or a token's name when the name sent was only whitespace. The client's type of the property allows `null`.
   */
  nullWhen?: string;
}

/**
 * A property in a call's response that doesn't map to a field.
 */
export interface AnswerUnmapped {
  /**
   * Path to the property in the request or response, using the same syntax as a mapping path. Extend an unmapped object or list path to describe its members, such as `dataSources[].name` or `QueueUrls[]`.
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
   * When the response omits this property, such as a pagination cursor on the last page. Only used in `returns`.
   */
  omittedWhen?: string;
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
   * The query parameter is sent as a comma-separated list, such as `scopes=a,b`, rather than repeated for each entry. Only used in `sends`.
   */
  commaSeparated?: true;
  /**
   * How the value is built from fields, one form for each resource that the call takes, such as the ARN of an API and of its stage. The generated client exports a function for each that builds the value. Only used in `sends`, on a `string`.
   */
  template?: [Template, ...Template[]];
  /**
   * The value is a secret. Only used on calls in `otherCalls`.
   */
  sensitive?: true;
  /**
   * When the response has this property with the value `null`, such as a category that some entries don't have, or a token's name when the name sent was only whitespace. The client's type of the property allows `null`.
   */
  nullWhen?: string;
}

export interface Operation {
  name: "create" | "read" | "update" | "delete" | "list";
  /**
   * Steps of the operation. Array order has no meaning. Use `after` to express required ordering.
   */
  steps: [Step, ...Step[]];
  /**
   * Provider behaviour when a create request targets an existing identifier.
   */
  whenExists?: {
    /**
     * Outcome when the request matches the existing resource.
     */
    sameInput?: CreateResult;
    /**
     * Outcome when the request differs from the existing resource.
     */
    otherInput?: CreateResult;
    /**
     * Error returned when the request is refused.
     */
    error?: ErrorRef;
    proof?: Proof;
  };
  /**
   * How long after the operation a read can still return stale state.
   */
  readLag?: {
    /**
     * Delay in seconds, or `0` if reads reflect the new state immediately.
     */
    seconds: number;
    proof?: Proof;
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
  /**
   * Name of the call, or a list of alternative calls that can perform this step.
   */
  call: Calls;
  /**
   * Condition under which this step runs, such as `tags are removed`. Omit if the step always runs.
   */
  when?: string;
  /**
   * Calls in the same operation that must complete before this step. Skipped conditional steps don't block this step. Omit if no ordering is required.
   */
  after?: {
    /**
     * Names of the prerequisite calls.
     */
    calls: [string, ...string[]];
    proof: Proof;
  };
  /**
   * Read call to poll after this step until a field reaches a target value or is absent.
   */
  wait?: {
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
    until:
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
    fails?: string[];
    proof?: Proof;
  };
}

export type CreateResult = "refused" | "kept" | "changed";

/**
 * An error the provider can return. One entry per code and kind.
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
       * Provider error code. An entry with a `message` and no code describes an error without a code. An entry with a `status` and neither a code nor a message describes any error with that status, whatever its code, that no other entry describes.
       */
      code?: string;
      /**
       * Template of the provider's error message, such as `The bucket you tried to delete ({bucket_name}) is not empty (account {account_id}).`.
       */
      message?: string;
      /**
       * HTTP status code.
       */
      status?: number;
      /**
       * Calls that can return this error. Omit if any call can return it.
       */
      calls?: [string, ...string[]];
      /**
       * The error is returned by the provider but missing from its API model.
       */
      unlisted?: true;
      proof?: Proof;
      /**
       * Whether the call may have modified the resource despite returning this error.
       */
      callMayHaveApplied?: {
        /**
         * `true` if the call may have modified the resource, `false` if it had no effect.
         */
        value: boolean;
        proof?: Proof;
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
       * Provider error code. An entry with a `message` and no code describes an error without a code. An entry with a `status` and neither a code nor a message describes any error with that status, whatever its code, that no other entry describes.
       */
      code?: string;
      /**
       * Template of the provider's error message, such as `The bucket you tried to delete ({bucket_name}) is not empty (account {account_id}).`.
       */
      message?: string;
      /**
       * HTTP status code.
       */
      status?: number;
      /**
       * Calls that can return this error. Omit if any call can return it.
       */
      calls?: [string, ...string[]];
      /**
       * The error is returned by the provider but missing from its API model.
       */
      unlisted?: true;
      proof?: Proof;
      /**
       * Whether the call may have modified the resource despite returning this error.
       */
      callMayHaveApplied?: {
        /**
         * `true` if the call may have modified the resource, `false` if it had no effect.
         */
        value: boolean;
        proof?: Proof;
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
   * Scope of the limit.
   */
  kind: "resource" | "call";
  /**
   * What is counted or measured.
   */
  what: string;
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
  proof?: Proof;
}
