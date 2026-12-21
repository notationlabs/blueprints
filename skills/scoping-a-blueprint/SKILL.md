---
name: scoping-a-blueprint
description: Decide which resources need blueprints and which questions about their behaviour need live tests.
---

# Scoping a blueprint

Produce the following documents. If you received blank copies, fill them in.

1. A [blueprint inventory](#blueprint-inventory) for the service or resource you were asked to cover.
2. A [behavioural oracle](#behavioural-oracle) for each blueprint in the inventory.

## Read the evidence

Start with the prepared evidence if available. Read all sources to form the full picture of the resource. Fields of a resource may be exposed by more than one API call.

Verify first-party claims, because they are often wrong. Only trust a third-party claim once you have verified it.

Use `pok discover <service-id>` to list operations in the provider's API model. To inspect an operation, append its name exactly as listed. Quote Cloudflare operations because the name includes both the HTTP method and the path.

## Blueprint inventory

The inventory is a list of blueprint IDs and the API calls each blueprint defines. List excluded calls separately and give the reason for each exclusion.

Give each resource that a caller can create and delete independently its own blueprint. Identify the key a caller uses to distinguish it from other resources.

For example, a caller can create and delete an [S3 Vectors bucket policy](../../blueprints/aws/s3vectors/vector-bucket-policy.json) while keeping the bucket. The policy gets its own blueprint even though the caller can use the bucket's key for both resources.

For a whole service, account for every operation in the API model and any additional calls you found in the sources. For a single resource, cover all calls that read or change it, including calls on related resources.

List each call exactly once, even if it affects several resources. Choose which blueprint will define the call and check the schema's `CallRef` rules before referring to it elsewhere.

## Behavioural oracle

A behavioural oracle lists testable predictions and open questions about how a resource behaves. Include a question if the answer would change how a developer or tool manages the resource and the evidence is missing, ambiguous or contradictory.

Compare the evidence with the [blueprint schema](../../schema/index.d.ts). Also consider what could go wrong for a caller even if the provider fulfilled every documented guarantee.

For each behaviour, describe how to tell the possible outcomes apart. For example, a successful update alone cannot establish what happened to an omitted field.

| Condition | Action | Observations | Predictions |
|---|---|---|---|
| Set an optional field to a value other than its known default. Read it back to confirm. | Update another field and omit the optional field. Read the resource again. | Confirm the other field changed. Does the response include the optional field? If so, does it contain the original value, the default or a different value? | — |

Use `—` when you have no prediction. Record any prerequisites for testing the behaviour, such as permission to use a second account. Request any missing access as soon as you identify it.
