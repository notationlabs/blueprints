import { z } from "zod";
import { withRules, type Rule } from "./rules.ts";

// Source of truth for the blueprint schema. `pok schema` generates
// blueprint.schema.json and index.d.ts from this file. A schema with an `id`
// becomes a `$defs` entry and a named type. Calling `.describe()` on a
// reference documents the property, while `meta.description` documents the
// type itself.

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
    "Dot-separated path to a field, with `[]` for list or map entries, such as `cors.rules[].allowed.origins`.",
});

const test = z
  .strictObject({
    path: z
      .string()
      .regex(/^tests\//)
      .describe("Path to the test file in this repository."),
    name: z.string().describe("Name of the test that proves the claim."),
    verifiedAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .describe("Date the test last passed, as `YYYY-MM-DD`."),
  })
  .meta({
    id: "test",
    description:
      "A test in this repository and the date its assertions passed.",
  });

const text = z.string().regex(/\S/);

const sourceId = z.string().regex(/^S[1-9][0-9]*$/);
const testId = z.string().regex(/^T[1-9][0-9]*$/);
const claimKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]*$/);

// Zod drops __proto__ from a record before it validates the keys.
function dictionary<T extends z.ZodType>(key: z.ZodString, item: T) {
  return z.preprocess(
    (value, ctx) => {
      if (
        value &&
        typeof value === "object" &&
        Object.hasOwn(value, "__proto__")
      )
        ctx.addIssue({ code: "custom", message: "Invalid key: __proto__" });
      return value;
    },
    z.record(key, item),
  );
}

const source = z
  .strictObject({
    url: z.url().regex(/^https:\/\//),
    basis: choice({
      specification: "A rule stated in the documentation or API model.",
      example: "A sample request, response or use of the API.",
      implementation: "Behaviour inferred from source code.",
    }).optional(),
    locations: withRules(
      dictionary(sourceId, text),
      {
        description:
          "Map each source ID to the section, property or lines supporting the claim. Each ID must be unique across the blueprint.",
      },
      [{ minProperties: 1, description: "Include at least one location." }],
    ),
  })
  .meta({ id: "source" });

const claim = z
  .strictObject({
    statement: text.describe(
      "A single assertion and the conditions under which it applies.",
    ),
    provider: nonEmpty(sourceId)
      .describe("Location IDs for material published by the provider.")
      .optional(),
    thirdParty: nonEmpty(sourceId)
      .describe("Location IDs for material published by other authors.")
      .optional(),
    tests: nonEmpty(testId)
      .describe(
        "Test IDs for observations under the tested conditions. A passing test alone cannot establish a provider guarantee.",
      )
      .optional(),
  })
  .meta({ id: "claim" });

const conflict = z
  .strictObject({
    between: z
      .tuple([claimKey, claimKey])
      .meta({ uniqueItems: true })
      .describe(
        "Two distinct keys in the same claims object, in either order.",
      ),
    reason: text.describe(
      "Why the statements disagree under the same conditions.",
    ),
  })
  .meta({ id: "conflict" });

const claims = withRules(
  dictionary(claimKey, claim),
  {
    id: "claims",
    description:
      "Name each assertion about this object. Cite only the sources and tests supporting that assertion.",
  },
  [{ description: "Include at least one claim.", minProperties: 1 }],
);
const conflicts = nonEmpty(conflict)
  .describe(
    "List each conflicting pair once. A missing citation is not a conflict.",
  )
  .optional();
const evidence = { claims: claims.optional(), conflicts };

// At least one entry must satisfy the rule, so the map cannot consist
// entirely of entries that fail it.
const someClaim = (rule: Rule): Rule => ({
  not: { additionalProperties: { not: rule } },
});
const cited = someClaim({
  anyOf: ["provider", "thirdParty", "tests"].map((key) => ({
    required: [key],
  })),
});
const supportedClaims = withRules(
  dictionary(claimKey, claim),
  {
    id: "supportedClaims",
  },
  [{ ...cited, description: "At least one claim must cite a source or test." }],
);
const supportedEvidence = { claims: supportedClaims, conflicts };

/** An explicit claim that a fact is true of every call in a scope. */
const everyCall = (description: string) =>
  z
    .strictObject({ ...supportedEvidence })
    .describe(description)
    .optional();

const calls = someStrings.meta({
  id: "calls",
  description: "Names of calls in `calls`.",
});

const callRef = z
  .union([
    z.string().describe("Name of a call in `calls`."),
    z
      .strictObject({
        blueprintId: resourceId.describe(
          "The `id` of another blueprint of the same service, which lists the call.",
        ),
        call: z
          .string()
          .describe("Name of a call in that blueprint's `calls`."),
      })
      .describe(
        "A call that another blueprint of the service lists, made on this resource.",
      ),
  ])
  .meta({
    id: "callRef",
    description:
      "A call, by its name in `calls`, or by `blueprintId` and `call` when another blueprint of the same service lists it. The call must identify this resource through a request template or a field mapped by a `subResource` link.",
  });

const callRefs = nonEmpty(callRef).meta({
  id: "callRefs",
  description:
    "Calls, which may include calls that another blueprint of the service lists.",
});

const note = withRules(
  z.strictObject({
    behaviour: z.string().describe("What the provider does."),
    appliesTo: z
      .string()
      .describe(
        "Path of the property that this note is about, relative to the object containing `notes`.",
      )
      .optional(),
    status: choice({
      verified: "A cited test or source shows the behaviour.",
      assumed:
        "The cited test or source doesn't conclusively show the behaviour.",
      unverified: "No test or source supports the behaviour.",
    }).describe(
      "How well the behaviour is proved. Use `verified` for direct evidence, `assumed` for partial support and `unverified` when the behaviour has no supporting evidence.",
    ),
    ...evidence,
    testBlockedBy: z
      .union([
        choice({
          "credentials-lack-permission":
            "The test account lacks a required permission.",
          "account-lacks-feature":
            "The test account lacks a required feature, such as a paid plan.",
          "needs-other-partition":
            "The behaviour only occurs in another provider partition, such as AWS GovCloud.",
          "needs-other-region":
            "The behaviour only occurs in a region unavailable to the test account.",
          "provider-error-not-reproducible":
            "The error can't be triggered reliably in a test.",
          "would-exhaust-shared-rate-limit":
            "The test would exhaust a rate limit shared with other tests.",
          "needs-long-wait":
            "Testing requires waiting longer than a test run allows.",
          "needs-older-resource":
            "The behaviour only occurs on legacy resources created before a cutoff date.",
        }),
        z.string(),
      ])
      .describe("Why the behaviour couldn't be tested.")
      .optional(),
    testBlockReason: z
      .string()
      .describe("Details of what prevents testing the behaviour.")
      .optional(),
  }),
  {
    id: "note",
    description:
      "A provider behaviour that callers need to handle and that isn't captured elsewhere in the blueprint.",
  },
  [
    {
      description:
        "A `verified` or `assumed` note must include a claim with supporting evidence.",
      if: {
        required: ["status"],
        not: { properties: { status: { const: "unverified" } } },
      },
      then: { required: ["claims"], properties: { claims: cited } },
    },
    {
      description:
        "An `unverified` note must include `testBlockedBy` and `testBlockReason`, and cannot include `appliesTo` or `claims`.",
      if: {
        required: ["status"],
        properties: { status: { const: "unverified" } },
      },
      then: {
        required: ["testBlockedBy", "testBlockReason"],
        not: {
          anyOf: [{ required: ["appliesTo"] }, { required: ["claims"] }],
        },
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
  "already exists": "A resource with this identifier already exists.",
  retry: "Transient error that can succeed if retried.",
  quota: "A provider limit or quota was exceeded.",
  "invalid input": "A value in the request is not valid.",
  permission: "The caller isn't allowed to make the call.",
  unknown: "The cause isn't known.",
});
const errorKind = z
  .union([refused, ...otherErrorKind.options])
  .meta({ id: "errorKind", description: "The kind of error." });

const errorCode = z.string().describe("Provider error code.");
const errorMessage = z
  .string()
  .describe(
    "Template of the provider's error message, such as `The bucket you tried to delete ({bucket_name}) is not empty (account {account_id}).`.",
  );

const errorRef = z
  .strictObject({
    ...evidence,
    code: errorCode.optional(),
    kind: errorKind,
    message: errorMessage.optional(),
  })
  .meta({ id: "errorRef", description: "Reference to an entry in `errors`." });

// The fields of an error besides its `kind` and `reason`.
const errorFields = {
  code: errorCode
    .describe(
      "Provider error code. Omit when it isn't recorded. Note: an error whose answer has no code has `withoutCode` instead. An entry with a `status` and no `code`, `withoutCode` or `message` describes any error with that status, whatever its code, that no other entry describes.",
    )
    .optional(),
  withoutCode: z
    .strictObject({ ...supportedEvidence })
    .describe("The provider's answer has no error code.")
    .optional(),
  message: errorMessage.optional(),
  status: z.int().describe("HTTP status code.").optional(),
  calls: someStrings
    .describe(
      "The only calls that can return this error. Omit when it isn't recorded which calls can return it. Note: an error that every call can return has `everyCall` instead.",
    )
    .optional(),
  everyCall: everyCall(
    "Every call in `calls` of the blueprint can return this error. The proof covers each of them, such as an API model that gives the error for each call. A service-wide list of possible errors is insufficient.",
  ),
  missingFromApiModel: z
    .literal(true)
    .describe(
      "The error is returned by the provider but missing from its API model.",
    )
    .optional(),
  ...evidence,
  callMayHaveApplied: z
    .strictObject({
      value: z
        .boolean()
        .describe(
          "`true` if the call may have modified the resource, `false` if it had no effect.",
        ),
      ...evidence,
    })
    .describe(
      "Whether the call may have modified the resource despite returning this error.",
    )
    .optional(),
  notes: z.array(note).describe("Other behaviours of the error.").optional(),
};

const errorRules = [
  {
    description:
      "An error has `calls` or `everyCall`, or neither when it isn't recorded which calls can return it.",
    not: { required: ["calls", "everyCall"] },
  },
  {
    description: "An error with `withoutCode` has no `code`.",
    not: { required: ["code", "withoutCode"] },
  },
];

const error = withRules(
  z.discriminatedUnion("kind", [
    z.strictObject({
      kind: refused,
      reason: z
        .string()
        .describe("Why the provider refuses the call.")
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
            ? "Only a `refused` error can have a `reason`."
            : undefined,
      },
    ),
  ]),
  {
    id: "error",
    description:
      "An error the provider can return. Entries with the same code and kind must have different message templates and explicitly name disjoint sets of calls.",
  },
  errorRules,
);

// A `requiredWhen` is a condition with the error of a request that leaves the
// field out. The other conditions don't refuse a request, so they have no
// error.
const conditionShape = {
  field: fieldPath.describe("Field this condition tests."),
  is: strings
    .describe("Matches when the field has one of these values.")
    .optional(),
  not: strings
    .describe("Matches when the field has none of these values.")
    .optional(),
  set: z.literal(true).describe("Matches when the field is set.").optional(),
  unset: z
    .literal(true)
    .describe("Matches when the field is unset.")
    .optional(),
  ...evidence,
};

const oneConditionKey = oneOfKeys(
  "A condition must set exactly one of `is`, `not`, `set`, and `unset`.",
  ["is", "not", "set", "unset"],
);

// What every condition tests, whichever key it sets.
const afterTheCall =
  "It tests the field's value after the call: the value that the call sends or, when the call leaves the field out and the resource keeps it, the resource's current value.";

const condition = withRules(
  z.strictObject(conditionShape),
  {
    id: "condition",
    description: `A condition on the value of another field. ${afterTheCall}`,
  },
  [oneConditionKey],
);

const requiredCondition = withRules(
  z.strictObject({
    ...conditionShape,
    error: errorRef
      .describe("Error returned when the field is omitted.")
      .optional(),
  }),
  {
    id: "requiredCondition",
    description: `A condition on the value of another field under which the provider requires this field. ${afterTheCall}`,
  },
  [oneConditionKey],
);

const rejectedInput = withRules(
  z.strictObject({
    valueOrPattern: z
      .string()
      .describe(
        "The rejected value, or a description of the values that are rejected.",
      ),
    when: condition
      .describe(
        "Condition on another field under which these values are rejected.",
      )
      .optional(),
    calls: callRefs
      .describe(
        "The only calls that reject these values. Omit when it isn't recorded whether each call that sets the field rejects them. At least one of them does. Note: the `error` names an entry in the `errors` of the blueprint that lists each call.",
      )
      .optional(),
    everySetter: everyCall(
      "Every call that sets the field rejects these values. Send the values through each call in `setOnCreateBy` and `updatedBy` to prove this.",
    ),
    error: errorRef.describe("Error returned by the provider."),
    ...evidence,
  }),
  {
    id: "rejectedInput",
    description: "Input values the provider rejects for this field.",
  },
  [
    {
      description:
        "A rejected input has `calls` or `everySetter`, or neither when it isn't recorded which setters reject the values.",
      not: { required: ["calls", "everySetter"] },
    },
    {
      description:
        "A rejected input proved by `tests` must include `error.message`.",
      if: {
        required: ["claims"],
        properties: { claims: someClaim({ required: ["tests"] }) },
      },
      then: { properties: { error: { required: ["message"] } } },
    },
  ],
);

const scalarType =
  "string|integer|long|number|boolean|enum|timestamp|object|binary|json";
// A map's entries can be maps, such as an API Gateway integration's
// `ResponseParameters`, which maps a status code to a map of mappings.
const fieldType = `${scalarType}|list<(${scalarType})>|map<string, (${scalarType})>|map<string, map<string, (${scalarType})>>`;

const builderName = z.string().regex(/^[a-z][A-Za-z0-9]*$/);
const childField = fieldPath.describe("Field in the sub-resource blueprint.");

const subResourceMapping = z
  .union([
    z.strictObject({
      parent: fieldPath.describe(
        "Path from a top-level field of the parent, such as `ARN` or `Tags.Items[].Key`. A list or map entry must belong to the linked collection or an enclosing collection.",
      ),
      child: childField,
      mapKey: z
        .literal(true)
        .describe(
          "Use the key of this map entry instead of its value. `parent` must name the linked map or an enclosing map.",
        )
        .optional(),
    }),
    z.strictObject({
      builderFunction: builderName.describe(
        "Name of the request template that builds the child field from this parent's fields. Define the template on the mapped request property in the sub-resource blueprint.",
      ),
      child: childField,
    }),
  ])
  .meta({
    id: "subResourceMapping",
    description: "Where a sub-resource field gets its value.",
  });

const linkCondition = condition
  .describe(
    "Apply this link only when the condition matches. Test each entry separately using the resulting resource state. Use `true` and `false` as strings for boolean fields.",
  )
  .optional();

const subResource = z
  .strictObject({
    blueprintId: resourceId.describe("The ID of the sub-resource blueprint."),
    when: linkCondition,
    mappings: nonEmpty(subResourceMapping).describe(
      "Map every identity field and every other property the parent supplies. Map each child field once. For a collection, at least one identity field must come from the entry or its map key.",
    ),
  })
  .meta({
    id: "subResource",
    description:
      "The resource represented by this field or by each entry in a list or map. Each parent links to the same blueprint when the provider uses the same calls to manage the sub-resource.",
  });

const field = withRules(
  z.strictObject({
    claims: claims.optional(),
    conflicts,
    name: z
      .string()
      .regex(/^[^.[\]]+$/)
      .describe("The property's name in the provider's API model."),
    description: z.string().describe("What the field is for.").optional(),
    type: z
      .string()
      .regex(new RegExp(`^(${fieldType})$`))
      .describe(
        "The type of the field's value: a scalar type, such as `string`, a list or map of one, such as `list<string>` or `map<string, string>`, or a map of maps of one, such as `map<string, map<string, string>>`.",
      ),
    get fields() {
      return z
        .array(field)
        .describe(
          "Nested fields of an `object`, `list<object>`, `map<string, object>`, or `map<string, map<string, object>>`.",
        )
        .optional();
    },
    values: someStrings
      .describe(
        "Allowed values for the field. Keep documented values even when the test account lacks access to them.",
      )
      .optional(),
    readOnlyValues: z
      .strictObject({
        values: someStrings.describe(
          "Values in the field's `values` that requests can't send.",
        ),
        ...evidence,
      })
      .describe(
        "Values of an `enum` field that reads can return and requests can't send, such as a kind that only the provider gives. Show both a read returning the value and a rejected request that sends it. Record the refusal in `rejectedInputs`. Note: the client's request types leave them out, and its response and resource types keep them.",
      )
      .optional(),
    preservesVariantsOnRead: z
      .strictObject({ ...evidence })
      .describe(
        "Each read returns the object that has this `enum` field as one of the variants that a request's type gives it: with the members that the field's value requires, and only those that it accepts. Send and read back every variant before making this claim. Note: the client's response types give the object the same union as its request types. Its resource type stays one type.",
      )
      .optional(),
    constraints: z
      .string()
      .describe(
        "Validation rules on the value, such as length, pattern, range, or item count.",
      )
      .optional(),
    subResource: subResource
      .describe(
        "Link the field that represents a sub-resource to its blueprint. For a collection, put the link on the list or map itself, such as `Tags.Items` rather than its wrapper `Tags`.",
      )
      .optional(),
    references: z
      .strictObject({
        resource: z
          .string()
          .describe("The `id` of a resource in `referencedResources`."),
        field: fieldPath.describe("Referenced field on the target resource."),
        when: linkCondition,
        whenMissing: z
          .strictObject({
            result: choice({
              refused: "The call fails.",
              accepted: "The call succeeds.",
            }),
            calls: someStrings
              .describe(
                "The only calls with this behaviour. Omit when it isn't recorded whether each call that sets the field has it. At least one of them does.",
              )
              .optional(),
            everySetter: everyCall(
              "Every call that sets the field has this behaviour. The proof shows it for each of them.",
            ),
            error: errorRef
              .describe("Error returned when the call is refused.")
              .optional(),
            ...evidence,
          })
          .describe(
            "Provider behaviour when the referenced resource doesn't exist.",
          )
          .optional(),
        whenDeleted: note
          .describe(
            "How the resource behaves after the referenced resource is deleted.",
          )
          .optional(),
      })
      .describe("The resource that the field's value identifies.")
      .optional(),
    sensitive: z
      .literal(true)
      .describe(
        "The value is a secret that the provider stores on the resource. Note: a secret that a call returns without storing it, such as short-lived credentials, is an unmapped name with `sensitive` instead.",
      )
      .optional(),
    role: choice({
      input: "A caller can set it.",
      output: "Only the provider sets it.",
    }).describe("Who sets the field."),
    requiredBy: nonEmpty(
      z.strictObject({
        call: z.string().describe("Name of the call in `calls`."),
        error: errorRef
          .describe("Error returned when the field is omitted.")
          .optional(),
        ...evidence,
      }),
    )
      .describe(
        "Calls that reject requests missing this field, whether to write the field or identify the resource. An SDK type alone cannot show that the provider rejects omission. Note: it isn't recorded that a call outside the list needs the field, so the client lets a caller leave it out.",
      )
      .optional(),
    requiredWhen: requiredCondition
      .describe("Condition under which the provider requires this field.")
      .optional(),
    uniqueBy: nonEmpty(
      z.strictObject({
        fields: someStrings.describe(
          "Field paths within each entry, such as `id` or `condition.type`. Duplicate entries are rejected when all listed fields match.",
        ),
        error: errorRef
          .describe("Error returned on duplicate entries.")
          .optional(),
        ...evidence,
      }),
    )
      .describe(
        "Combinations of entry fields that must be unique across the list.",
      )
      .optional(),
    acceptedWhen: condition
      .describe("Condition under which the provider accepts this field.")
      .optional(),
    rejectedInputs: z
      .array(rejectedInput)
      .describe("Input values the provider rejects for this field.")
      .optional(),
    setOnCreateBy: calls
      .describe("Calls that set this field when creating the resource.")
      .optional(),
    updatedBy: callRefs
      .describe(
        "Calls with which a caller can change this input field after the resource is created. Omit when this isn't recorded, which doesn't mean that the field can't be changed. Note: an input field that no call can change has `createOnly` instead.",
      )
      .optional(),
    createOnly: z
      .literal(true)
      .describe(
        "No call can change this input field once the resource is created. Changing the value needs the resource to be replaced. A missing update operation alone does not prove this.",
      )
      .optional(),
    ignoredOnUpdateBy: z
      .strictObject({
        calls: calls.describe(
          "Calls in `setOnCreateBy` that ignore this field on update.",
        ),
        conflicts,
        claims: supportedClaims.describe(
          "Sources or tests proving each call ignores this field on update. A test sets the field on create, runs the call with a different value and again with the field omitted, and checks after each that the initial value is unchanged.",
        ),
      })
      .describe(
        "Calls that set this field on create and ignore it when updating an existing resource. The field stays unchanged on update whether it is sent or omitted, regardless of `onOmittedFields`. Each call must be in `setOnCreateBy`, not `updatedBy` or `clearedBy`.",
      )
      .optional(),
    changedBy: callRefs
      .describe(
        "Calls that change the value of this output field as a side effect. Omit when this isn't recorded. A consumer must then assume that any update of the resource may change the field. Note: an output field that can't change has `immutable` instead.",
      )
      .optional(),
    issuance: z
      .strictObject({
        propagation: choice({
          eventual: "The new credential may not be accepted at once.",
          immediate: "The new credential works immediately.",
        }),
        onlyReturnedBy: z
          .boolean()
          .describe(
            "The recorded returnedBy calls are exhaustive for this credential.",
          ),
        ...supportedEvidence,
      })
      .describe(
        "Availability of a sensitive output after create, independent of resource read lag.",
      )
      .optional(),
    rotation: z
      .strictObject({
        call: z
          .string()
          .describe("Call that returns a replacement credential."),
        preservesIdentity: z.boolean(),
        invalidatesPrevious: z.boolean(),
        propagation: choice({
          eventual:
            "Acceptance of the replacement and revocation of the previous value may lag independently. No bound or overlap is promised.",
          immediate: "Both effects are synchronous.",
        }).optional(),
        ...supportedEvidence,
      })
      .describe(
        "Effect of rotating this sensitive output. Omission means unknown.",
      )
      .optional(),
    immutable: z
      .strictObject({
        note: z
          .string()
          .describe(
            "What the proof covers, such as the calls that the test makes between its reads.",
          )
          .optional(),
        conflicts,
        claims: supportedClaims.describe(
          "Sources and tests that show that the value doesn't change. Change the resource through every update call and compare the field before and after each change. For an identity field, finding the resource by the same key also counts. Rule out changes to any underlying value elsewhere. Omit this claim for resources without updates or values assigned after creation.",
        ),
      })
      .describe(
        "The output field is set when the resource is created, and keeps its value until the resource is deleted. No call changes it, and neither does a change made elsewhere, such as to a setting of the account. Omit when this isn't recorded. A consumer must then assume that any update of the resource may change the field. Note: an input field that can't be changed has `createOnly` instead.",
      )
      .optional(),
    onOmittedEntries: z
      .strictObject({
        entries: choice({
          kept: "Omitted entries remain.",
          removed: "Omitted entries are removed.",
        }),
        ...evidence,
      })
      .describe(
        "What the calls in `updatedBy` do to map or list entries omitted from the request.",
      )
      .optional(),
    precondition: z
      .strictObject({
        calls: strings.describe(
          "Calls that accept this field as a precondition.",
        ),
        error: errorRef
          .describe("Error returned when the precondition fails.")
          .optional(),
        ...evidence,
      })
      .describe(
        "Calls that support optimistic concurrency using this field. The provider rejects the call if the sent value doesn't match the resource's current value.",
      )
      .optional(),
    clearedBy: calls
      .describe("Calls that remove this field's value.")
      .optional(),
    clearRequest: withRules(
      z.strictObject({
        value: z
          .string()
          .describe("JSON value sent to clear the field.")
          .optional(),
        omit: z
          .literal(true)
          .describe("Omit the field from the request to clear it.")
          .optional(),
        removes: z
          .literal(true)
          .describe(
            "The call itself deletes the value, such as deleting a policy.",
          )
          .optional(),
        ...evidence,
      }),
      {
        description:
          "How the calls in `clearedBy` are asked to remove the field's value.",
      },
      [
        oneOfKeys(
          "`clearRequest` must set exactly one of `value`, `omit`, and `removes`.",
          ["value", "omit", "removes"],
        ),
      ],
    ).optional(),
    cannotClear: z
      .strictObject({ ...evidence })
      .describe(
        "Once set, the field's value can't be removed by any call, so removing it needs the resource to be replaced. Test every removal method the API suggests, including omission, null or an empty string where applicable. Record side effects in a note. A field with `clearedBy` has no `cannotClear`.",
      )
      .optional(),
    returnedBy: callRefs
      .describe(
        "Calls that return this field, with which a consumer can read it. Another call may return it too, when the call's `returns` map the field. Omit when this isn't recorded. Note: a field that no call returns has `neverReturned` instead.",
      )
      .optional(),
    neverReturned: z
      .strictObject({
        note: z
          .string()
          .describe(
            "Where an answer shows the value in another form, such as a queue's name inside its URL.",
          )
          .optional(),
        conflicts,
        claims: supportedClaims.describe(
          "Sources and tests that show that the answers leave the field out, for each call in `calls` that reads or changes the resource. Set a distinct value and check that each response omits both the field name and its value.",
        ),
      })
      .describe(
        "No call returns this field as a value of its own, so a consumer can't read it back to compare it.",
      )
      .optional(),
    readWhenNeverSet: withRules(
      z.strictObject({
        value: z
          .string()
          .describe("Default value returned by reads.")
          .optional(),
        omitted: z
          .literal(true)
          .describe("Read responses omit the field.")
          .optional(),
        assigned: z
          .literal(true)
          .describe("Provider assigns a dynamic value.")
          .optional(),
        note: z.string().optional(),
        ...evidence,
      }),
      {
        description: "What reads return when the field was never set.",
      },
      [
        oneOfKeys(
          "`readWhenNeverSet` must set exactly one of `value`, `omitted`, and `assigned`.",
          ["value", "omitted", "assigned"],
        ),
      ],
    ).optional(),
    omittedFromResponseWhen: z
      .string()
      .describe(
        "When a read's answer leaves the field out although the field has a value, such as while the resource is being created. Note: the field keeps its `readWhenNeverSet`, which says what reads return when no caller has set it.",
      )
      .optional(),
    missingFromApiModel: z
      .literal(true)
      .describe(
        "Returned by a call, but missing from the provider's API model.",
      )
      .optional(),
    blocksCalls: z
      .strictObject({
        values: strings.describe("Values of this field that block the calls."),
        calls: strings.describe("Calls that fail."),
        ...evidence,
      })
      .describe(
        "Calls that fail while this output field has one of the listed values.",
      )
      .optional(),
    notes: z.array(note).describe("Other behaviours of the field."),
  }),
  {
    id: "field",
    description:
      "A property stored on the resource, set or read through the resource's API calls. When an enum selects an object variant, use `acceptedWhen` and `requiredWhen` on members whose acceptance or requirement depends on it.",
  },
  [
    {
      description: "`clearedBy` and `clearRequest` must be set together.",
      dependentRequired: {
        clearedBy: ["clearRequest"],
        clearRequest: ["clearedBy"],
      },
    },
    {
      description:
        "Only an `input` field can have `updatedBy` or `createOnly`. An `output` field that calls change as a side effect has `changedBy`, and one that can't change has `immutable`.",
      if: {
        anyOf: [{ required: ["updatedBy"] }, { required: ["createOnly"] }],
      },
      then: { properties: { role: { const: "input" } } },
    },
    {
      description:
        "Only an `output` field can have `changedBy` or `immutable`. An `input` field that calls can change has `updatedBy`, and one that can't be changed has `createOnly`.",
      if: {
        anyOf: [{ required: ["changedBy"] }, { required: ["immutable"] }],
      },
      then: { properties: { role: { const: "output" } } },
    },
    {
      description:
        "Only a `sensitive` `output` field can have `issuance` or `rotation`.",
      if: {
        anyOf: [{ required: ["issuance"] }, { required: ["rotation"] }],
      },
      then: {
        required: ["sensitive"],
        properties: {
          role: { const: "output" },
          sensitive: { const: true },
        },
      },
    },
    {
      description:
        "`createOnly` says that no call changes the field, so a field with it has no `updatedBy`.",
      not: { required: ["createOnly", "updatedBy"] },
    },
    {
      description:
        "`immutable` says that no call changes the field, so a field with it has no `changedBy`.",
      not: { required: ["immutable", "changedBy"] },
    },
    {
      description:
        "`neverReturned` says that no call returns the field, so a field with it has no `returnedBy`, `readWhenNeverSet` or `omittedFromResponseWhen`.",
      not: {
        required: ["neverReturned"],
        anyOf: [
          { required: ["returnedBy"] },
          { required: ["readWhenNeverSet"] },
          { required: ["omittedFromResponseWhen"] },
        ],
      },
    },
    {
      description:
        "`cannotClear` says that no call removes the field's value, so a field with it has no `clearedBy`.",
      not: { required: ["cannotClear", "clearedBy"] },
    },
    {
      description:
        "`fields` is required when `type` is `object`, `list<object>`, `map<string, object>`, or `map<string, map<string, object>>`, and disallowed otherwise.",
      if: {
        required: ["type"],
        properties: {
          type: {
            pattern:
              "^(object|list<object>|map<string, object>|map<string, map<string, object>>)$",
          },
        },
      },
      then: { required: ["fields"] },
      else: { not: { required: ["fields"] } },
    },
    {
      description: "`uniqueBy` is only allowed on `list<object>` fields.",
      if: { required: ["uniqueBy"] },
      then: { properties: { type: { const: "list<object>" } } },
    },
    {
      description: "A `string` field with fixed `values` must use type `enum`.",
      if: { required: ["type"], properties: { type: { const: "string" } } },
      then: { not: { required: ["values"] } },
    },
  ],
);

const step = z
  .strictObject({
    ...evidence,
    oneOfCalls: calls.describe(
      "Calls that can perform this step. The caller makes one of them.",
    ),
    when: z
      .string()
      .describe(
        "Condition under which this step runs, such as `tags are removed`. Omit when no condition is recorded. The caller then runs the step.",
      )
      .optional(),
    dependsOn: z
      .strictObject({
        calls: withRules(
          someStrings,
          { description: "Names of the prerequisite calls." },
          [
            {
              description: "Prerequisite calls must be unique.",
              uniqueItems: true,
            },
          ],
        ),
        ...supportedEvidence,
      })
      .describe(
        "Calls in the same operation that must complete before this step. Cite a test or source showing that this step fails or behaves differently when run first. Skipped conditional steps don't block this step. Omit when no required ordering is recorded.",
      )
      .optional(),
    poll: z
      .strictObject({
        call: z.string().describe("Read call to poll."),
        field: fieldPath.describe("Field checked in each poll response."),
        succeedsWhen: z
          .union([
            strings,
            z.strictObject({
              absent: z
                .literal(true)
                .describe("The poll response leaves the field out."),
            }),
          ])
          .describe(
            "Field values that indicate the step succeeded, or `{ absent: true }` when the step succeeded once the poll response leaves the field out.",
          ),
        failsWhen: strings
          .describe("Field values that indicate the operation failed.")
          .optional(),
        ...evidence,
      })
      .describe(
        "Read call to poll after this step until a field reaches a target value or is absent. Record measured delays in a note. The caller chooses the timeout.",
      )
      .optional(),
  })
  .meta({ id: "step", description: "A step in an operation." });

const createResult = choice({
  refused: "The call fails.",
  duplicate:
    "The call succeeds with a distinct resource under the same lookup fields.",
  kept: "The call succeeds without changing the resource.",
  changed: "The call succeeds and modifies the resource.",
}).meta({ id: "createResult" });

const operation = z
  .strictObject({
    ...evidence,
    name: choice({
      create: "Creates the resource.",
      read: "Reads one resource.",
      update: "Updates the resource.",
      delete: "Deletes the resource.",
      list: "Lists resources.",
    }),
    steps: nonEmpty(step).describe(
      "Steps of the operation. Array order has no meaning. Use `dependsOn` to express required ordering.",
    ),
    onCreateIfExists: withRules(
      z.strictObject({
        sameInput: createResult
          .describe("Outcome when the request matches the existing resource.")
          .optional(),
        differentInput: createResult
          .describe(
            "Outcome when the request differs from the existing resource.",
          )
          .optional(),
        error: errorRef
          .describe("Error returned when the request is refused.")
          .optional(),
        ...evidence,
      }),
      {
        description:
          "Provider behaviour when a create request matches an existing identifier or lookup.",
      },
      [
        {
          description: "`onCreateIfExists` cannot be empty.",
          minProperties: 1,
        },
      ],
    ).optional(),
    readLag: z
      .strictObject({
        seconds: z
          .number()
          .min(0)
          .describe(
            "Reported delay in seconds. Zero can mean no lag was observed; a test is not a guaranteed upper bound.",
          ),
        ...evidence,
      })
      .describe(
        "How long after the operation a read can still return stale state.",
      )
      .optional(),
    notes: z.array(note).describe("Other behaviours of the operation."),
  })
  .meta({ id: "operation" });

const limit = z
  .strictObject({
    scope: choice({
      resource: "Applies to the resource as a whole.",
      call: "Applies to an API call.",
    }).describe("What the limit applies to."),
    measure: z.string().describe("What is counted or measured."),
    max: z.string().describe("Maximum allowed amount, including units."),
    error: errorRef
      .describe("Error returned when the limit is exceeded.")
      .optional(),
    adjustable: z
      .boolean()
      .describe("Whether the provider can raise the limit on request.")
      .optional(),
    ...evidence,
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
  part: "A part of a multipart body.",
}).meta({ id: "requestPart" });

const inRequest = requestPart.describe(
  "Part of the HTTP request containing this property. Omit when the property is in the body.",
);
const inAnswer = z
  .literal("header")
  .describe(
    "Part of the HTTP response containing this property. Omit when the property is in the body.",
  );
const pathText = z
  .string()
  .describe("Description of what is sent or returned at this path.");
const commaSeparated = z
  .literal(true)
  .describe(
    "The query parameter is sent as a comma-separated list, such as `scopes=a,b`, rather than repeated for each entry. Test with multiple entries and check that the provider used entries beyond the first. Only used in `sends`.",
  );

const template = z
  .strictObject({
    value: z
      .string()
      .describe(
        "The value, with a placeholder in braces for each part that varies, such as `arn:aws:apigateway:{region}::/apis/{ApiId}`. A placeholder names a top-level field of the resource, of type `string`, `enum`, `integer`, `long` or `number`, or `region` or `account`, the client's region and account.",
      ),
    blueprintId: resourceId
      .describe(
        "The `id` of the blueprint of the service whose fields the placeholders name. Omit for the blueprint that lists the call.",
      )
      .optional(),
    builderFunction: builderName.describe(
      "Name of the function that the generated client exports to build the value, such as `apiArn`. Must name one form within the service.",
    ),
  })
  .meta({
    id: "template",
    description: "A form of a value that a call is sent, built from fields.",
  });

const requestTemplates = nonEmpty(template)
  .describe(
    "How the value is built from fields, one form for each resource that the call takes, such as the ARN of an API and of its stage. Note: the generated client exports a function for each that builds the value. Only used in `sends`, on a `string`.",
  )
  .optional();

const mapping = z
  .strictObject({
    ...evidence,
    path: z
      .string()
      .describe(
        "Path to the property in the request or response, such as `result.id` or `logGroups[].arn`. Use `$` for the whole body, `[]` for list items, `[n]` for a list index, and `{field}` for a response map keyed by a sent field. Note: a call that carries many resources, such as a call that deletes many at once, maps the identity fields inside the list, such as `ids[]` or `$[]`.",
      ),
    field: fieldPath.describe("The field that this path maps to."),
    template: requestTemplates,
    text: pathText.optional(),
    in: inRequest.optional(),
    commaSeparated: commaSeparated.optional(),
  })
  .meta({
    id: "mapping",
    description: "A mapping between a call's request or response and a field.",
  });

const nullWhen = z
  .string()
  .describe(
    "When the response has this property with the value `null`, such as a category that some entries don't have, or a token's name when the name sent was only whitespace. Record this only on calls proved to return null. Note: the client's type of the property allows `null`.",
  )
  .optional();

const answerMapping = mapping
  .omit({ template: true })
  .extend({ in: inAnswer.optional(), nullWhen })
  .meta({
    id: "answerMapping",
    description: "A mapping between a call's response and a field.",
  });

const unmapped = z
  .strictObject({
    ...evidence,
    path: z
      .string()
      .describe(
        "Path to the property in the request or response, using the same syntax as a mapping path. Use the API model or provider reference to identify the members. Extend an unmapped object or list path to describe its members, such as `dataSources[].name` or `QueueUrls[]`.",
      ),
    type: z.string().describe("The type of the value."),
    text: pathText.optional(),
    values: someStrings
      .describe("Allowed values when `type` is `enum`.")
      .optional(),
    omittedFromResponseWhen: z
      .string()
      .describe(
        "When the response omits this property, such as a pagination cursor on the last page. Only used in `returns`. An unmapped `object` with `omittedFromResponseWhen` or `nullWhen` can contain names that map fields. For example, Lambda's reads leave out `Configuration.ImageConfigResponse` for a Zip function, and it contains `ImageConfig`, which maps a field.",
      )
      .optional(),
    required: z
      .literal(true)
      .describe(
        "The call rejects requests that omit this property. On a nested member, the parent object or list must include the member. Only used in `sends`.",
      )
      .optional(),
    const: z
      .union([z.string(), z.number(), z.boolean()])
      .describe(
        "Fixed value sent in every request without caller input. Only used in `sends`.",
      )
      .optional(),
    in: inRequest.optional(),
    commaSeparated: commaSeparated.optional(),
    template: requestTemplates,
  })
  .meta({
    id: "unmapped",
    description:
      "A property in a call's request or response that doesn't map to a field.",
  });

const answerUnmapped = unmapped
  .extend({
    in: inAnswer.optional(),
    sensitive: z
      .literal(true)
      .describe(
        "The value is a secret that the call returns without storing it, such as short-lived credentials. Only used on calls in `nonLifecycleCalls`. Note: a secret that the provider stores on the resource is a field with `sensitive`.",
      )
      .optional(),
    nullWhen,
  })
  .meta({
    id: "answerUnmapped",
    description:
      "A property in a call's response that doesn't map to a field. For a Cloudflare endpoint that returns either an octet stream or a JSON envelope, describe the stream as a binary `$` with `omittedFromResponseWhen` and the JSON response under `result`.",
  });

const call = withRules(
  z.strictObject({
    name: z
      .string()
      .describe(
        "The call's name in the provider's API model, such as `CreateQueue`. For REST APIs, use the HTTP method and path, such as `GET /accounts/{account_id}/workers/scripts`.",
      ),
    clientFunction: z
      .string()
      .regex(/^[a-z][A-Za-z0-9]*$/)
      .describe(
        "Name of the generated client's function for a REST call, such as `getCustomDomain`. Must be unique within the service.",
      )
      .optional(),
    missingFromApiModel: z
      .literal(true)
      .describe("The provider's API model doesn't list the call.")
      .optional(),
    sends: z
      .array(z.union([mapping, unmapped]))
      .describe("Properties sent in the call's request."),
    requiresAtLeastOneOf: strings
      .min(2)
      .describe(
        "Top-level request properties that are individually optional but cannot all be omitted. Show the refusal when all are absent and a successful request with each alternative on its own.",
      )
      .optional(),
    inputChoices: nonEmpty(
      z.strictObject({
        oneOf: z
          .array(someStrings)
          .min(2)
          .describe(
            "Mutually exclusive sets of top-level request properties. Supply every property in exactly one set, such as an index ARN or both the bucket and index names.",
          ),
      }),
    )
      .describe(
        "Choices the request must make independently. Each property belongs to at most one set across all choices and requiresAtLeastOneOf. Show that each complete alternative succeeds and that missing, partial and combined alternatives fail.",
      )
      .optional(),
    returns: z
      .array(z.union([answerMapping, answerUnmapped]))
      .describe("Properties returned in the call's response."),
    pageParameter: z
      .string()
      .describe(
        "Request property that accepts the pagination token for the next page.",
      )
      .optional(),
    onOmittedFields: choice({
      kept: "Omitted fields keep their current value.",
      removed: "Omitted fields are cleared.",
    })
      .describe(
        "What the provider does to fields omitted from the request. Note: fields with this call in `ignoredOnUpdateBy.calls` stay unchanged when omitted.",
      )
      .optional(),
    notFound: withRules(
      z.strictObject({
        error: errorRef
          .describe("Error returned when the resource doesn't exist.")
          .optional(),
        emptyListAt: z
          .string()
          .describe("Response property that returns an empty list.")
          .optional(),
        succeeds: z.literal(true).describe("The call succeeds.").optional(),
        ...evidence,
      }),
      {
        description: "What the call returns when the resource doesn't exist.",
      },
      [
        oneOfKeys(
          "`notFound` must set exactly one of `error`, `emptyListAt`, and `succeeds`.",
          ["error", "emptyListAt", "succeeds"],
        ),
      ],
    ).optional(),
    permission: z
      .string()
      .describe(
        "Permissions required to make the call, such as `events:PutRule; iam:PassRole with RoleArn`.",
      )
      .optional(),
    ...evidence,
    notes: z.array(note).describe("Other behaviours of the call.").optional(),
  }),
  { id: "call", description: "A call to the provider's API." },
  [
    {
      description:
        "REST calls (method and path) must set `clientFunction`, and non-REST calls cannot.",
      if: { properties: { name: { pattern: "^[A-Z]+ /" } } },
      then: { required: ["clientFunction"] },
      else: { not: { required: ["clientFunction"] } },
    },
  ],
);

/** How a resource is managed through its provider's API. */
export const blueprint = z
  .strictObject({
    ...evidence,
    $schema: z.string().optional(),
    sources: nonEmpty(source)
      .describe(
        "Group source locations by URL and basis. Cite locations by ID on each claim.",
      )
      .optional(),
    tests: withRules(
      dictionary(testId, test),
      {
        description:
          "Tests cited by ID in this blueprint. Reuse the ID wherever the same test supports another claim.",
      },
      [{ minProperties: 1, description: "Include at least one test." }],
    ).optional(),
    id: resourceId.describe("The resource's identifier in this repository."),
    version: z
      .string()
      .regex(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/)
      .describe(
        "Semantic version of the blueprint. Bumped whenever a recorded fact changes.",
      ),
    provider: z
      .string()
      .describe("Provider name, such as `Cloudflare` or `AWS`."),
    service: z.string().describe("Service name, such as `R2` or `Lambda`."),
    name: z
      .string()
      .describe("The resource's name in the provider's API model."),
    title: z.string().describe("Human-readable name of the resource."),
    summary: z
      .string()
      .describe("Short description of what the resource does."),
    identity: z.strictObject({
      ...evidence,
      fields: nonEmpty(fieldPath).describe(
        "Fields whose combined values uniquely identify a resource.",
      ),
      lookups: nonEmpty(
        z.strictObject({
          fields: nonEmpty(fieldPath).describe(
            "Match all fields, including the account or parent scope.",
          ),
          via: choice({
            read: "Read by the alternative key.",
            list: "Match candidates in the list.",
          }),
          unique: z
            .boolean()
            .describe(
              "At most one match in this scope according to the cited evidence. This does not establish ownership or stability.",
            ),
          mutable: z
            .boolean()
            .describe("A lookup field can change without changing identity.")
            .optional(),
          normalization: choice({
            "preserve-whitespace": "Surrounding whitespace is kept.",
            "trim-or-null":
              "On create, surrounding whitespace is removed and a blank name becomes null.",
            "reject-uppercase": "Upper-case names are rejected, not folded.",
          })
            .describe(
              "Observed behaviour of the lookup name or title on create, not an exhaustive equivalence rule.",
            )
            .optional(),
          ...supportedEvidence,
        }),
      )
        .describe(
          "Alternative ways to locate candidates without the canonical ID.",
        )
        .optional(),
      reuseDelay: z
        .strictObject({
          seconds: z
            .number()
            .min(0)
            .describe(
              "Delay in seconds, or `0` if the identifier can be reused immediately.",
            ),
          error: errorRef
            .describe(
              "Error returned when creating a resource during the reuse delay.",
            )
            .optional(),
          ...evidence,
        })
        .describe(
          "How long after deletion before the same identifier can be reused.",
        )
        .optional(),
      notes: z
        .array(note)
        .describe("Other behaviours of the resource's identity."),
    }),
    referencedResources: z
      .array(
        z.strictObject({
          id: resourceId.describe(
            "The `id` of the referenced resource, which may not have a blueprint yet.",
          ),
          name: z
            .string()
            .describe("The provider's name for the referenced resource."),
        }),
      )
      .describe("Other resources referenced by fields of this resource."),
    fields: z
      .array(field)
      .describe("Properties stored on the resource by the provider."),
    calls: z
      .array(call)
      .describe("API calls used to manage or interact with the resource."),
    operations: z
      .array(operation)
      .describe("Lifecycle operations for the resource."),
    nonLifecycleCalls: z
      .array(
        z.strictObject({
          call: z.string().describe("Name of a call in `calls`."),
          description: z.string().describe("What the call is for."),
        }),
      )
      .describe(
        "Calls in `calls` outside `operations`, such as generating short-lived credentials.",
      )
      .optional(),
    errors: z
      .array(error)
      .describe("Errors the provider can return for this resource's calls."),
    limits: z
      .array(limit)
      .describe("Provider limits that apply to the resource or its calls."),
  })
  .superRefine((bp, ctx) => {
    const locations = new Set<string>();
    for (const [index, source] of (bp.sources ?? []).entries()) {
      for (const id of Object.keys(source.locations)) {
        if (locations.has(id))
          ctx.addIssue({
            code: "custom",
            path: ["sources", index, "locations", id],
            message: "Duplicate source ID: " + id,
          });
        locations.add(id);
      }
    }

    function visit(value: unknown, path: (string | number)[]) {
      if (!value || typeof value !== "object") return;
      if (Array.isArray(value)) {
        value.forEach((item, i) => visit(item, [...path, i]));
        return;
      }
      const { claims, conflicts, ...children } = value as {
        claims?: Record<string, z.infer<typeof claim>>;
        conflicts?: z.infer<typeof conflict>[];
      };
      for (const [name, c] of Object.entries(claims ?? {})) {
        for (const category of ["provider", "thirdParty", "tests"] as const) {
          c[category]?.forEach((id, index) => {
            const found =
              category === "tests"
                ? Object.hasOwn(bp.tests ?? {}, id)
                : locations.has(id);
            if (!found)
              ctx.addIssue({
                code: "custom",
                path: [...path, "claims", name, category, index],
                message: "Unknown citation ID: " + id,
              });
          });
        }
      }
      const seen = new Set<string>();
      conflicts?.forEach(({ between }, index) => {
        const at = [...path, "conflicts", index, "between"];
        between.forEach((key, i) => {
          if (!Object.hasOwn(claims ?? {}, key))
            ctx.addIssue({
              code: "custom",
              path: [...at, i],
              message: "Unknown claim: " + key,
            });
        });
        if (between[0] === between[1])
          ctx.addIssue({
            code: "custom",
            path: at,
            message: "A claim cannot conflict with itself.",
          });
        const pair = JSON.stringify([...between].sort());
        if (seen.has(pair))
          ctx.addIssue({
            code: "custom",
            path: at,
            message: "This pair of claims already has a conflict.",
          });
        seen.add(pair);
      });
      for (const [key, child] of Object.entries(children))
        visit(child, [...path, key]);
    }
    visit(bp, []);
  })
  .meta({
    title: "Blueprint",
    description:
      "How a resource is managed through its provider's API. When a property that records a behaviour is missing, the behaviour isn't recorded. It may not have been tested. A behaviour that is known not to occur has a property that says so, such as `neverReturned`, `createOnly`, `immutable` or `cannotClear`.",
  });
