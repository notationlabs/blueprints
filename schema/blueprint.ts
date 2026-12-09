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

// `json` is any JSON value: an object, a list, a string, a number, a boolean
// or null.
const scalarType =
  "string|integer|long|number|boolean|enum|timestamp|object|binary|json";
const fieldType = `${scalarType}|list<(${scalarType})>|map<string, (${scalarType})>`;

const typeDescription =
  "`integer` and `long` are whole numbers, and `number` is a number that can have a fraction, such as `1.5`. `timestamp` is a point in time, which an AWS SDK takes and returns as a `Date` and a REST API sends as a string, such as `2024-05-01T12:00:00Z`.";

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
        `The type of the field's value. ${typeDescription} \`json\` is any JSON value, which is sent as its JSON text in a part, a query, a header or a path, so that a string goes as \`"hello"\`.`,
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
            "The call that refuses the request. Its `sends` map the field, a field that the field is inside, or a field inside the field. When its `sends` list the unmapped object that the field is mapped inside, that object has `required` too.",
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
      "The name of the call. A list names the calls capable of the step, of which the caller makes one, such as a call that deletes one resource and a call whose request carries many, which `[]` on a name that maps a field shows. Another step's `after` may name any call of the list.",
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
  part: "A part of a multipart body. A binary is sent as a file, an object, a list or a `json` value as JSON, and any other value as text.",
}).meta({ id: "requestPart" });

const inRequest = requestPart.describe(
  "The part of the HTTP request that contains the property. Omit `in` when the property is in the body.",
);
const inAnswer = z
  .literal("header")
  .describe(
    "`header` when the property is an HTTP header of the answer, whose path is the header's name. Omit `in` when the property is in the body.",
  );
const pathText = z
  .string()
  .describe("A description of what is sent or returned under the path.");
const commaSeparated = z
  .literal(true)
  .describe(
    "The query sends the list as one parameter whose value is the entries separated by commas, such as `scopes=a,b`, which an entry with a comma can't be sent in. Without `commaSeparated`, the query repeats the parameter for each entry, such as `scopes=a&scopes=b`. Only a list in the query of `sends` has `commaSeparated`.",
  );

const mapping = z
  .strictObject({
    path: z
      .string()
      .describe(
        "The path to the property in the request or response, such as `logGroups[].arn` or `result.id`. `$` is the whole body, and `$[]` steps into a body that is a list: `$` with a `binary` field is the body as raw bytes, and `$[].key` is the `key` of each entry of the body. `$` is only on its own or followed by `[`. In a response, `[]` means every entry of a list, each of which is one resource. In a request, `[]` on a name that maps a field also means that each entry of the list is one resource, so the request carries many resources: `$[].key` sends the key of each. A call's names that map a field with `[]` share one list. `[n]` is the entry at position n of a list: `logGroupIdentifiers[0]` sends the field as the only entry of `logGroupIdentifiers`. A segment `{field}`, such as `result.values.{key_name}.value`, is the entry of a map whose key is the value of `field`, which the call sends; only a REST call's response has it. In a request, a field that is an object or a list of objects is sent with the fields inside it, except for those with the role `output`. When a call does send such a field, its `sends` list it as a name inside the name of the outer field. That name maps the field at the same place inside the outer field, in the same part of the request, as `policies[].id` maps the field `policies[].id` inside `policies`.",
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
        "The path to the property in the request or response, such as `logGroups[].arn` or `result.id`. `[]` means every entry of a list. A path that continues the path of another unmapped name gives a member of that name's value, which is an `object` or a `list<object>`: `dataSources[].name` is the `name` of each entry of `dataSources`. A member may map a field, as `Attributes.DelaySeconds` does inside `Attributes`. A `list` of a type without members, such as `list<string>`, has one member, the path with `[]`: `QueueUrls[]` is each entry of `QueueUrls`. A request lists the unmapped name of each object that its unmapped members are in, other than `$`, the whole body, and may list the object that a field is in. `$`, `$[]` and `{field}` are as in a mapping's path.",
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
        "The call refuses a request that leaves out the name. On a name whose value has members, `required` covers only the name: each member's own `required`, or its field's, says whether the value can leave the member out. A member of another unmapped name is required in that name's value, and that name's own `required` says whether the request can leave the value out. Only a name in `sends` has `required`. A name that maps a field is required when the field's `required` names the call.",
      )
      .optional(),
    const: z
      .union([z.string(), z.number(), z.boolean()])
      .describe(
        "The value that every request sends, which the caller doesn't give. It fits `type` and `values`. A `const` is a name of the request, or a member of the entries of a list that the request sends. Only a name in `sends` has `const`.",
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
        "The value is a secret. Only a call in `otherCalls` returns an unmapped secret: a secret that the provider stores on the resource is a field with `sensitive`.",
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
        "The provider's API model doesn't list the call, such as a call that the provider's own tools make.",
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
              "What a program makes the call for, such as making short-lived credentials to push images to a registry.",
            ),
        }),
      )
      .describe(
        "The calls in `calls` that a program makes about the resource and that are not steps of its operations, such as a call that makes credentials for it. Such a call stores nothing, no field's `createCall`, `changeCall`, `unsetCall` or `readCall` names it, and its returns map no field. A secret that it returns is an unmapped name with `sensitive`. Its `sends` may map the fields that address the resource.",
      )
      .optional(),
    errors: z.array(error),
    limits: z.array(limit),
  })
  .meta({
    title: "Blueprint",
    description: "How a resource is managed through its provider's API.",
  });
