---
name: scoping-a-blueprint
description: Decide which resources need blueprints and which questions about their behaviour need live tests.
---

# Scoping a blueprint

Complete the following documents in `<provider>/<service>/scope/`.

1. `inventory.md` — a [blueprint inventory](#blueprint-inventory) for the service or resource you were asked to cover.
2. `oracles.md` — a [behavioural oracle](#behavioural-oracle) for each blueprint in the inventory.

## Read the extracts

Your task gives the path to the service's extracts, relative to the repository root. For example, `../blueprints-extractor/services/key-value-store`. Extracts are cleaned copies of the provider's API model and documentation, pinned to a version.

| Path | Contents |
|---|---|
| `sources/models/` | The operations in the API model, with their inputs, outputs and errors. |
| `sources/docs/<provider>.md` | An index of the documentation pages in `sources/docs/<provider>/`. |

1. List the operations in the API model and [identify the resources](#identify-the-resources) you were asked to cover.
2. Read the extracts for the operations that manage those resources. Fields of a resource may be exposed by more than one API call.
3. Read the pages that apply to the whole service, such as limits, permissions and errors.
4. Compare the extracts with the [blueprint schema](../../schema/index.d.ts) to find properties the sources omit or disagree about.

Skip pages about other resources, unless a behaviour you are investigating depends on them.

If you weren't given a path, read the provider's API model and documentation directly.

Verify first-party claims, because they are sometimes wrong. Only trust a third-party claim once you have verified it.

## Blueprint inventory

The inventory lists the blueprint ID for each resource and the API calls it defines.

### Identify the resources

Give an entity its own blueprint if the provider exposes API calls specifically for managing it.

### Sub-resources

A resource may also appear as a field on a parent resource. In this case, link the parent's field to the sub-resource blueprint.

### Shared sub-resources

If the sub-resource is a child of many resources, and, in each case, it is managed by the same set of API calls, link each parent's field to the sub-resource blueprint.

### Assign the API calls

Use `pok discover <service-id>` to list the calls in the provider's API model. Append an action name or a quoted HTTP method and path to inspect a call.

```sh
pok discover aws/sfn
pok discover aws/sfn CreateStateMachine
pok discover cloudflare/r2 'GET /accounts/{account_id}/r2/buckets'
```

Compare the list with the documented [AWS actions](../writing-a-blueprint/aws.md#check-the-actions) or [Cloudflare routes](../writing-a-blueprint/cloudflare.md#check-the-routes).

| Scope | Calls to include |
|---|---|
| Service | Every call in the model or the source documents. |
| Resource | Every call that reads or changes the resource, including calls on related resources. |

Assign each call to a single blueprint or list it under `Exclusions` with the reason for excluding it. Other blueprints can [refer to a shared call](../writing-a-blueprint/SKILL.md#shared-calls).

## Behavioural oracle

A behavioural oracle describes what to test against the live API and how to tell the possible outcomes apart.

### Choosing what to investigate

For each assumption that a caller needs to make – whether implicit or explicit – design a test that could falsify it. Only include tests that could change how the caller manages the resource.

| Question | Example |
|---|---|
| What must be true for a call to succeed? | A caller can create an SQS queue but lacks permission to tag it. What happens if the caller supplies tags during creation? If the request fails, does the queue exist? |
| How does the provider interpret an input? | Vectorize accepts indexes with 32 and 36 dimensions. Does it accept 33, 34 and 35? |
| Where and for how long is an identifier valid? | Two Step Functions state machines each have an alias named `live`. If the caller deletes one alias, can it still use the other? |
| What can a caller learn from a read? | If a caller loses the response that created a Cloudflare account token, can it recover the token value by reading the token or listing tokens? |
| What happens when changes interact? | If the second of two Cloudflare DNS changes in a batch is invalid, does the first take effect? |
| When does a change take effect? | Can a caller update a Lambda event source mapping as soon as Lambda accepts the creation request, or must it wait until the mapping is enabled? |
| What else changes? | When a caller deletes a Cloudflare workflow, do the Worker and its deployed version still exist? |
| What changes when a request fails? | A request to rename a Cloudflare account token also supplies an invalid policy. Does the name change despite the error? |
| Is it safe to retry? | SQS creates a queue but the caller loses the response. If the caller repeats the request, does it get the original queue URL? Do any attributes change? |

### Recording an investigation

Group the test cases by blueprint ID and behaviour.

| Column | What to record |
|---|---|
| Condition | How to establish and confirm the starting state. |
| Action | Which calls to make, with which inputs and in what order. |
| Observations | What to check to distinguish the possible outcomes. For a write, include what changed and what stayed the same, even if the request failed. |
| Predictions | The outcome the provider documents. If sources disagree, include each prediction. Use `—` if there is no prediction. |

### Example — `aws/sfn/state-machine-alias`

#### Omitting fields from an update

The `onOmittedFields` property describes what happens to values omitted from an update. For a Step Functions alias, can a caller change the routes without losing the description, and vice versa?

| Condition | Action | Observations | Predictions |
|---|---|---|---|
| An alias routes to version A and has the description `"prod"`. | Call `UpdateStateMachineAlias` to route to version B only. Omit `description`. | Once `DescribeStateMachineAlias` shows B only, is `description` still `"prod"`, absent or a different value? | — |
| The same alias routes to version B. | Change only the description. | Once the new description is visible, does the alias still route to B only? | — |

### Verification prerequisites

Under each blueprint, list any access or resources needed to run its tests. Request missing access as soon as you identify it.
