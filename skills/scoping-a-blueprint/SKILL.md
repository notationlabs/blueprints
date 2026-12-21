---
name: scoping-a-blueprint
description: Decide which resources need blueprints and which questions about their behaviour need live tests.
---

# Scoping a blueprint

Complete the following documents in `<provider>/<service>/scope/`.

1. `inventory.md` — a [blueprint inventory](#blueprint-inventory) for the service or resource you were asked to cover.
2. `oracles.md` — a [behavioural oracle](#behavioural-oracle) for each blueprint in the inventory.

## Read the evidence

If the service has prepared evidence, start with `<provider>/<service>/evidence/README.md`. The source documents are in the adjacent `sources/` directory.

Read all sources to form the full picture of the resource. Fields of a resource may be exposed by more than one API call.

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

Use the [blueprint schema](../../schema/index.d.ts) to find gaps in the evidence. For each property, ask whether the sources agree on a value, disagree or leave the question open.

A provider may document individual calls without explaining how they interact. For example, does the order of the calls matter? What happens to the resource if a caller deletes a resource it references?

Include an unresolved question in the oracle if the answer would change how a developer or tool manages the resource.

### Recording an investigation

Group the questions by blueprint ID and behaviour. For each case, give the starting conditions, the calls to make, what to observe and any predicted outcomes. Use `—` if you have no prediction.

### Example — `aws/sfn/state-machine-alias`

#### Omitting fields from an update

The `onOmittedFields` property describes what happens to values omitted from an update. For a Step Functions alias, can a caller change the routes without losing the description, and vice versa?

| Condition | Action | Observations | Predictions |
|---|---|---|---|
| An alias routes to version A and has the description `"prod"`. | Call `UpdateStateMachineAlias` to route to version B only. Omit `description`. | Once `DescribeStateMachineAlias` shows B only, is `description` still `"prod"`, absent or a different value? | — |
| The same alias routes to version B. | Change only the description. | Once the new description is visible, does the alias still route to B only? | — |

### Verification prerequisites

Under each blueprint, list any access or resources needed to run its tests. Request missing access as soon as you identify it.
