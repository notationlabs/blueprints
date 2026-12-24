---
name: writing-a-blueprint
description: Write or update resource blueprints and verify their claims against the provider's API.
---

# Writing a blueprint

Each blueprint describes a resource within a service. For example, the R2 service ID is `cloudflare/r2` and the bucket blueprint ID is `cloudflare/r2/bucket`.

## Output

| File | Contents |
| --- | --- |
| `blueprints/<blueprint-id>.json` | A blueprint for each resource in the inventory, complying with the blueprint [schema](../../schema/index.d.ts). |
| `tests/<blueprint-id>/<behaviour>.test.ts` | The live tests that the blueprints cite. |
| `services/<provider>/<service>.json` | The location of the API model and the excluded calls. |
| `<provider>/<service>/scope/` | The final [inventory and oracles](../scoping-a-blueprint/SKILL.md#output). |
| `COST_CONTROL.md` | The [cost, duration and service size](costs.md) of the run. |

### Facts and notes

Each fact is recorded only once.

You may omit schema-defined properties from the blueprint where the behaviour is unknown. For example, omitting `cannotClear` leaves open whether a caller can clear the field.

A note records behaviour that could change how a consumer manages the resource and that the structured data does not already explain. Each note has a status.

| Status       | Contents of note                                                                                               |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| `verified`   | Cites the test or source that directly establishes the behaviour.                                              |
| `assumed`    | Cites the partial evidence and explains what you inferred.                                                     |
| `unverified` | Explains what prevented verification in `testBlockedBy` and `testBlockReason`. Omits `claims` and `appliesTo`. |

### Evidence for individual claims

Record each claim on the object it describes. Separate claims when a source or test could support one and contradict another.

Keep the conditions and exceptions of the passage in the statement. If the source limits a rule to certain resources, inputs or plans, say so.

For example, a provider may correctly document that a call requires an input but name the wrong error for omitting it. Cite the requirement on the `requiredBy` entry. Record the conflicting claims about the error on that entry's `error` object.

Give each claim a key in `claims`. In `statement`, say what happens and under which conditions.

At the root of the blueprint, group `sources` by URL and basis. Give each location a unique ID such as `S1`. Give each test in `tests` an ID such as `T1`. Reuse these IDs wherever the same evidence supports another claim.

| Evidence                            | IDs to include on the claim |
| ----------------------------------- | --------------------------- |
| Provider documentation or API model | `provider: ["S1"]`          |
| Third-party material                | `thirdParty: ["S2"]`        |
| Observed behaviour                  | `tests: ["T1"]`             |

Omit all three lists if the claim has no supporting evidence.

Before recording a disagreement, compare the conditions of both claims. A rule and an exception with different conditions can both be true. If claims disagree under the same conditions, put them in the same `claims` object. In the adjacent `conflicts` array, list the pair of keys once in `between` and explain the disagreement in `reason`.

If the provider doesn't mention the behaviour, there is no provider claim to contradict.

### Links between resources

| What the field contains            | How to link it                                                            |
| ---------------------------------- | ------------------------------------------------------------------------- |
| An identifier for another resource | Set `references` on the identifier.                                       |
| A sub-resource                     | Set `subResource` on the field.                                           |
| A collection of sub-resources      | Set `subResource` on the list or map whose entries are the sub-resources. |

If a collection can contain both sub-resources and references, use `when` on each link to specify which entries it applies to.

Use `subResource.mappings` to show where each part of the sub-resource's identity comes from. Include every other property the parent's calls accept or return for that sub-resource.

### Shared calls

Define each call once, in the blueprint for the resource it manages. If several parents share the same calls for managing a sub-resource, define those calls in a single sub-resource blueprint.

Use a `CallRef` to record the effect of a call defined in another blueprint of the same service.

| Effect on a parent field                                | Where to put the `CallRef` |
| ------------------------------------------------------- | -------------------------- |
| The call returns the field                              | `returnedBy`               |
| The call lets the caller change an input after creation | `updatedBy`                |
| The call changes an output as a side effect             | `changedBy`                |

### Excluded calls

List each permanent exclusion and its reason in `services/<provider>/<service>.json` under `excluded`.

Leave unfinished calls out of `excluded` so they remain visible in `pok coverage`.

### Version

| Change                                           | Blueprint version |
| ------------------------------------------------ | ----------------- |
| New blueprint                                    | `1.0.0`           |
| Breaking change to identity, fields or behaviour | Increment major   |
| New facts                                        | Increment minor   |
| Clarification                                    | Increment patch   |
| Formatting only                                  | No change         |

## Workflow

### 1. Register the service

**Objective** — Let the CLI find the provider's API model.

1. Record the time and the model you are using in `<provider>/<service>/scope/phases.md`. Add a line at the start of each later [phase](costs.md#phase-results) and for each reviewer. You need these to record the cost in step 6.
2. If a service is already registered in `services/<provider>/<service>.json`, skip to [define the scope](#2-define-the-scope).
3. For a new service, run `pok scaffold` using the [AWS](./aws.md) or [Cloudflare](./cloudflare.md) instructions. This creates the service file and a test helper at `tests/<provider>/<service>/helpers.ts`. When you subsequently run `pok discover`, the CLI reads the service file to locate the provider's API model.

### 2. Define the scope

**Objective** — Agree which resources and behaviours to cover before you write tests.

1. Follow [Scoping a blueprint](../scoping-a-blueprint/SKILL.md) to draft the inventory of blueprints and a behavioural oracle for each. If your task gives a path to the service's [extracts](../scoping-a-blueprint/SKILL.md#1-read-the-extracts), use those copies of the documentation.
2. Get the [scope reviews](reviews.md#scope-review) before implementation.

### 3. Write the blueprints

**Objective** — Record what the provider documents, so that the tests can confirm or contradict it.

Repeat these steps for each resource in `inventory.md`.

1. Create `blueprints/<blueprint-id>.json`. If it already exists, [read its outline](#read-a-blueprint).
2. Add the calls that the inventory assigns to the blueprint to its `calls` array. Copy the request and response properties from the API model.
3. Add a field for each property that the provider stores on the resource, then the operations, errors and limits. On each one, add a claim that [cites its source](#evidence-for-individual-claims).
4. Reread each documentation page about the resource from start to finish. For each rule, warning, limit and required permission that the blueprint doesn't have, record it if it could change how a consumer manages the resource.
5. Compare each claim's `statement` with the passage it cites. Add any condition or exception that is missing.
6. Generate the client and validate the blueprint.

Use `--scope <service-id>` to limit generation and validation to the service you're working on.

```sh
pok generate --scope cloudflare/r2  # Generate the service client and resource modules
pok check --scope cloudflare/r2     # Validate the blueprints for this service
```

You can also use a blueprint ID. For example, `pok generate --scope cloudflare/r2/bucket` updates only the bucket module. Use the service ID when you need to regenerate the service client.

### 4. Test the claims

**Objective** — Find out where the live API differs from the documentation.

1. For each test case in `oracles.md`, follow [Proving a behaviour](../proving-a-behaviour/SKILL.md) to write and run the test and cite the result.
2. For each claim that cites only documentation, add a test if the live API can confirm it.
3. If you discover a new call, resource or behaviour, add it to `inventory.md` and `oracles.md`. Then repeat step 3 for the blueprint it affects.

### 5. Verify the finished work

**Objective** — Find gaps before you ask for a review.

1. Compare each blueprint and its tests with the final scope.

   | Check                                        | Expected result                                                                                                |
   | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
   | Inventory                                    | Each API call is defined once or has a documented reason for exclusion.                                        |
   | Behavioural oracle                           | Each investigation has a result supported by test assertions or an explanation of what prevented verification. |
   | Claims based on documentation or assumptions | Each claim has been tested against the live API where possible. Any gaps are documented.                       |

2. Run the repository checks.

   ```sh
   pok generate
   pok format
   pok check
   ```

3. Run `pok coverage` for each affected service. Use the same run name you gave `pok test`.

   ```sh
   pok coverage aws/sfn --evidence --run sfn-tests
   pok coverage cloudflare/r2 --evidence --run r2-tests --openapi  # Also check OpenAPI references and token permissions
   ```

4. Check [the coverage report](../proving-a-behaviour/runs.md#check-service-coverage) for missing calls and discrepancies between citations and test results. Coverage applies to the whole service, even if you changed a single blueprint.

### 6. Review and record the results

**Objective** — Get an independent check of the work and record what it cost.

1. Complete the [implementation review](reviews.md#implementation-review) and verify any fixes.
2. Append the [cost, duration and service size](costs.md) to `COST_CONTROL.md`.
3. Give the user the list of blueprints, the unfinished calls, any `unverified` notes and any review findings that are still open.

## Read a blueprint

Use `pok show <blueprint-id>` for an outline of a blueprint. The outline marks the items that have notes, disputed claims or rejected inputs. Open those items to read them.

```sh
pok show cloudflare/r2/bucket                      ## outline
pok show cloudflare/r2/bucket --field cors.rules   ## a field and the fields inside it
pok show cloudflare/r2/bucket --operation delete   ## an operation's steps, waits and notes
pok show aws/sqs/queue --call CreateQueue          ## a call
pok show aws/sqs/queue --error QueueNameExists     ## the errors with this code
pok show cloudflare/r2/bucket limits               ## a section
pok show cloudflare/r2/bucket --full               ## the whole blueprint
pok show aws/cloudfront/key-value-store @1            ## a claim group's statements and citation IDs
pok show aws/cloudfront/key-value-store @1 --details  ## include the cited sources and tests
```
