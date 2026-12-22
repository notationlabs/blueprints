---
name: writing-a-blueprint
description: Write or update resource blueprints and verify their claims against the provider's API.
---

# Writing a blueprint

## Set up the service

Each blueprint describes a resource within a service. For example, the R2 service ID is `cloudflare/r2` and the bucket blueprint ID is `cloudflare/r2/bucket`.

### Existing blueprints

Use `pok show <blueprint-id>` to inspect the current claims and citations.

```sh
pok show cloudflare/r2/bucket calls         ## narrow output to just calls
pok show cloudflare/r2/bucket --field name  ## narrow output to just the `name` field
pok show aws/cloudfront/key-value-store @1
pok show aws/cloudfront/key-value-store @1 --details
```

For named claims, read disputed statements and statements without a provider
specification or test inline. For other claims, look for the name under its
evidence type, such as `tested(caseSensitive)`. Tests describe observations
under the conditions tested.

Use the group's `@ID` to read all its statements and citation IDs. The IDs
stay the same across sections and fields but can change after edits. Add
`--details` to see all statements and citations for a group, field, section
or the whole blueprint.

### New blueprints

If a service is already registered in `services/<provider>/<service>.json`, you can skip to [define the scope](#define-the-scope).

For a new service, run `pok scaffold` using the [AWS](./aws.md) or [Cloudflare](./cloudflare.md) instructions. This creates the service file and a test helper at `tests/<provider>/<service>/helpers.ts`. When you subsequently run `pok discover`, the CLI reads the service file to locate the provider's API model.

## Define the scope

Start tracking elapsed time and model usage for each [phase of the work](costs.md#phase-results).

Run `pok discover <service-id>` to list the operations in the API model.

Compare the list with the documented [AWS actions](./aws.md#check-the-actions) or [Cloudflare routes](./cloudflare.md#check-the-routes). Use the prepared copy of the documentation if available.

Follow [Scoping a blueprint](../scoping-a-blueprint/SKILL.md) to draft the inventory of blueprints and a behavioural oracle for each. Get the [scope reviews](reviews.md#scope-review) before implementation.

## Write the blueprint

Save each blueprint as `blueprints/<blueprint-id>.json`.

Progressively add information to the blueprint, complying with the blueprint [schema](../../schema/index.d.ts).

### Fields and behaviour

Record each fact only once.

You may omit schema-defined properties from the blueprint where the behaviour is unknown. For example, omitting `cannotClear` leaves open whether a caller can clear the field.

Use notes to document behaviours that are not covered by the schema. For each note, determine its status.

| Status | Contents of note |
|---|---|
| `verified` | Cites the test or source that directly establishes the behaviour. |
| `assumed` | Cites the partial evidence and explains what you inferred. |
| `unverified` | Explains what prevented verification in `testBlockedBy` and `testBlockReason`. Omits `evidence` and `appliesTo`. |

#### Evidence for individual claims

Record each claim on the object it describes. Separate claims when a source or test could support one and contradict another.

For example, a provider may correctly document that a call requires an input but name the wrong error for omitting it. Cite the requirement on the `requiredBy` entry. Record the conflicting claims about the error on that entry's `error` object.

Give each claim a key in `evidence.claims`. In `statement`, say what happens and under which conditions. Include all the evidence for that claim in its `proof`. Omit `proof` if you have no evidence.

| Evidence | Where to record it |
|---|---|
| Provider documentation or API model | `proof.provider` |
| Third-party material | `proof.thirdParty` |
| Observed behaviour | `proof.tests` |

For each source, give the `url` and the `location` of the claim within it. Use `basis` to distinguish a specification, an example and an implementation.

If claims disagree, put them in the same `claims` object. In `evidence.conflicts`, list the pair of keys once in `between` and explain the disagreement in `reason`.

If the provider doesn't mention the behaviour, there is no provider claim to contradict.

#### Links between resources

| What the field contains | How to link it |
|---|---|
| An identifier for another resource | Set `references` on the identifier. |
| A sub-resource | Set `subResource` on the field. |
| A collection of sub-resources | Set `subResource` on the list or map whose entries are the sub-resources. |

If a collection can contain both sub-resources and references, use `when` on each link to specify which entries it applies to.

Use `subResource.mappings` to show where each part of the sub-resource's identity comes from. Include every other property the parent's calls accept or return for that sub-resource.

### API calls

Use the inventory to determine which calls belong in each blueprint's `calls` array.

#### Shared calls

Define each call once, in the blueprint for the resource it manages. If several parents share the same calls for managing a sub-resource, define those calls in a single sub-resource blueprint.

Use a `CallRef` to record the effect of a call defined in another blueprint of the same service.

| Effect on a parent field | Where to put the `CallRef` |
|---|---|
| The call returns the field | `returnedBy` |
| The call lets the caller change an input after creation | `updatedBy` |
| The call changes an output as a side effect | `changedBy` |

#### Excluded calls

List each permanent exclusion and its reason in `services/<provider>/<service>.json` under `excluded`.

Leave unfinished calls out of `excluded` so they remain visible in `pok coverage`.

### Version

| Change | Blueprint version |
|---|---|
| New blueprint | `1.0.0` |
| Breaking change to identity, fields or behaviour | Increment major |
| New facts | Increment minor |
| Clarification | Increment patch |
| Formatting only | No change |

## Test the claims

Use `--scope <service-id>` to limit generation and validation to the service you're working on.

```sh
pok generate --scope cloudflare/r2  # Generate the service client and resource modules
pok check --scope cloudflare/r2     # Validate the blueprints for this service
```

You can also use a blueprint ID. For example, `pok generate --scope cloudflare/r2/bucket` updates only the bucket module. Use the service ID when you need to regenerate the service client.

Follow [Proving a behaviour](../proving-a-behaviour/SKILL.md) to write and run the tests and cite the results.

Update the inventory and oracles as you discover new calls, resources or behaviours.

## Verify the finished work

Compare each blueprint and its tests with the final scope.

| Check | Expected result |
|---|---|
| Inventory | Each API call is defined once or has a documented reason for exclusion. |
| Behavioural oracle | Each investigation has a result supported by test assertions or an explanation of what prevented verification. |
| Claims based on documentation or assumptions | Each claim has been tested against the live API where possible. Any gaps are documented. |

### Repository checks

```sh
pok generate
pok format
pok check
```

### Service coverage

Run `pok coverage` for each affected service. Use the same run name you gave `pok test`.

```sh
pok coverage aws/sfn --evidence --run sfn-tests
pok coverage cloudflare/r2 --evidence --run r2-tests --openapi  # Also check OpenAPI references and token permissions
```

Check [the coverage report](../proving-a-behaviour/runs.md#check-service-coverage) for missing calls and discrepancies between citations and test results. Coverage applies to the whole service, even if you changed a single blueprint.

## Review and record the results

Complete the [implementation review](reviews.md#implementation-review) and verify any fixes.

Append the [cost, duration and service size](costs.md) to `COST_CONTROL.md`.
