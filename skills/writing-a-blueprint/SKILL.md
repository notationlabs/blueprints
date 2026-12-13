---
name: writing-a-blueprint
description: Write or update a blueprint, the JSON file that describes how a resource is managed through its provider's API.
---

Your task is to write `blueprints/<id>.json`.

The blueprint must conform to the schema. Read it in `schema/index.d.ts`, which describes each property and lists the rules between properties. It is generated from `schema/blueprint.schema.ts`.

The data must be accurate, well-researched and tested.

## 1. Gather sources

- Read the first-party sources:
  - the provider's docs
  - its API model, such as the AWS Smithy models or Cloudflare's OpenAPI schemas
  - the code it publishes, such as its CLI, its SDK and its own Terraform provider
- Read third-party code, such as HashiCorp's Terraform provider for AWS, to find behaviours that the first-party sources leave out.
- Collate the sources. A field of the resource may be exposed by more than one call.
- Verify first-party claims, because they are often wrong. Only trust a third-party claim once you have verified it.

## 2. Prove behaviours

Prove with a test each behaviour that a consumer relies on to manage the resource, where the behaviour can be tested. Once a behaviour is proved, don't prove it again in another way.

Use subagents, working in parallel, to prove unverified claims. Each subagent follows `skills/proving-a-behaviour/SKILL.md`. You can give a subagent a batch of similar tests. Record their findings in the blueprint.

## 3. Record behaviours

Record each behaviour in the property that the schema gives it. Use a note only for a behaviour that has no property.

### Claims from missing properties

A missing property means that the blueprint doesn't record the behaviour. It doesn't mean that the behaviour doesn't occur. When you know that a behaviour doesn't occur, or that it applies to every call, record it with its own property and proof:

- `neverReturned`: a test that makes each call that reads or changes the resource, gives the field a value, and checks that no answer has the field's name or value. A field that is missing from the answers you happened to see isn't proof.
- `everyCall`: an API model that gives the error for each of the blueprint's calls, or tests that get the error from each of them. A docs page of errors that a service "may return" isn't proof.
- `everySetter`: tests that send the value with each call in the field's `setOnCreateBy` and `updatedBy`.

When a test shows a behaviour for some of the calls and the others are untested, leave the claim out.

### What changes a field

- Leave out `updatedBy`, `createOnly`, `changedBy` and `immutable` when you don't know. A wrong `immutable` hides a replacement, while a missing one only shows more possible changes.
- Prove `immutable` with a test that changes the resource with each call of its update operation and reads the same value before and after. For an output in `identity.fields`, a test that changes the resource and then finds it by the same identity also counts. Say in the `note` which calls the proof covers.
- Check each value that an output is built from. A Worker's `subdomain.url` includes the account's subdomain, which can change without a call on the Worker, so it isn't immutable.
- Don't mark `immutable` on an output that gets its value some time after the create, or on the outputs of a resource that has no update operation.
- Don't mark `createOnly` only because the blueprint has no update call.
- Prove `ignoredOnUpdateBy` with a test that sets the field on create, runs the call with a different value and again with the field omitted, and checks after each that the value is unchanged.
- Prove `cannotClear` with a test of each way of removing the value that the API suggests, such as sending `null` or `""`. Record anything else those requests do in a note.

### Calls and requests

- Add `dependsOn` only for an ordering that a test or source shows.
- Don't record how long to poll, because that is the caller's choice. Record the durations that the tests measured in a note.
- Add every call that refuses a request without the field to the field's `requiredBy`. This includes calls that only need the resource's identifier, such as the call that deletes the resource. Don't add a call only because the SDK's type requires the member.
- A condition in `requiredWhen`, `acceptedWhen` or a rejected input's `when` tests the other field's value after the call. That is the value that the call sends or, when the call leaves the field out, the resource's current value.
- When the fields of an object depend on the value of an `enum` field, such as a binding's `type`, give each of the other fields `acceptedWhen` and `requiredWhen` on that field.
- Give the discriminant `preservesVariantsOnRead` only with a test that reads back each variant as it was sent.
- Take the members of an unmapped `object` or `list<object>` in `sends` or `returns` from the API model or the provider's API reference.
- Give `nullWhen` on a mapped name only in the calls whose answers are proved to give `null`.
- Prove `commaSeparated` with a test that sends several entries and that fails when the provider reads only the first.
- List each call in only one blueprint of a service. Refer to a call that another blueprint lists by its `blueprintId` and `call`.

### Values

- When the test account refuses a value that the account may not have access to, such as a government or enterprise feature, keep it in `values` if the API model or the docs list it.
- Prove a `readOnlyValues` entry with a read that returns it and a request that is refused. Record the refusal in `rejectedInputs` too.

## 4. Version

When you update a blueprint, bump its version:

- `MAJOR` for breaking changes to identity, fields or semantics
- `MINOR` for new facts, fields or errors
- `PATCH` for clarifications and typo fixes

A format change that keeps every fact doesn't bump the version. A new blueprint starts at `"1.0.0"`.

## 5. Check and validate

- Check that each behaviour is in the correct place and is recorded only once.
- Run `pok generate`, then `pok format`, then `pok check`.
- Run `pok coverage <provider>/<service>`. For each unaccounted operation:
  - if it manages this resource, add it to the blueprint
  - if no blueprint will ever call it, add it to `excluded` in `services/<provider>/<service>.json` with a reason
  - if it belongs to another resource, leave it
- Ask a subagent to review your work with the prompt "Use skills/reviewing-a-blueprint/SKILL.md to review {blueprint ID}."
