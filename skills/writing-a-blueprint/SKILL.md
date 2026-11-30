---
name: writing-a-blueprint
description: Write or update a blueprint, the JSON file that describes how a resource is managed through its provider's API.
---

Your task is to write `blueprints/<id>.json`. 

The blueprint must conform to `schema/blueprint.schema.json`.

The data must be accurate, well-researched and tested.

## 1. Gather source information

Read the first-party sources: the provider's docs, its API model, and the code it publishes (its CLI, its SDK, its own Terraform provider). Use third-party code, such as HashiCorp's Terraform provider for AWS, to find behaviours that might not be in the canonical sources. 

The API model is the provider's machine-readable description of its API. It lists every operation, the members of each operation's request and response, and the errors each operation returns:
- For AWS, it is the service's Smithy model, in `models/<service>/service/<version>/` of https://github.com/aws/api-models-aws.
- For Cloudflare, it is the OpenAPI document, `openapi.json` in https://github.com/cloudflare/api-schemas.

Read the model for every operation that takes the resource as input, and for every member and error of the operations the blueprint calls. The docs can leave out what the model has.

Collate sources to form the full picture of the resource. Fields of a resource may be exposed by more than one API call.

Trust but verify canonical claims. Only trust third party claims if you can verify them.

## 2. Test assumptions

Ensure that the documented API surface area is verified. Every behaviour that a consumer might rely on to manage a resource should be proved with tests (insofar as it is possible to test the behaviour).

Once a behvaiour is proved, there is no need to prove it in alternative ways.

The steps of an operation have no order. When one call must complete before another, for example because the second call fails until the first has taken effect, record it in the later step's `after`, with proof. Do not add `after` for an ordering that no test or source shows.

Use subagents, working in parallel, to provide proof of any unverified claims. You may batch tasks for similar classes of test. Each subagent should follow `skills/proving-a-behaviour/SKILL.md`. Once they have completed their proof, record their findings in the blueprint.

## 3. Version

When the blueprint is updated, bump the version:
- `MAJOR` for breaking semantic/identity/field changes 
- `MINOR` for new facts/fields/errors
- `PATCH` for clarifications or typo fixes

For new blueprints, set `version` to `"1.0.0"`.

## 4. Check your own work

Once you have recorded all the data, check that it conforms to the schema. Ensure that each record is in the correct place, that the same behaviour is not recorded in multiple places, and that notes are only recorded in cases that don't fit the schema.

## 5. Validate the blueprint

Run `pok format`, then `pok check` to ensure the blueprint is valid against the schema.

Run `pok coverage <provider>/<service>`. It lists the provider's operations that are in no blueprint's `calls` and are not excluded in `services/<provider>/<service>.json`. If the service has no file there, write one. For each operation that is unaccounted for, decide whether it manages this resource. If it does, add it to the blueprint. If no blueprint will ever call it, for example because it is deprecated, add it to the service file's `excluded` with the reason. Leave the operations of resources that have no blueprint yet as unaccounted for.

Ask a subagent to cross-check your work with the prompt: "Use skills/reviewing-a-blueprint/SKILL.md to review {blueprint ID}."
