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
   * The blueprint's semantic version. It changes when a fact in the blueprint changes.
   */
  version: string;
  /**
   * The name of the provider e.g. Cloudflare, AWS
   */
  provider: string;
  /**
   * The name of service e.g. R2, Lambda.
   */
  service: string;
  /**
   * The resource's name in the provider's API model.
   */
  name: string;
  title: string;
  /**
   * A short description of what the resource does.
   */
  summary: string;
  identity: {
    /**
     * The field or fields whose combined values are unique to one resource.
     */
    key: FieldPath | [FieldPath, ...FieldPath[]];
    /**
     * How long before you can create a resource with the same identifier
     */
    reuseDelay?: {
      /**
       * The number of seconds. 0 when the identifier can be used at once.
       */
      seconds: number;
      /**
       * The error that the create operation returns during that time.
       */
      error?: ErrorRef;
      proof?: Proof;
    };
    /**
     * Other behaviours of the identity.
     */
    notes: Note[];
  };
  /**
   * The other resources that a field of this resource references.
   */
  related: {
    /**
     * The `id` of the other resource.
     */
    id: string;
    /**
     * The provider's name for the other resource.
     */
    name: string;
  }[];
  /**
   * Every value that the provider stores on the resource.
   */
  fields: Field[];
  /**
   * The API calls to create, read, change or delete the resource.
   */
  calls: Call[];
  operations: Operation[];
  /**
   * Non-lifecycle calls in `calls` associated with the resource that are not steps of any operation (for example, generating short-lived credentials). These calls do not persist resource state, cannot appear in any field's `createCall`, `changeCall`, `unsetCall`, or `readCall`, and cannot map fields in `returns`. Returned secrets use unmapped entries with `sensitive: true`, and `sends` may map the fields that identify the resource.
   */
  otherCalls?: {
    /**
     * The name of a call in `calls`.
     */
    call: string;
    /**
     * Purpose of the call (for example, generating short-lived credentials to push images to a registry).
     */
    description: string;
  }[];
  errors: Error[];
  limits: Limit[];
}

/**
 * The path to a field. The path of a field inside another field is the outer field's path, a dot and the field's name. A list or map field's path is followed by `[]` before the names of the fields in its entries, such as `cors.rules[].allowed.origins`.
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
 * An error in `errors`.
 */
export interface ErrorRef {
  /**
   * The code that the provider returns for the error. Omit `code` when the sources and tests don't show a code.
   */
  code?: string;
  kind: ErrorKind;
  /**
   * A template string that would produce the received error message e.g. `The bucket you tried to delete ({bucket_name}) is not empty (account {account_id}).`.
   */
  message?: string;
}

/**
 * The sources and tests that prove a behaviour.
 */
export interface Proof {
  source?: Source;
  /**
   * The tests that prove the behaviour.
   */
  tests?: [Test, ...Test[]];
  /**
   * The source of a claim that a test disproves.
   */
  contradicts?: Source;
}

/**
 * The URL of the provider's docs, API model or source code.
 */
export type Source = string;

/**
 * A test in this repository. A test outranks a source that disagrees with it.
 */
export interface Test {
  /**
   * The path in this repository of the test file.
   */
  path: string;
  /**
   * The name of the test in the file that proves the claim.
   */
  name: string;
  /**
   * The date the test last passed.
   */
  verifiedAt: string;
}

/**
 * A behaviour of the provider that a program has to handle when it creates, reads, updates or deletes the resource, and that the blueprint doesn't record anywhere else.
 */
export interface Note {
  /**
   * The behaviour.
   */
  behaviour: string;
  /**
   * The path of the property that the note is about, relative to the parent object of `notes`.
   */
  path?: string;
  proof?: Proof;
  /**
   * There is reasonable uncertainty that the cited source or test proves the behaviour.
   */
  assumed?: true;
  /**
   * No source or test supports the behaviour.
   */
  unknown?: true;
  /**
   * The kind of obstacle that prevents testing the behaviour.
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
   * The details of the obstacle.
   */
  reason?: string;
}

/**
 * A value that the provider stores on the resource, and can be set or retrieved by calls that address the resource by its identifier.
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
   * The type of the field's value. `integer` and `long` are whole numbers, while `number` allows fractions (such as `1.5`). `timestamp` represents a point in time, typed as `Date` in AWS SDK calls and as a string (such as `2024-05-01T12:00:00Z`) in REST API calls. `json` represents any JSON value. Outside a JSON body (in a multipart part, query, header, or path), it is encoded as JSON text so strings are quoted (for example, `"hello"`).
   */
  type: string;
  /**
   * The properties of the object, or of each entry of the list or map. Each of these fields states its own calls.
   */
  fields?: Field[];
  /**
   * The values the provider accepts.
   */
  values?: [string, ...string[]];
  /**
   * Any rule that the field's value must comply with, such as its length, its pattern, its range or its number of entries.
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
     * The field of the other resource whose value this field takes.
     */
    field: FieldPath;
    /**
     * How the provider responds to a call when the referenced resource doesn't exist.
     */
    whenMissing?: {
      result: "refused" | "accepted";
      /**
       * The calls that fail or succeed. Omit `calls` when the result is the same for every call that sets the field.
       */
      calls?: [string, ...string[]];
      /**
       * The error that a refused call returns.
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
   * The calls that refuse a request that leaves out the field. A call that sends the field and has no entry accepts a request without it. The calls include those that create or change the field, and those that send it for another purpose, such as a call that sends the identifier of the resource that it deletes.
   */
  required?: [
    {
      /**
       * The call that rejects requests omitting this field. Its `sends` must map this field, an enclosing field, or a nested field. If this field is mapped inside an unmapped container listed in `sends`, that container must also set `required: true`.
       */
      call: string;
      /**
       * The error that the call returns when the request leaves out the field.
       */
      error?: ErrorRef;
      proof?: Proof;
    },
    ...{
      /**
       * The call that rejects requests omitting this field. Its `sends` must map this field, an enclosing field, or a nested field. If this field is mapped inside an unmapped container listed in `sends`, that container must also set `required: true`.
       */
      call: string;
      /**
       * The error that the call returns when the request leaves out the field.
       */
      error?: ErrorRef;
      proof?: Proof;
    }[],
  ];
  requiredWhen?: Condition;
  /**
   * The provider refuses a request in which two entries of the list have the same values of these fields.
   */
  uniqueBy?: [
    {
      /**
       * The paths of the fields inside each entry, such as `id` or `condition.type`. Two entries are refused only when every one of these fields has the same value.
       */
      fields: [string, ...string[]];
      /**
       * The error that the provider returns.
       */
      error?: ErrorRef;
      proof?: Proof;
    },
    ...{
      /**
       * The paths of the fields inside each entry, such as `id` or `condition.type`. Two entries are refused only when every one of these fields has the same value.
       */
      fields: [string, ...string[]];
      /**
       * The error that the provider returns.
       */
      error?: ErrorRef;
      proof?: Proof;
    }[],
  ];
  /**
   * The provider accepts the field only under this condition.
   */
  acceptedWhen?: Condition;
  /**
   * The inputs that the provider refuses for the field.
   */
  refuses?: Refusal[];
  /**
   * The call that sets the field when the resource is created.
   */
  createCall?: Calls;
  /**
   * The call that changes the field.
   */
  changeCall?: Calls | null;
  /**
   * What the call in `changeCall` does to the entries of a map or list field that the request leaves out.
   */
  omittedEntries?: {
    entries: "kept" | "removed";
    proof?: Proof;
  };
  /**
   * A caller can send the value of the field that it last read. The provider refuses the call when the resource's value is different.
   */
  precondition?: {
    /**
     * The calls that accept the value.
     */
    calls: string[];
    /**
     * The error that a refused call returns.
     */
    error?: ErrorRef;
    proof?: Proof;
  };
  /**
   * The call that removes the field's value.
   */
  unsetCall?: Calls;
  /**
   * What a caller sends in the `unsetCall` request to remove the field's value.
   */
  unsetRequest?: {
    /**
     * The value that the caller sets the field to, as JSON.
     */
    value?: string;
    /**
     * The request leaves the field out.
     */
    omit?: true;
    /**
     * The call does nothing other than remove the value, like a call that deletes a policy.
     */
    removes?: true;
    proof?: Proof;
  };
  /**
   * The call that returns the field. Omit `readCall` when the provider doesn't return the field.
   */
  readCall?: Calls;
  /**
   * What the read operation returns for a field that no caller has set.
   */
  default?: {
    /**
     * The value that the read operation returns.
     */
    value?: string;
    /**
     * The read response leaves the field out.
     */
    omitted?: true;
    /**
     * A value chosen by the provider.
     */
    assigned?: true;
    note?: string;
    proof?: Proof;
  };
  /**
   * A call returns the field and the provider's API model doesn't list it.
   */
  unlisted?: true;
  /**
   * The calls that fail while an output field has one of the listed values.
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
 * A condition on the value of another field.
 */
export interface Condition {
  /**
   * The other field.
   */
  field: FieldPath;
  /**
   * The condition is true when the other field has one of these values.
   */
  is?: string[];
  /**
   * The condition is true when the other field has none of these values.
   */
  not?: string[];
  /**
   * The condition is true when the other field has a value.
   */
  set?: true;
  /**
   * The condition is true when the other field has no value.
   */
  unset?: true;
  proof?: Proof;
}

/**
 * Values of the field that the provider refuses.
 */
export interface Refusal {
  /**
   * The values of the field that the provider refuses.
   */
  input: string;
  /**
   * The condition on another field under which the provider refuses the values.
   */
  when?: Condition;
  /**
   * The calls in which the provider refuses the values. Omit `calls` when the provider refuses the values in every call that sets the field.
   */
  calls?: [string, ...string[]];
  /**
   * The error that the provider returns.
   */
  error: ErrorRef;
  proof?: Proof;
}

/**
 * The API calls capable of performing an operation.
 */
export type Calls = string | [string, ...string[]];

/**
 * A call to the provider's API.
 */
export interface Call {
  /**
   * The call's name in the provider's API model, such as `CreateQueue`. For REST APIs, the HTTP method and path, such as `GET /accounts/{account_id}/workers/scripts`.
   */
  name: string;
  /**
   * The name of the function that calls a REST API's call, such as `getCustomDomain`. Every blueprint of a service that lists the call gives it the same name, and no other call of the service has the name.
   */
  function?: string;
  /**
   * The call is absent from the provider's API model (for example, an internal endpoint used by the provider's own CLI).
   */
  unlisted?: true;
  /**
   * The names in the call's request. Each one is a mapping or an unmapped name.
   */
  sends: (Mapping | Unmapped)[];
  /**
   * The names in the call's response. Each one is a mapping or an unmapped name.
   */
  returns: (AnswerMapping | AnswerUnmapped)[];
  /**
   * The name in the request that takes the token for the next page.
   */
  pages?: string;
  /**
   * What the call does to a field that the request leaves out.
   */
  omitted?: "kept" | "removed";
  /**
   * What the call returns when the resource doesn't exist.
   */
  notFound?: {
    /**
     * The error that the call returns.
     */
    error?: ErrorRef;
    /**
     * The name in the response whose value is an empty list.
     */
    empty?: string;
    /**
     * The call succeeds.
     */
    succeeds?: true;
    proof?: Proof;
  };
  /**
   * The permissions that the caller needs for the call, such as `events:PutRule; iam:PassRole with RoleArn`.
   */
  permission?: string;
  /**
   * The sources and tests that prove the call's `sends`, `returns`, `pages`, `omitted` and `permission`.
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
   * The path to the property in the request or response (for example, `logGroups[].arn` or `result.id`). Use `$` for the whole body, or `$[]` when the body is a list (for example, `$` with a `binary` field for raw bytes, or `$[].key` for each element's `key`). `$` may only appear alone or followed by `[`. In responses, `[]` represents every resource element in a list. In requests, `[]` on a field mapping indicates a batch list where each element represents a resource, and all such mappings in the call must use the same list path. Use `[n]` for a specific list index (for example, `logGroupIdentifiers[0]`). In REST responses, `{field}` represents a dynamic map key whose value comes from a field sent in the request (for example, `result.values.{key_name}.value`). In requests, object and list-of-object fields automatically include their nested fields except those with `role: "output"`. To include a nested `output` field in a request, add an entry inside the outer mapping's path in the same request part (for example, `policies[].id` inside `policies`).
   */
  path: string;
  /**
   * The field that the path maps to.
   */
  field: FieldPath;
  /**
   * A description of what is sent or returned under the path.
   */
  text?: string;
  /**
   * The part of the HTTP request that contains the property. Omit `in` when the property is in the body.
   */
  in?: RequestPart;
  /**
   * Join list elements with commas into a single query parameter (for example, `scopes=a,b`). Elements in a comma-separated list cannot contain commas. Without this flag, query lists repeat the parameter for each element (for example, `scopes=a&scopes=b`). Valid only on list parameters with `in: "query"` in `sends`.
   */
  commaSeparated?: true;
}

export type RequestPart = "path" | "query" | "header" | "part";

/**
 * A path in a call's request or response that maps to no field.
 */
export interface Unmapped {
  /**
   * The path to the property in the request or response (for example, `logGroups[].arn` or `result.id`). Use `[]` for every element of a list. A path extending another unmapped `object` or `list<object>` defines a member of that container (for example, `dataSources[].name` inside `dataSources`), and members may also map fields (for example, `Attributes.DelaySeconds` inside `Attributes`). A list of a non-object type (such as `list<string>`) supports only the element path `<container>[]` (for example, `QueueUrls[]`). In requests, every container with unmapped members must also be declared as its own entry, except for the whole-body path `$`. `$`, `$[]`, and `{field}` follow the same rules as in `Mapping.path`.
   */
  path: string;
  /**
   * The type of the value. `integer` and `long` are whole numbers, while `number` allows fractions (such as `1.5`). `timestamp` represents a point in time, typed as `Date` in AWS SDK calls and as a string (such as `2024-05-01T12:00:00Z`) in REST API calls.
   */
  type: string;
  /**
   * A description of what is sent or returned under the path.
   */
  text?: string;
  /**
   * The values the provider accepts, when the type is `enum`.
   */
  values?: [string, ...string[]];
  /**
   * The read response leaves the field out in certain cases, for example, a cursor property that is omitted on the last page.
   */
  omittedWhen?: string;
  /**
   * The provider rejects requests that omit this property. On a container with nested members, `required` applies only to the container itself, while each nested member's own `required` (or its mapped field's `required`) controls whether the container can omit that member. Valid only in `sends`. Mapped properties derive their requirement from the field's `required` entries instead.
   */
  required?: true;
  /**
   * A fixed value sent in every request without caller input. Must match `type` and `values`. Valid only in `sends`, at the top level or as a direct property of a list element.
   */
  const?: string | number | boolean;
  /**
   * The part of the HTTP request that contains the property. Omit `in` when the property is in the body.
   */
  in?: RequestPart;
  /**
   * Join list elements with commas into a single query parameter (for example, `scopes=a,b`). Elements in a comma-separated list cannot contain commas. Without this flag, query lists repeat the parameter for each element (for example, `scopes=a&scopes=b`). Valid only on list parameters with `in: "query"` in `sends`.
   */
  commaSeparated?: true;
}

/**
 * A mapping between a call's response and a field.
 */
export interface AnswerMapping {
  /**
   * The path to the property in the request or response (for example, `logGroups[].arn` or `result.id`). Use `$` for the whole body, or `$[]` when the body is a list (for example, `$` with a `binary` field for raw bytes, or `$[].key` for each element's `key`). `$` may only appear alone or followed by `[`. In responses, `[]` represents every resource element in a list. In requests, `[]` on a field mapping indicates a batch list where each element represents a resource, and all such mappings in the call must use the same list path. Use `[n]` for a specific list index (for example, `logGroupIdentifiers[0]`). In REST responses, `{field}` represents a dynamic map key whose value comes from a field sent in the request (for example, `result.values.{key_name}.value`). In requests, object and list-of-object fields automatically include their nested fields except those with `role: "output"`. To include a nested `output` field in a request, add an entry inside the outer mapping's path in the same request part (for example, `policies[].id` inside `policies`).
   */
  path: string;
  /**
   * The field that the path maps to.
   */
  field: FieldPath;
  /**
   * A description of what is sent or returned under the path.
   */
  text?: string;
  /**
   * Set to `header` when the property comes from an HTTP response header (with `path` set to the header name). Omit `in` when the property is in the response body.
   */
  in?: "header";
  /**
   * Join list elements with commas into a single query parameter (for example, `scopes=a,b`). Elements in a comma-separated list cannot contain commas. Without this flag, query lists repeat the parameter for each element (for example, `scopes=a&scopes=b`). Valid only on list parameters with `in: "query"` in `sends`.
   */
  commaSeparated?: true;
}

/**
 * A path in a call's response that maps to no field.
 */
export interface AnswerUnmapped {
  /**
   * The path to the property in the request or response (for example, `logGroups[].arn` or `result.id`). Use `[]` for every element of a list. A path extending another unmapped `object` or `list<object>` defines a member of that container (for example, `dataSources[].name` inside `dataSources`), and members may also map fields (for example, `Attributes.DelaySeconds` inside `Attributes`). A list of a non-object type (such as `list<string>`) supports only the element path `<container>[]` (for example, `QueueUrls[]`). In requests, every container with unmapped members must also be declared as its own entry, except for the whole-body path `$`. `$`, `$[]`, and `{field}` follow the same rules as in `Mapping.path`.
   */
  path: string;
  /**
   * The type of the value. `integer` and `long` are whole numbers, while `number` allows fractions (such as `1.5`). `timestamp` represents a point in time, typed as `Date` in AWS SDK calls and as a string (such as `2024-05-01T12:00:00Z`) in REST API calls.
   */
  type: string;
  /**
   * A description of what is sent or returned under the path.
   */
  text?: string;
  /**
   * The values the provider accepts, when the type is `enum`.
   */
  values?: [string, ...string[]];
  /**
   * The read response leaves the field out in certain cases, for example, a cursor property that is omitted on the last page.
   */
  omittedWhen?: string;
  /**
   * The provider rejects requests that omit this property. On a container with nested members, `required` applies only to the container itself, while each nested member's own `required` (or its mapped field's `required`) controls whether the container can omit that member. Valid only in `sends`. Mapped properties derive their requirement from the field's `required` entries instead.
   */
  required?: true;
  /**
   * A fixed value sent in every request without caller input. Must match `type` and `values`. Valid only in `sends`, at the top level or as a direct property of a list element.
   */
  const?: string | number | boolean;
  /**
   * Set to `header` when the property comes from an HTTP response header (with `path` set to the header name). Omit `in` when the property is in the response body.
   */
  in?: "header";
  /**
   * Join list elements with commas into a single query parameter (for example, `scopes=a,b`). Elements in a comma-separated list cannot contain commas. Without this flag, query lists repeat the parameter for each element (for example, `scopes=a&scopes=b`). Valid only on list parameters with `in: "query"` in `sends`.
   */
  commaSeparated?: true;
  /**
   * Marks the returned value as a secret. Valid only on calls listed in `otherCalls`. Secrets stored on the resource should be mapped to a field with `sensitive: true` instead.
   */
  sensitive?: true;
}

export interface Operation {
  name: "create" | "read" | "update" | "delete" | "list";
  /**
   * The calls of the operation. The order of the list has no meaning. A step's `after` gives the calls that must precede it.
   */
  steps: [Step, ...Step[]];
  /**
   * What the provider does with a create request when a resource with the same identifier already exists.
   */
  whenExists?: {
    /**
     * What the provider does when the create request has the same values as the existing resource.
     */
    sameInput?: CreateResult;
    /**
     * What the provider does when the create request has different values from the existing resource.
     */
    otherInput?: CreateResult;
    /**
     * The error that a refused call returns.
     */
    error?: ErrorRef;
    proof?: Proof;
  };
  /**
   * How long after the operation the read operation can still return the old state.
   */
  readLag?: {
    /**
     * The number of seconds. 0 when the read operation shows the new state at once.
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
 * One call of an operation.
 */
export interface Step {
  /**
   * The call name, or an array of alternative call names that can perform this step (for example, a single-resource delete call and a batch delete call whose `sends` map fields with `[]`). Callers invoke a single alternative, and another step's `after` may reference any call in the array.
   */
  call: Calls;
  /**
   * The condition under which the call is made, such as `tags are removed`. Omit `when` when the call is always made.
   */
  when?: string;
  /**
   * The calls of the same operation that must complete before this step's call. A call that is not made because of its `when` condition does not hold the step back. Omit `after` when no ordering is known.
   */
  after?: {
    /**
     * The names of the calls.
     */
    calls: [string, ...string[]];
    proof: Proof;
  };
  /**
   * A wait that follows the step's call. The caller repeats a read call until a field has an expected value.
   */
  wait?: {
    /**
     * The name of the read call that the caller repeats.
     */
    call: string;
    /**
     * The field whose value the caller checks in each response.
     */
    field: FieldPath;
    /**
     * The values that end the wait and mean that the step's call has taken effect.
     */
    until: string[];
    /**
     * The values that end the wait and mean that the operation failed.
     */
    fails?: string[];
    proof?: Proof;
  };
}

export type CreateResult = "refused" | "kept" | "changed";

/**
 * An error that the provider returns. One entry per code and kind.
 */
export type Error =
  | {
      /**
       * The provider doesn't allow the call in the resource's current state.
       */
      kind: "refused";
      /**
       * The reason that the provider refuses the call.
       */
      reason?: string;
      /**
       * The code that the provider returns for the error. Omit `code` when the sources and tests don't show a code.
       */
      code?: string;
      /**
       * A template string that would produce the received error message e.g. `The bucket you tried to delete ({bucket_name}) is not empty (account {account_id}).`.
       */
      message?: string;
      /**
       * The HTTP status.
       */
      status?: number;
      /**
       * The names of the calls that return the error. Omit `calls` when every call can return the error.
       */
      calls?: [string, ...string[]];
      /**
       * A call returns the error and the provider's API model doesn't list the error for that call.
       */
      unlisted?: true;
      proof?: Proof;
      /**
       * Whether a call that returned the error can have changed the resource.
       */
      callMayHaveApplied?: {
        /**
         * `true` when the call can have changed the resource. `false` when it changed nothing.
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
       * The code that the provider returns for the error. Omit `code` when the sources and tests don't show a code.
       */
      code?: string;
      /**
       * A template string that would produce the received error message e.g. `The bucket you tried to delete ({bucket_name}) is not empty (account {account_id}).`.
       */
      message?: string;
      /**
       * The HTTP status.
       */
      status?: number;
      /**
       * The names of the calls that return the error. Omit `calls` when every call can return the error.
       */
      calls?: [string, ...string[]];
      /**
       * A call returns the error and the provider's API model doesn't list the error for that call.
       */
      unlisted?: true;
      proof?: Proof;
      /**
       * Whether a call that returned the error can have changed the resource.
       */
      callMayHaveApplied?: {
        /**
         * `true` when the call can have changed the resource. `false` when it changed nothing.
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
   * What the limit applies to.
   */
  kind: "resource" | "call";
  /**
   * What is counted or measured.
   */
  what: string;
  /**
   * The largest amount that the provider allows, with its unit.
   */
  max: string;
  /**
   * The error that the provider returns when a request passes the limit.
   */
  error?: ErrorRef;
  /**
   * Whether the provider raises the limit when the account's owner asks.
   */
  adjustable?: boolean;
  proof?: Proof;
}
