---
name: scoping-a-blueprint
description: Decide which resources need blueprints and which questions about their behaviour need live tests.
---

# Scoping a blueprint

Produce the following documents. If you received blank copies, fill them in.

1. A [blueprint inventory](#blueprint-inventory) for the service or resource you were asked to cover.
2. A [behavioural oracle](#behavioural-oracle) for each blueprint in the inventory.

## Read the evidence

Start with the prepared evidence if available.

Read all sources to form the full picture of the resource. Fields of a resource may be exposed by more than one API call.

Verify first-party claims, because they are often wrong. Only trust a third-party claim once you have verified it.

Use `pok discover <service-id> [operation]` to inspect the API model.

```sh
pok discover aws/sfn                                               # List operations
pok discover aws/sfn CreateStateMachine                            # Inspect an AWS action
pok discover cloudflare/r2 'GET /accounts/{account_id}/r2/buckets'  # Quote the HTTP method and path together
```

## Blueprint inventory

The inventory lists each proposed blueprint ID and the API calls it defines.

| Task | Calls to account for |
|---|---|
| Scope a service | Every operation in the API model and any additional calls you found in the sources. |
| Scope a resource | Every call that reads or changes the resource, including calls on related resources. |

Assign each call to a single blueprint, even if several resources use it. List excluded calls separately with a reason for each exclusion.

### Resource boundaries

Give each resource that a caller can create and delete independently its own blueprint. Identify the key a caller uses to distinguish it from other resources.

For example, a caller can create and delete an [S3 Vectors bucket policy](../../blueprints/aws/s3vectors/vector-bucket-policy.json) while keeping the bucket. The policy gets its own blueprint even though the caller can use the bucket's key for both resources.

## Behavioural oracle

A behavioural oracle lists testable predictions and open questions about how a resource behaves.

Include an investigation when both of the following apply.

- The outcome affects how a developer or tool manages the resource.
- The evidence is missing, ambiguous or contradictory.

Check the [blueprint schema](../../schema/index.d.ts) for gaps in the evidence. Consider how calls interact, even when each call behaves as documented.

For each behaviour, describe how to tell the possible outcomes apart. For example, a successful update alone cannot establish what happened to an omitted field.

| Condition | Action | Observations | Predictions |
|---|---|---|---|
| `read` returns `timeout: 60`. The default is `30`. | Update `name` without sending `timeout`, then read the resource. | Confirm the name changed. Is `timeout` absent, `60`, `30` or another value? | — |

Use `—` when you have no prediction.

### Verification prerequisites

Record any prerequisites for testing the behaviour, such as permission to use a second account. Request any missing access as soon as you identify it.
