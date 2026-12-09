import { z } from "zod";
import { withRules } from "./rules.ts";

// The source of the blueprint schema. `pok schema` writes blueprint.schema.json
// and index.d.ts from it. A schema with an `id` is a definition in the JSON
// schema's `$defs` and a named type in index.d.ts. A description on a use of
// a definition describes the property, and the definition's own describes the
// definition.

/** A string that is one of `values`, each with its description. */
function choice<const T extends string>(values: Record<T, string>) {
  const [first, ...rest] = Object.entries<string>(values).map(
    ([value, description]) => z.literal(value as T).describe(description),
  );
  return z.union([first!, ...rest]);
}

/** An array of at least one `item`, typed as `[T, ...T[]]`. */
const nonEmpty = <T extends z.ZodType>(item: T) =>
  // zod types a non-empty array as `T[]`, and the cast gives it the type that
  // index.d.ts prints for an array with `minItems: 1`. A tuple with a rest
  // element would have that type without a cast, but zod reports its empty
  // array as a missing first item.
  z.array(item).nonempty() as unknown as z.ZodType<
    [z.output<T>, ...z.output<T>[]],
    [z.input<T>, ...z.input<T>[]]
  >;

/** A rule that exactly one of `keys` is present. */
const oneOfKeys = (description: string, keys: string[]) => ({
  description,
  oneOf: keys.map((key) => ({ required: [key] })),
});

const strings = z.array(z.string());
const someStrings = nonEmpty(z.string());

const resourceId = z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/);

const fieldPath = z.string().meta({
  id: "fieldPath",
  description:
    "The path to a field. The path of a field inside another field is the outer field's path, a dot and the field's name. A list or map field's path is followed by `[]` before the names of the fields in its entries, such as `cors.rules[].allowed.origins`.",
});

const source = z
  .string()
  .regex(/^https:\/\//)
  .meta({
    id: "source",
    description: "The URL of the provider's docs, API model or source code.",
  });

const test = z
  .strictObject({
    path: z
      .string()
      .regex(/^tests\//)
      .describe("The path in this repository of the test file."),
    name: z
      .string()
      .describe("The name of the test in the file that proves the claim."),
    verifiedAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .describe("The date the test last passed."),
  })
  .meta({
    id: "test",
    description:
      "A test in this repository. A test outranks a source that disagrees with it.",
  });

const proof = withRules(
  z.strictObject({
    source: source.optional(),
    tests: nonEmpty(test)
      .describe("The tests that prove the behaviour.")
      .optional(),
    contradicts: source
      .describe("The source of a claim that a test disproves.")
      .optional(),
  }),
  {
    id: "proof",
    description: "The sources and tests that prove a behaviour.",
  },
  [
    {
      description: "A proof has a `source` or `tests`.",
      anyOf: [{ required: ["source"] }, { required: ["tests"] }],
    },
    {
      description: "A proof that `contradicts` a source has `tests`.",
      dependentRequired: { contradicts: ["tests"] },
    },
  ],
);

const calls = z.union([z.string(), someStrings]).meta({
  id: "calls",
  description: "The API calls capable of performing an operation.",
});

const note = withRules(
  z.strictObject({
    behaviour: z.string().describe("The behaviour."),
    path: z
      .string()
      .describe(
        "The path of the property that the note is about, relative to the parent object of `notes`.",
      )
      .optional(),
    proof: proof.optional(),
    assumed: z
      .literal(true)
      .describe(
        "There is reasonable uncertainty that the cited source or test proves the behaviour.",
      )
      .optional(),
    unknown: z
      .literal(true)
      .describe("No source or test supports the behaviour.")
      .optional(),
    blockedBy: z
      .union([
        choice({
          "credentials-lack-permission":
            "The test account's credentials lack a permission that the test needs.",
          "account-lacks-feature":
            "The test account doesn't have a feature that the test needs, such as a paid plan.",
          "needs-other-partition":
            "The behaviour occurs only in another partition of the provider, such as AWS GovCloud.",
          "needs-other-region":
            "The behaviour occurs only in a region that the test account can't use.",
          "provider-error-not-reproducible":
            "A test can't make the provider return the error.",
          "would-exhaust-shared-rate-limit":
            "The test would use up a rate limit that other tests share.",
          "needs-long-wait":
            "The test would have to wait longer than a test run allows.",
          "needs-older-resource":
            "The behaviour occurs only on a resource that was created before a past date.",
        }),
        z.string(),
      ])
      .describe("The kind of obstacle that prevents testing the behaviour.")
      .optional(),
    reason: z.string().describe("The details of the obstacle.").optional(),
  }),
  {
    id: "note",
    description:
      "A behaviour of the provider that a program has to handle when it creates, reads, updates or deletes the resource, and that the blueprint doesn't record anywhere else.",
  },
  [
    {
      description: "A note has a `proof` or is `unknown`.",
      anyOf: [{ required: ["proof"] }, { required: ["unknown"] }],
    },
    {
      description: "An `assumed` note has a `proof` and isn't `unknown`.",
      if: { required: ["assumed"] },
      then: { required: ["proof"], not: { required: ["unknown"] } },
    },
    {
      description:
        "An `unknown` note has `blockedBy` and `reason`, and no `path` or `proof`.",
      if: { required: ["unknown"] },
      then: {
        required: ["blockedBy", "reason"],
        not: { anyOf: [{ required: ["path"] }, { required: ["proof"] }] },
      },
    },
  ],
);

// `refused` is separate from the other kinds because only a `refused` error
// has a `reason`.
const refused = z
  .literal("refused")
  .describe(
    "The provider doesn't allow the call in the resource's current state.",
  );
const otherErrorKind = choice({
  "not found": "The resource doesn't exist.",
  "already exists": "A resource has the identifier.",
  retry: "The same call can succeed later.",
  quota: "A limit is reached.",
  "invalid input": "A value in the request is not valid.",
  permission: "The caller isn't allowed to make the call.",
  unknown: "The cause isn't known.",
});
const errorKind = z
  .union([refused, ...otherErrorKind.options])
  .meta({ id: "errorKind", description: "The kind of error." });

const errorCode = z
  .string()
  .describe(
    "The code that the provider returns for the error. Omit `code` when the sources and tests don't show a code.",
  );
const errorMessage = z
  .string()
  .describe(
    "A template string that would produce the received error message e.g. `The bucket you tried to delete ({bucket_name}) is not empty (account {account_id}).`.",
  );

const errorRef = z
  .strictObject({
    code: errorCode.optional(),
    kind: errorKind,
    message: errorMessage.optional(),
  })
  .meta({ id: "errorRef", description: "An error in `errors`." });

// The fields of an error besides its `kind` and `reason`.
const errorFields = {
  code: errorCode.optional(),
  message: errorMessage.optional(),
  status: z.int().describe("The HTTP status.").optional(),
  calls: someStrings
    .describe(
      "The names of the calls that return the error. Omit `calls` when every call can return the error.",
    )
    .optional(),
  unlisted: z
    .literal(true)
    .describe(
      "A call returns the error and the provider's API model doesn't list the error for that call.",
    )
    .optional(),
  proof: proof.optional(),
  callMayHaveApplied: z
    .strictObject({
      value: z
        .boolean()
        .describe(
          "`true` when the call can have changed the resource. `false` when it changed nothing.",
        ),
      proof: proof.optional(),
    })
    .describe(
      "Whether a call that returned the error can have changed the resource.",
    )
    .optional(),
  notes: z.array(note).describe("Other behaviours of the error.").optional(),
};

const error = z
  .discriminatedUnion("kind", [
    z.strictObject({
      kind: refused,
      reason: z
        .string()
        .describe("The reason that the provider refuses the call.")
        .optional(),
      ...errorFields,
    }),
    z.strictObject(
      { kind: otherErrorKind, ...errorFields },
      {
        error: (issue) =>
          // When `reason` isn't the only unknown key, zod's own message stays,
          // since it names them all.
          issue.code === "unrecognized_keys" &&
          issue.keys.length === 1 &&
          issue.keys[0] === "reason"
            ? "Only an error of kind `refused` has a `reason`."
            : undefined,
      },
    ),
  ])
  .meta({
    id: "error",
    description:
      "An error that the provider returns. One entry per code and kind.",
  });

const condition = withRules(
  z.strictObject({
    field: fieldPath.describe("The other field."),
    is: strings
      .describe(
        "The condition is true when the other field has one of these values.",
      )
      .optional(),
    not: strings
      .describe(
        "The condition is true when the other field has none of these values.",
      )
      .optional(),
    set: z
      .literal(true)
      .describe("The condition is true when the other field has a value.")
      .optional(),
    unset: z
      .literal(true)
      .describe("The condition is true when the other field has no value.")
      .optional(),
    proof: proof.optional(),
  }),
  {
    id: "condition",
    description: "A condition on the value of another field.",
  },
  [
    oneOfKeys(
      "A condition has exactly one of `is`, `not`, `set` and `unset`.",
      ["is", "not", "set", "unset"],
    ),
  ],
);

const refusal = withRules(
  z.strictObject({
    input: z
      .string()
      .describe("The values of the field that the provider refuses."),
    when: condition
      .describe(
        "The condition on another field under which the provider refuses the values.",
      )
      .optional(),
    calls: someStrings
      .describe(
        "The calls in which the provider refuses the values. Omit `calls` when the provider refuses the values in every call that sets the field.",
      )
      .optional(),
    error: errorRef.describe("The error that the provider returns."),
    proof: proof.optional(),
  }),
  {
    id: "refusal",
    description: "Values of the field that the provider refuses.",
  },
  [
    {
      description:
        "A refusal that `tests` prove gives the `message` of its `error`.",
      if: {
        required: ["proof"],
        properties: { proof: { required: ["tests"] } },
      },
      then: { properties: { error: { required: ["message"] } } },
    },
  ],
);

const scalarType =
  "string|integer|long|number|boolean|enum|timestamp|object|binary|json";
const fieldType = `${scalarType}|list<(${scalarType})>|map<string, (${scalarType})>`;

const typeDescription =
  "`integer` and `long` are whole numbers, while `number` allows fractions (such as `1.5`). `timestamp` represents a point in time, typed as `Date` in AWS SDK calls and as a string (such as `2024-05-01T12:00:00Z`) in REST API calls.";

const field = withRules(
  z.strictObject({
    name: z
      .string()
      .regex(/^[^.[\]]+$/)
      .describe("The property's name in the provider's API model."),
    description: z.string().describe("What the field is for.").optional(),
    type: z
      .string()
      .regex(new RegExp(`^(${fieldType})$`))
      .describe(
        `The type of the field's value. ${typeDescription} \`json\` represents any JSON value. Outside a JSON body (in a multipart part, query, header, or path), it is encoded as JSON text so strings are quoted (for example, \`"hello"\`).`,
      ),
    get fields() {
      return z
        .array(field)
        .describe(
          "The properties of the object, or of each entry of the list or map. Each of these fields states its own calls.",
        )
        .optional();
    },
    values: someStrings.describe("The values the provider accepts.").optional(),
    constraint: z
      .string()
      .describe(
        "Any rule that the field's value must comply with, such as its length, its pattern, its range or its number of entries.",
      )
      .optional(),
    references: z
      .strictObject({
        resource: z.string().describe("The `id` of a resource in `related`."),
        field: fieldPath.describe(
          "The field of the other resource whose value this field takes.",
        ),
        whenMissing: z
          .strictObject({
            result: choice({
              refused: "The call fails.",
              accepted: "The call succeeds.",
            }),
            calls: someStrings
              .describe(
                "The calls that fail or succeed. Omit `calls` when the result is the same for every call that sets the field.",
              )
              .optional(),
            error: errorRef
              .describe("The error that a refused call returns.")
              .optional(),
            proof: proof.optional(),
          })
          .describe(
            "How the provider responds to a call when the referenced resource doesn't exist.",
          )
          .optional(),
        whenDeleted: note
          .describe(
            "How the resource behaves after the referenced resource is deleted.",
          )
          .optional(),
      })
      .describe("The related resource that the field's value identifies.")
      .optional(),
    sensitive: z.literal(true).describe("The value is a secret.").optional(),
    role: choice({
      input: "A caller can set it.",
      output: "Only the provider sets it.",
    }).describe("Who sets the field."),
    required: nonEmpty(
      z.strictObject({
        call: z
          .string()
          .describe(
            "The call that rejects requests omitting this field. Its `sends` must map this field, an enclosing field, or a nested field. If this field is mapped inside an unmapped container listed in `sends`, that container must also set `required: true`.",
          ),
        error: errorRef
          .describe(
            "The error that the call returns when the request leaves out the field.",
          )
          .optional(),
        proof: proof.optional(),
      }),
    )
      .describe(
        "The calls that refuse a request that leaves out the field. A call that sends the field and has no entry accepts a request without it. The calls include those that create or change the field, and those that send it for another purpose, such as a call that sends the identifier of the resource that it deletes.",
      )
      .optional(),
    requiredWhen: condition.optional(),
    uniqueBy: nonEmpty(
      z.strictObject({
        fields: someStrings.describe(
          "The paths of the fields inside each entry, such as `id` or `condition.type`. Two entries are refused only when every one of these fields has the same value.",
        ),
        error: errorRef
          .describe("The error that the provider returns.")
          .optional(),
        proof: proof.optional(),
      }),
    )
      .describe(
        "The provider refuses a request in which two entries of the list have the same values of these fields.",
      )
      .optional(),
    acceptedWhen: condition
      .describe("The provider accepts the field only under this condition.")
      .optional(),
    refuses: z
      .array(refusal)
      .describe("The inputs that the provider refuses for the field.")
      .optional(),
    createCall: calls
      .describe("The call that sets the field when the resource is created.")
      .optional(),
    changeCall: z
      .union([calls, z.null().describe("The field can't be changed.")])
      .describe("The call that changes the field.")
      .optional(),
    omittedEntries: z
      .strictObject({
        entries: choice({
          kept: "The entries remain.",
          removed: "The call removes the entries.",
        }),
        proof: proof.optional(),
      })
      .describe(
        "What the call in `changeCall` does to the entries of a map or list field that the request leaves out.",
      )
      .optional(),
    precondition: z
      .strictObject({
        calls: strings.describe("The calls that accept the value."),
        error: errorRef
          .describe("The error that a refused call returns.")
          .optional(),
        proof: proof.optional(),
      })
      .describe(
        "A caller can send the value of the field that it last read. The provider refuses the call when the resource's value is different.",
      )
      .optional(),
    unsetCall: calls
      .describe("The call that removes the field's value.")
      .optional(),
    unsetRequest: withRules(
      z.strictObject({
        value: z
          .string()
          .describe("The value that the caller sets the field to, as JSON.")
          .optional(),
        omit: z
          .literal(true)
          .describe("The request leaves the field out.")
          .optional(),
        removes: z
          .literal(true)
          .describe(
            "The call does nothing other than remove the value, like a call that deletes a policy.",
          )
          .optional(),
        proof: proof.optional(),
      }),
      {
        description:
          "What a caller sends in the `unsetCall` request to remove the field's value.",
      },
      [
        oneOfKeys(
          "An `unsetRequest` has exactly one of `value`, `omit` and `removes`.",
          ["value", "omit", "removes"],
        ),
      ],
    ).optional(),
    readCall: calls
      .describe(
        "The call that returns the field. Omit `readCall` when the provider doesn't return the field.",
      )
      .optional(),
    default: withRules(
      z.strictObject({
        value: z
          .string()
          .describe("The value that the read operation returns.")
          .optional(),
        omitted: z
          .literal(true)
          .describe("The read response leaves the field out.")
          .optional(),
        assigned: z
          .literal(true)
          .describe("A value chosen by the provider.")
          .optional(),
        note: z.string().optional(),
        proof: proof.optional(),
      }),
      {
        description:
          "What the read operation returns for a field that no caller has set.",
      },
      [
        oneOfKeys(
          "A `default` has exactly one of `value`, `omitted` and `assigned`.",
          ["value", "omitted", "assigned"],
        ),
      ],
    ).optional(),
    unlisted: z
      .literal(true)
      .describe(
        "A call returns the field and the provider's API model doesn't list it.",
      )
      .optional(),
    blocks: z
      .strictObject({
        values: strings,
        calls: strings,
        proof: proof.optional(),
      })
      .describe(
        "The calls that fail while an output field has one of the listed values.",
      )
      .optional(),
    notes: z.array(note).describe("Other behaviours of the field."),
  }),
  {
    id: "field",
    description:
      "A value that the provider stores on the resource, and can be set or retrieved by calls that address the resource by its identifier.",
  },
  [
    {
      description:
        "A field with an `unsetCall` has an `unsetRequest`, and a field with an `unsetRequest` has an `unsetCall`.",
      dependentRequired: {
        unsetCall: ["unsetRequest"],
        unsetRequest: ["unsetCall"],
      },
    },
    {
      description:
        "A field has `fields` exactly when its type is `object`, `list<object>` or `map<string, object>`.",
      if: {
        required: ["type"],
        properties: {
          type: { pattern: "^(object|list<object>|map<string, object>)$" },
        },
      },
      then: { required: ["fields"] },
      else: { not: { required: ["fields"] } },
    },
    {
      description: "Only a field of type `list<object>` has `uniqueBy`.",
      if: { required: ["uniqueBy"] },
      then: { properties: { type: { const: "list<object>" } } },
    },
    {
      description:
        "A string field with a fixed set of values has the type `enum`.",
      if: { required: ["type"], properties: { type: { const: "string" } } },
      then: { not: { required: ["values"] } },
    },
  ],
);

const step = z
  .strictObject({
    call: calls.describe(
      "The call name, or an array of alternative call names that can perform this step (for example, a single-resource delete call and a batch delete call whose `sends` map fields with `[]`). Callers invoke a single alternative, and another step's `after` may reference any call in the array.",
    ),
    when: z
      .string()
      .describe(
        "The condition under which the call is made, such as `tags are removed`. Omit `when` when the call is always made.",
      )
      .optional(),
    after: z
      .strictObject({
        calls: withRules(
          someStrings,
          { description: "The names of the calls." },
          [{ description: "The calls are unique.", uniqueItems: true }],
        ),
        proof,
      })
      .describe(
        "The calls of the same operation that must complete before this step's call. A call that is not made because of its `when` condition does not hold the step back. Omit `after` when no ordering is known.",
      )
      .optional(),
    wait: z
      .strictObject({
        call: z
          .string()
          .describe("The name of the read call that the caller repeats."),
        field: fieldPath.describe(
          "The field whose value the caller checks in each response.",
        ),
        until: strings.describe(
          "The values that end the wait and mean that the step's call has taken effect.",
        ),
        fails: strings
          .describe(
            "The values that end the wait and mean that the operation failed.",
          )
          .optional(),
        proof: proof.optional(),
      })
      .describe(
        "A wait that follows the step's call. The caller repeats a read call until a field has an expected value.",
      )
      .optional(),
  })
  .meta({ id: "step", description: "One call of an operation." });

const createResult = choice({
  refused: "The call fails.",
  kept: "The call succeeds and changes nothing.",
  changed: "The call succeeds and changes the resource.",
}).meta({ id: "createResult" });

const operation = z
  .strictObject({
    name: choice({
      create: "The operation that creates the resource.",
      read: "The operation that reads one resource.",
      update: "The operation that changes the resource.",
      delete: "The operation that deletes the resource.",
      list: "The operation that lists the resources.",
    }),
    steps: nonEmpty(step).describe(
      "The calls of the operation. The order of the list has no meaning. A step's `after` gives the calls that must precede it.",
    ),
    whenExists: withRules(
      z.strictObject({
        sameInput: createResult
          .describe(
            "What the provider does when the create request has the same values as the existing resource.",
          )
          .optional(),
        otherInput: createResult
          .describe(
            "What the provider does when the create request has different values from the existing resource.",
          )
          .optional(),
        error: errorRef
          .describe("The error that a refused call returns.")
          .optional(),
        proof: proof.optional(),
      }),
      {
        description:
          "What the provider does with a create request when a resource with the same identifier already exists.",
      },
      [{ description: "`whenExists` isn't empty.", minProperties: 1 }],
    ).optional(),
    readLag: z
      .strictObject({
        seconds: z
          .number()
          .min(0)
          .describe(
            "The number of seconds. 0 when the read operation shows the new state at once.",
          ),
        proof: proof.optional(),
      })
      .describe(
        "How long after the operation the read operation can still return the old state.",
      )
      .optional(),
    notes: z.array(note).describe("Other behaviours of the operation."),
  })
  .meta({ id: "operation" });

const limit = z
  .strictObject({
    kind: choice({
      resource: "The limit applies to the resource as a whole.",
      call: "The limit applies to a call.",
    }).describe("What the limit applies to."),
    what: z.string().describe("What is counted or measured."),
    max: z
      .string()
      .describe("The largest amount that the provider allows, with its unit."),
    error: errorRef
      .describe(
        "The error that the provider returns when a request passes the limit.",
      )
      .optional(),
    adjustable: z
      .boolean()
      .describe(
        "Whether the provider raises the limit when the account's owner asks.",
      )
      .optional(),
    proof: proof.optional(),
  })
  .meta({
    id: "limit",
    description:
      "A limit that applies to a call or to the resource as a whole.",
  });

const requestPart = choice({
  path: "A segment of the URL's path.",
  query: "A parameter of the URL's query string.",
  header: "An HTTP header.",
  part: "A part of a multipart body. Binary values are sent as files. Objects, lists, and `json` values are serialized as JSON. All other values are sent as text.",
}).meta({ id: "requestPart" });

const inRequest = requestPart.describe(
  "The part of the HTTP request that contains the property. Omit `in` when the property is in the body.",
);
const inAnswer = z
  .literal("header")
  .describe(
    "Set to `header` when the property comes from an HTTP response header (with `path` set to the header name). Omit `in` when the property is in the response body.",
  );
const pathText = z
  .string()
  .describe("A description of what is sent or returned under the path.");
const commaSeparated = z
  .literal(true)
  .describe(
    'Join list elements with commas into a single query parameter (for example, `scopes=a,b`). Elements in a comma-separated list cannot contain commas. Without this flag, query lists repeat the parameter for each element (for example, `scopes=a&scopes=b`). Valid only on list parameters with `in: "query"` in `sends`.',
  );

const mapping = z
  .strictObject({
    path: z
      .string()
      .describe(
        "The path to the property in the request or response (for example, `logGroups[].arn` or `result.id`). Use `$` for the whole body, or `$[]` when the body is a list (for example, `$` with a `binary` field for raw bytes, or `$[].key` for each element's `key`). `$` may only appear alone or followed by `[`. In responses, `[]` represents every resource element in a list. In requests, `[]` on a field mapping indicates a batch list where each element represents a resource, and all such mappings in the call must use the same list path. Use `[n]` for a specific list index (for example, `logGroupIdentifiers[0]`). In REST responses, `{field}` represents a dynamic map key whose value comes from a field sent in the request (for example, `result.values.{key_name}.value`). In requests, object and list-of-object fields automatically include their nested fields except those with `role: \"output\"`. To include a nested `output` field in a request, add an entry inside the outer mapping's path in the same request part (for example, `policies[].id` inside `policies`).",
      ),
    field: fieldPath.describe("The field that the path maps to."),
    text: pathText.optional(),
    in: inRequest.optional(),
    commaSeparated: commaSeparated.optional(),
  })
  .meta({
    id: "mapping",
    description: "A mapping between a call's request or response and a field.",
  });

const answerMapping = mapping.extend({ in: inAnswer.optional() }).meta({
  id: "answerMapping",
  description: "A mapping between a call's response and a field.",
});

const unmapped = z
  .strictObject({
    path: z
      .string()
      .describe(
        "The path to the property in the request or response (for example, `logGroups[].arn` or `result.id`). Use `[]` for every element of a list. A path extending another unmapped `object` or `list<object>` defines a member of that container (for example, `dataSources[].name` inside `dataSources`), and members may also map fields (for example, `Attributes.DelaySeconds` inside `Attributes`). A list of a non-object type (such as `list<string>`) supports only the element path `<container>[]` (for example, `QueueUrls[]`). In requests, every container with unmapped members must also be declared as its own entry, except for the whole-body path `$`. `$`, `$[]`, and `{field}` follow the same rules as in `Mapping.path`.",
      ),
    type: z.string().describe(`The type of the value. ${typeDescription}`),
    text: pathText.optional(),
    values: someStrings
      .describe("The values the provider accepts, when the type is `enum`.")
      .optional(),
    omittedWhen: z
      .string()
      .describe(
        "The read response leaves the field out in certain cases, for example, a cursor property that is omitted on the last page.",
      )
      .optional(),
    required: z
      .literal(true)
      .describe(
        "The provider rejects requests that omit this property. On a container with nested members, `required` applies only to the container itself, while each nested member's own `required` (or its mapped field's `required`) controls whether the container can omit that member. Valid only in `sends`. Mapped properties derive their requirement from the field's `required` entries instead.",
      )
      .optional(),
    const: z
      .union([z.string(), z.number(), z.boolean()])
      .describe(
        "A fixed value sent in every request without caller input. Must match `type` and `values`. Valid only in `sends`, at the top level or as a direct property of a list element.",
      )
      .optional(),
    in: inRequest.optional(),
    commaSeparated: commaSeparated.optional(),
  })
  .meta({
    id: "unmapped",
    description:
      "A path in a call's request or response that maps to no field.",
  });

const answerUnmapped = unmapped
  .extend({
    in: inAnswer.optional(),
    sensitive: z
      .literal(true)
      .describe(
        "Marks the returned value as a secret. Valid only on calls listed in `otherCalls`. Secrets stored on the resource should be mapped to a field with `sensitive: true` instead.",
      )
      .optional(),
  })
  .meta({
    id: "answerUnmapped",
    description: "A path in a call's response that maps to no field.",
  });

const call = withRules(
  z.strictObject({
    name: z
      .string()
      .describe(
        "The call's name in the provider's API model, such as `CreateQueue`. For REST APIs, the HTTP method and path, such as `GET /accounts/{account_id}/workers/scripts`.",
      ),
    function: z
      .string()
      .regex(/^[a-z][A-Za-z0-9]*$/)
      .describe(
        "The name of the function that calls a REST API's call, such as `getCustomDomain`. Every blueprint of a service that lists the call gives it the same name, and no other call of the service has the name.",
      )
      .optional(),
    unlisted: z
      .literal(true)
      .describe(
        "The call is absent from the provider's API model (for example, an internal endpoint used by the provider's own CLI).",
      )
      .optional(),
    sends: z
      .array(z.union([mapping, unmapped]))
      .describe(
        "The names in the call's request. Each one is a mapping or an unmapped name.",
      ),
    returns: z
      .array(z.union([answerMapping, answerUnmapped]))
      .describe(
        "The names in the call's response. Each one is a mapping or an unmapped name.",
      ),
    pages: z
      .string()
      .describe(
        "The name in the request that takes the token for the next page.",
      )
      .optional(),
    omitted: choice({
      kept: "The field keeps its value.",
      removed: "The call removes the value.",
    })
      .describe("What the call does to a field that the request leaves out.")
      .optional(),
    notFound: withRules(
      z.strictObject({
        error: errorRef.describe("The error that the call returns.").optional(),
        empty: z
          .string()
          .describe("The name in the response whose value is an empty list.")
          .optional(),
        succeeds: z.literal(true).describe("The call succeeds.").optional(),
        proof: proof.optional(),
      }),
      {
        description: "What the call returns when the resource doesn't exist.",
      },
      [
        oneOfKeys(
          "A `notFound` has exactly one of `error`, `empty` and `succeeds`.",
          ["error", "empty", "succeeds"],
        ),
      ],
    ).optional(),
    permission: z
      .string()
      .describe(
        "The permissions that the caller needs for the call, such as `events:PutRule; iam:PassRole with RoleArn`.",
      )
      .optional(),
    proof: proof
      .describe(
        "The sources and tests that prove the call's `sends`, `returns`, `pages`, `omitted` and `permission`.",
      )
      .optional(),
    notes: z.array(note).describe("Other behaviours of the call.").optional(),
  }),
  { id: "call", description: "A call to the provider's API." },
  [
    {
      description:
        "A call has a `function` exactly when its name is a REST API's method and path.",
      if: { properties: { name: { pattern: "^[A-Z]+ /" } } },
      then: { required: ["function"] },
      else: { not: { required: ["function"] } },
    },
  ],
);

/** How a resource is managed through its provider's API. */
export const blueprint = z
  .strictObject({
    $schema: z.string().optional(),
    id: resourceId.describe("The resource's identifier in this repository."),
    version: z
      .string()
      .regex(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/)
      .describe(
        "The blueprint's semantic version. It changes when a fact in the blueprint changes.",
      ),
    provider: z
      .string()
      .describe("The name of the provider e.g. Cloudflare, AWS"),
    service: z.string().describe("The name of service e.g. R2, Lambda."),
    name: z
      .string()
      .describe("The resource's name in the provider's API model."),
    title: z.string(),
    summary: z
      .string()
      .describe("A short description of what the resource does."),
    identity: z.strictObject({
      key: z
        .union([fieldPath, nonEmpty(fieldPath)])
        .describe(
          "The field or fields whose combined values are unique to one resource.",
        ),
      reuseDelay: z
        .strictObject({
          seconds: z
            .number()
            .min(0)
            .describe(
              "The number of seconds. 0 when the identifier can be used at once.",
            ),
          error: errorRef
            .describe(
              "The error that the create operation returns during that time.",
            )
            .optional(),
          proof: proof.optional(),
        })
        .describe(
          "How long before you can create a resource with the same identifier",
        )
        .optional(),
      notes: z.array(note).describe("Other behaviours of the identity."),
    }),
    related: z
      .array(
        z.strictObject({
          id: resourceId.describe("The `id` of the other resource."),
          name: z
            .string()
            .describe("The provider's name for the other resource."),
        }),
      )
      .describe(
        "The other resources that a field of this resource references.",
      ),
    fields: z
      .array(field)
      .describe("Every value that the provider stores on the resource."),
    calls: z
      .array(call)
      .describe(
        "The API calls to create, read, change or delete the resource.",
      ),
    operations: z.array(operation),
    otherCalls: z
      .array(
        z.strictObject({
          call: z.string().describe("The name of a call in `calls`."),
          description: z
            .string()
            .describe(
              "Purpose of the call (for example, generating short-lived credentials to push images to a registry).",
            ),
        }),
      )
      .describe(
        "Non-lifecycle calls in `calls` associated with the resource that are not steps of any operation (for example, generating short-lived credentials). These calls do not persist resource state, cannot appear in any field's `createCall`, `changeCall`, `unsetCall`, or `readCall`, and cannot map fields in `returns`. Returned secrets use unmapped entries with `sensitive: true`, and `sends` may map the fields that identify the resource.",
      )
      .optional(),
    errors: z.array(error),
    limits: z.array(limit),
  })
  .meta({
    title: "Blueprint",
    description: "How a resource is managed through its provider's API.",
  });
