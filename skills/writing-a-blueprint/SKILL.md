---
name: writing-a-blueprint
description: Write or update a blueprint, the JSON file that describes how a resource is managed through its provider's API.
---

Your task is to write `blueprints/<id>.json`.

The blueprint must conform to the schema in `schema/blueprint.ts`. Its descriptions say what belongs in each property; `schema/blueprint.schema.json`, which `pok schema` generates from it, gives them to your editor.

The data must be accurate, well-researched and tested.

## 1. Gather source information

Read the first-party sources: the provider's docs, its API model (e.g. AWS Smithy models, Cloudflare's OpenAPI schemas), and the code it publishes (its CLI, its SDK, its own Terraform provider).

Use third-party code (e.g. HashiCorp's Terraform provider for AWS), to find behaviours that might not be in the canonical sources.

Collate sources to form the full picture of the resource. Fields of a resource may be exposed by more than one API call.

Trust but verify canonical claims (they are often wrong). Only trust third party claims if you can verify them.

## 2. Test assumptions

Ensure that the documented API surface area is verified. Every behaviour that a consumer might rely on to manage a resource should be proved with tests (insofar as it is possible to test the behaviour).

Once a behvaiour is proved, there is no need to prove it in alternative ways.

The steps of an operation have no order. When one call must complete before another, for example because the second call fails until the first has taken effect, record it in the later step's `dependsOn`, with proof. Do not add `dependsOn` for an ordering that no test or source shows.

When a step's call returns before the change has taken effect, record in the step's `poll` the read call that a caller polls, the field it checks, and in `succeedsWhen` the values that end the poll, such as `["active"]`, with proof. When the read shows that the change has taken effect by leaving the field out, such as an ID of an active task that the read drops once the task ends, give `"succeedsWhen": { "absent": true }`. Give the values that mean the change failed in `failsWhen`. The poll's call must return the field, or a field that it is inside: `pok check` refuses a poll whose call doesn't. Don't record how long to poll: that is the caller's choice. Record the durations that the tests measured in a note.

Name the calls that can do a step in its `oneOfCalls`, which is a list also when only one call can. When it names two, such as a call that deletes one resource and a call that deletes many, the caller makes one of them. A call that carries many resources maps the identity field with `[]`, such as `ids[]` or `$[]`.

Use subagents, working in parallel, to provide proof of any unverified claims. You may batch tasks for similar classes of test. Each subagent should follow `skills/proving-a-behaviour/SKILL.md`. Once they have completed their proof, record their findings in the blueprint.

Give each call of a REST API a `clientFunction`: a short name in camelCase, such as `getCustomDomain`. Use a name that no other call of the service has.

Record every name that a call refuses to leave out. When the name maps a field, add the call to the field's `requiredBy`. This covers every call that sends the field, not only the calls that create or change it: list each call that needs the resource's identifier, such as the call that deletes the resource. When the name maps no field, give it `"required": true` in the call's `sends`. The generated clients make these members required. An AWS client's constructor checks each SDK method against the method's input, which catches a missing entry for a call that has a required member, unless the member's field has `requiredWhen`. It can't catch one for a call whose members are all optional, because the SDK's overload that takes no input fits any input, so `tests/clients/aws.test.ts` also checks each input against the SDK command's input. Don't add a `requiredBy` entry because the SDK's type requires a member that the provider accepts without. When the provider requires the field only under a condition, give it `requiredWhen`. A condition, here or in `acceptedWhen` or a rejected input's `when`, tests the other field's value after the call: the value that the call sends or, when the call leaves the field out and the resource keeps it, the resource's current value. For example, SQS refuses `ContentBasedDeduplication` `when` `FifoQueue` is unset: CreateQueue tests the `FifoQueue` that it sends, and SetQueueAttributes, which can't send `FifoQueue`, tests the queue's own. With `requiredWhen`, the client sends a top-level member whose field has `requiredWhen` and that the call doesn't require as `undefined` before the input, which the SDK's type accepts and the SDK leaves out of the request. Give the error that the provider returns when the field is left out under the condition in `requiredWhen.error`, as in a `requiredBy` entry, and don't add a `requiredBy` entry for it: `requiredBy` makes the field required on every request of the call, whatever the condition.

When the fields of an object depend on the value of an `enum` field of the object, such as the `type` of a Worker version's binding, give each of the other fields `acceptedWhen` and `requiredWhen` on that field, with the values under which the provider accepts or requires it, and add the calls that require the `enum` field to its `requiredBy`. The `enum` field is the object's discriminant. In the request of a call that requires it, the client types the object as a union with a type for each set of its values that accept and require the same fields, such as `{ type: "kv_namespace"; name: string; namespace_id: string }`. A field without `acceptedWhen` on the discriminant is in every type, and a condition on another field, such as a binding's `key_jwk`, which `format` requires, leaves the field optional. Responses, the resource's type and the top-level fields keep one type, unless the discriminant has `preservesVariantsOnRead`. Give the discriminant `preservesVariantsOnRead` when each read returns the object with the members that its discriminant's value requires, and only those that the value accepts, with proof of each variant, such as a test that reads back each variant as it was sent. Then the response types give the object the same union, with each of the discriminant's values, so a read can be sent back, as R2's lifecycle rules are, whose PUT replaces them all. Don't give it to an object whose reads leave out a member that a request requires, such as a Worker version's `secret_text` binding, which a read returns without `text`. `pok check` refuses `preservesVariantsOnRead` on a field that isn't an object's discriminant or that no call requires. `pok check` also refuses a condition's `is` or `not` value that isn't in the `values` of the field that it tests, and a `requiredWhen` that matches a value that the field's `acceptedWhen` on the same field doesn't. It warns about a call that sends the object and doesn't require its discriminant, whose request keeps one type, with the conditional fields optional, unless the discriminant has `readWhenNeverSet`, whose value a request that leaves it out gets, such as Lambda's `LoggingConfig.LogFormat`, which is `Text` when a `LoggingConfig` leaves it out.

Give the members of an unmapped `object` or `list<object>` in a call's `sends` or `returns` as more unmapped names, whose paths continue the object's path. `[]` steps into each entry of a list, in a request too: `{ "path": "logGroupTags", "type": "list<object>" }` with `{ "path": "logGroupTags[].key", "type": "string", "required": true }` makes each entry need a `key`, and `logGroupTags` stays optional. `required` on a member means the object needs the member, and `omittedFromResponseWhen` means the answer can leave it out of the object. In `returns`, `nullWhen` on a name says when the answer has the name with the value `null`, and the generated client's type of the name allows `null`. On a name that maps a field, give it only in the calls whose answers are proved to give `null`, and record the proof in a note on the field, such as an account token's `name`, which the POST, GET and list give as `null` when the name sent was only whitespace. A name that the answer leaves out has `omittedFromResponseWhen` instead, and a name that the answer can leave out or give as `null` has both. Take the members from the API model or the provider's API reference. A request lists the object's own name too, which says whether the request can leave the object out. Members map no field, and a name that maps a field has no members. The exception is an envelope: an unmapped `object` in `returns` that the answer can leave out, around names that map fields. List the envelope with `omittedFromResponseWhen`, which makes it optional. For example, Lambda's reads answer `Configuration.ImageConfigResponse.ImageConfig`, which maps the field `ImageConfig`, and leave `ImageConfigResponse` out for a Zip function, so `Configuration.ImageConfigResponse` is an unmapped `object` with `omittedFromResponseWhen`. `pok check` refuses a member of a name whose type has no members, a member path without a `[]` for each list, a member in a request whose object isn't listed, a member of a name that maps a field, and a name that maps a field inside an unmapped `object` in `returns` without `omittedFromResponseWhen`.

A name that maps a list field has the whole list as its value. Its path steps into a list with `[]` only where the field is inside that list, such as `result.rules[].origins` for `rules[].origins`, or into the list of resources that the call carries: the list of a list call's answer, such as `result[]` or `result.domains[]`, a list that another answer starts with, or the request's whole body, `$[]`. When a request or an answer gives each entry of a list as an object, such as Lambda's reads, which answer each layer as an object with an `Arn`, make the field a `list<object>` with the members as its fields, and map them, such as `Configuration.Layers[].Arn` to `Layers[].Arn`. A request that sends each entry as a field inside the list ends the path with `[]`, such as `Layers[]` for `Layers[].Arn`. `pok check` refuses a name that maps a list field and steps into any other list.

When the test account refuses a value that the account may not have access to (such as a government or enterprise feature), keep it in `values` if the API model or the docs list it, because a refusal on one account doesn't show that every account is refused.

When reads return a value of an `enum` field that requests can't send, such as the kind `default` that the Containers registry list gives for the account's own registry and that the POST refuses, keep it in `values` and list it in `readOnlyValues`, with proof that a read returns it and that a request is refused. Record the rejected value and its error in `rejectedInputs` too. The client's request types leave the read-only values out, and its response and resource types keep them. `pok check` refuses `readOnlyValues` on a field that isn't an `enum` or a list or map of one, and a read-only value that isn't in `values`.

When a call removes a field's value, name it in the field's `clearedBy`, and say how in `clearRequest`. When no call removes the value once it is set, give the field `cannotClear`, with proof that each way of removing it that the API suggests, such as sending `null` or `""`, keeps the value. Removing such a value needs the resource to be replaced. For example, UpdateStage keeps an API Gateway stage's `Description` when it sends `""` or `null`. Record what those requests do besides keeping the value in a note, such as a throttling limit of `0`, which throttles every request. `pok check` refuses `cannotClear` on a field with `clearedBy`.

### What isn't recorded

A missing property means that the blueprint doesn't record the behaviour. It doesn't mean that the behaviour doesn't occur. When you know that a behaviour doesn't occur, or that it applies to every call, say so with the property for that claim, and give the claim its own proof:

| Claim                                           | Property                                                                       |
| ----------------------------------------------- | ------------------------------------------------------------------------------ |
| No call returns a field                         | `neverReturned` on the field                                                   |
| Every call of the blueprint can return an error | `everyCall` on the error                                                       |
| Every call that sets a field rejects a value    | `everySetter` on the entry in `rejectedInputs`, or on `references.whenMissing` |
| An error's answer has no code                   | `withoutCode` on the error                                                     |

Don't make a claim from a missing property, or from a test that covers only some of the calls:

- For `neverReturned`, write a test that makes each call that reads or changes the resource, gives the field a value, and checks that no answer has the field's name or that value. A field that is missing from the answers you happened to see isn't proof. When an answer shows the value in another form, such as a queue's name inside its URL, say so in `note`.
- For `everyCall`, cite an API model that gives the error for each of the blueprint's calls, or tests that get the error from each of them. A docs page of errors that a service "may return" doesn't show this.
- For `everySetter`, cite tests that send the value with each call in the field's `setOnCreateBy` and `updatedBy`.

Use `calls` when only certain calls behave this way. When a test shows the behaviour for some of the calls, and the others haven't been tested, leave out `calls` and the claim.

### What changes a field

Record what changes a field after the resource is created. The property depends on the field's `role`:

| The field           | `input`                      | `output`                                           |
| ------------------- | ---------------------------- | -------------------------------------------------- |
| is changed by calls | `"updatedBy": ["UpdateApi"]` | `"changedBy": ["RollToken"]`                       |
| can't change        | `"createOnly": true`         | `"immutable": { "note": "...", "proof": { ... } }` |
| hasn't been tested  | neither property             | neither property                                   |

- `updatedBy` names the calls with which a caller changes an input.
- `createOnly` says that no call changes an input, so a new value needs the resource to be replaced.
- `changedBy` names the calls that change an output as a side effect, such as the calls that change a token's `modified_on`.
- `immutable` says that an output keeps its value until the resource is deleted, such as an ARN.

A call that creates the resource and also updates it, such as a put call, may ignore a field on an existing resource: it sets the field when it creates the resource, and keeps the field's value after, whether the request sends another value or leaves the field out. Give the field `ignoredOnUpdateBy`, with the call in `calls`, and keep the call in `setOnCreateBy` and out of `updatedBy` and `clearedBy`. The call's `onOmittedFields` then doesn't apply to the field, so a consumer can leave the field out of an update without removing it. For example, PutRule of an existing EventBridge rule leaves its `Tags` as they are, although it removes the other fields that the request leaves out. The proof is a test that creates the resource with a value, makes the call on it once with another value and once without the field, and reads the first value after each. `pok check` refuses a call in `ignoredOnUpdateBy` that isn't in `setOnCreateBy`, or that is in `updatedBy` or `clearedBy`.

Leave both properties out when you don't know. A field without them isn't immutable. A consumer that plans an update treats it as a field that may change. A missing `immutable` only makes the plan show more possible changes, while a wrong one hides a replacement.

`immutable` has its proof inside it. Say in its `note` which calls the proof covers. These count as proof:

- a test that changes the resource with the calls of its update operation, and reads the same value before and after. Make each call change a value, and include the calls and fields that could plausibly affect the output.
- for an output that is in `identity.fields`, a test that changes the resource and then finds it by the same identity.

The format of a value, such as an ARN made of the Region, the account and the name, supports a test but doesn't replace it. Don't count a test that reads the value twice without a change between the reads, or one that creates the resource again. Check each value that the output is built from: a Worker's `subdomain.url` has the Worker's name, which a PATCH changes, and the account's subdomain, which can change without a call on the Worker, so it isn't immutable. An event source mapping's `FunctionArn` isn't either, because an update can move the mapping to another function. Don't mark an output that gets its value some time after the create, or one that is inside a list, a map or an object that a call in `clearedBy` removes. Don't mark the outputs of a resource that has no update operation: no update can change them, so the mark would add nothing. `pok check` refuses `immutable` inside a list, map or removable object.

### Notes

Give each note a `status`:

- `verified` when a cited test or source shows the behaviour.
- `assumed` when the cited test or source supports the behaviour but doesn't show it conclusively.
- `unverified` when there is no proof. Say in `testBlockedBy` and `testBlockReason` why it can't be tested.

When a note is about a property beside it, such as a field's `constraints`, name the property in `appliesTo`.

### Calls

When a program makes a call about the resource that is not part of creating, reading, changing or deleting it, such as a call that makes short-lived credentials for it, list the call in `calls` and name it in `nonLifecycleCalls`, with what a program makes it for. Such a call stores nothing and its returns map no field. Give a secret that it returns `sensitive` on the unmapped name. A secret that the provider stores on the resource is a field with `sensitive`, not an unmapped name. `pok check` refuses a call in `nonLifecycleCalls` that an operation or a field's `setOnCreateBy`, `updatedBy`, `changedBy`, `clearedBy` or `returnedBy` names, or whose returns map a field, and `sensitive` on an unmapped name of any other call.

When the provider's API model doesn't list a call, such as a call that the provider's own tools make, give the call `"missingFromApiModel": true`. `pok coverage` reports a call that the model doesn't list unless it has `missingFromApiModel`, and a call with `missingFromApiModel` that the model lists.

The Cloudflare client sends a list in the query as a parameter for each entry, such as `scopes=a&scopes=b`. When the provider reads only one value of a repeated parameter, give the name `"commaSeparated": true` in the call's `sends`, and the client sends the list as one value, such as `scopes=a,b`. Prove it with a test that sends several entries and that fails when the provider reads only the first. The client refuses an entry with a comma in a list with `commaSeparated`.

List a call in only one blueprint of a service. `pok generate` and `pok check` refuse a call that two blueprints of a service list.

When a call that another blueprint of the service lists changes or reads a field of this resource, name it by its blueprint and name in the field's `updatedBy`, `changedBy` or `returnedBy`, and in the `calls` of a rejected input. For example, API Gateway's TagResource, UntagResource and GetTags are in the `aws/apigatewayv2/api` blueprint and take a stage's ARN, so the stage's `Tags` has `"updatedBy": [{ "blueprintId": "aws/apigatewayv2/api", "call": "TagResource" }, { "blueprintId": "aws/apigatewayv2/api", "call": "UntagResource" }]`. A name alone is a call of this blueprint, and a list can mix the two forms. `pok check` refuses a call of a blueprint of another service, a blueprint or call that doesn't exist, and a call that sends no name whose `template` has a form whose `blueprintId` is this blueprint. Give the call that form first. The error of an input that such a call rejects is an entry in the `errors` of the blueprint that lists the call. Name only this blueprint's own calls in `setOnCreateBy`, `clearedBy`, steps and the other properties that name calls: a call that creates the resource is a step of this blueprint's create operation, and the client adds the value of `clearRequest` only to the request of a method whose blueprint has the field.

## 3. Version

When the blueprint is updated, bump the version:

- `MAJOR` for breaking semantic/identity/field changes
- `MINOR` for new facts/fields/errors
- `PATCH` for clarifications or typo fixes

The version counts changes of the facts. A change of the format that keeps every fact doesn't bump it.

For new blueprints, set `version` to `"1.0.0"`.

## 4. Check your own work

Once you have recorded all the data, check that it conforms to the schema. Ensure that each record is in the correct place, that the same behaviour is not recorded in multiple places, and that notes are only recorded in cases that don't fit the schema.

## 5. Validate the blueprint

Run `pok generate` to write the service's client and the blueprint's `values` module, then `pok format`, then `pok check` to ensure the blueprint is valid against the schema.

Run `pok coverage <provider>/<service>`. For each unaccounted operation:

- it manages this resource: add it to the blueprint
- no blueprint will ever call it: add it to `excluded` in `services/<provider>/<service>.json`, with a reason
- it belongs to another resource: leave it

Ask a subagent to cross-check your work with the prompt: "Use skills/reviewing-a-blueprint/SKILL.md to review {blueprint ID}."
