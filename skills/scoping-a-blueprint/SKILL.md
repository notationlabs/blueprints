---
name: scoping-a-blueprint
description: Define resource boundaries, assign API calls and identify the behaviours a blueprint needs to establish.
---

# Scoping a blueprint

Fill in the supplied scope documents or create them for the change.

1. One [inventory](#blueprint-inventory) of the proposed blueprints.
2. One [behavioural oracle](#behavioural-oracle) per blueprint.

## Evidence

Read all sources to form the full picture of the resource. Fields of a resource may be exposed by more than one API call.

Verify first-party claims, because they are often wrong. Only trust a third-party claim once you have verified it.

Use the prepared evidence when supplied. For a registered service, `pok discover <provider>/<service> [operation]` groups the provider's operations or shows the details of a single call.

## Blueprint inventory

The inventory lists each blueprint ID and the API calls it owns.

Give a resource its own blueprint if a caller can create and delete it independently using a unique key. A child may use its parent's key alone or in combination with other fields.

For a service, list every API call. For a resource change, include all calls that expose or modify that resource. List each call exactly once, either against its owner or as an exclusion with a reason. Other blueprints may reference the owner's call.

## Behavioural oracle

An oracle lists predictions and open questions about observable behaviour that affects how a caller manages the resource. Include only what the evidence leaves unspecified, ambiguous or contradictory.

Use the [schema](../../schema/index.d.ts) to find gaps. Consider how the provider could satisfy every documented claim and still surprise a caller.

| Condition | Action | Observations | Predictions |
|---|---|---|---|
| Starting state or input | Call or sequence of calls | What to inspect or measure | Expected result, or — if unknown |

Record the prerequisites for verifying the oracle.
