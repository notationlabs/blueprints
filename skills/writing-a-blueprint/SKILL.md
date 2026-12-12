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

The steps of an operation have no order. When one call must complete before another, for example because the second call fails until the first has taken effect, record it in the later step's `after`, with proof. Do not add `after` for an ordering that no test or source shows.

When a step's call returns before the change has taken effect, record in the step's `wait` the read call that a caller polls, the field it checks, and in `until` the values that end the wait, such as `["active"]`, with proof. When the read shows that the change has taken effect by leaving the field out, such as an ID of an active task that the read drops once the task ends, give `"until": { "absent": true }`. Give the values that mean the change failed in `fails`. The wait's call must return the field, or a field that it is inside: `pok check` refuses a wait whose call doesn't. Don't record how long to wait: that is the caller's choice. Record the durations that the tests measured in a note.

When two calls can each do a step, such as a call that deletes one resource and a call that deletes many, name both in the step's `call` as a list. The caller makes one of them. A call that carries many resources maps the key field with `[]`, such as `ids[]` or `$[]`.

Use subagents, working in parallel, to provide proof of any unverified claims. You may batch tasks for similar classes of test. Each subagent should follow `skills/proving-a-behaviour/SKILL.md`. Once they have completed their proof, record their findings in the blueprint.

Give each call of a REST API a `function`: a short name in camelCase, such as `getCustomDomain`. Use a name that no other call of the service has.

Record every name that a call refuses to leave out. When the name maps a field, add the call to the field's `required`. This covers every call that sends the field, not only the calls that create or change it: list each call that needs the resource's identifier, such as the call that deletes the resource. When the name maps no field, give it `"required": true` in the call's `sends`. The generated clients make these members required. An AWS client's constructor checks each SDK method against the method's input, which catches a missing entry for a call that has a required member, unless the member's field has `requiredWhen`. It can't catch one for a call whose members are all optional, because the SDK's overload that takes no input fits any input, so `tests/clients/aws.test.ts` also checks each input against the SDK command's input. Don't add a `required` entry because the SDK's type requires a member that the provider accepts without. When the provider requires the field only under a condition, give it `requiredWhen`. A condition, here or in `acceptedWhen` or a refusal's `when`, tests the other field's value after the call: the value that the call sends or, when the call leaves the field out and the resource keeps it, the resource's current value. For example, SQS refuses `ContentBasedDeduplication` `when` `FifoQueue` is unset: CreateQueue tests the `FifoQueue` that it sends, and SetQueueAttributes, which can't send `FifoQueue`, tests the queue's own. With `requiredWhen`, the client sends a top-level member whose field has `requiredWhen` and that the call doesn't require as `undefined` before the input, which the SDK's type accepts and the SDK leaves out of the request. Give the error that the provider returns when the field is left out under the condition in `requiredWhen.error`, as in a `required` entry, and don't add a `required` entry for it: `required` makes the field required on every request of the call, whatever the condition.

When the fields of an object depend on the value of an `enum` field of the object, such as the `type` of a Worker version's binding, give each of the other fields `acceptedWhen` and `requiredWhen` on that field, with the values under which the provider accepts or requires it, and add the calls that require the `enum` field to its `required`. The `enum` field is the object's discriminant. In the request of a call that requires it, the client types the object as a union with a type for each set of its values that accept and require the same fields, such as `{ type: "kv_namespace"; name: string; namespace_id: string }`. A field without `acceptedWhen` on the discriminant is in every type, and a condition on another field, such as a binding's `key_jwk`, which `format` requires, leaves the field optional. Responses, the resource's type and the top-level fields keep one type, unless the discriminant has `readsAsVariants`. Give the discriminant `readsAsVariants` when each read returns the object with the members that its discriminant's value requires, and only those that the value accepts, with proof of each variant, such as a test that reads back each variant as it was sent. Then the response types give the object the same union, with each of the discriminant's values, so a read can be sent back, as R2's lifecycle rules are, whose PUT replaces them all. Don't give it to an object whose reads leave out a member that a request requires, such as a Worker version's `secret_text` binding, which a read returns without `text`. `pok check` refuses `readsAsVariants` on a field that isn't an object's discriminant or that no call requires. `pok check` also refuses a condition's `is` or `not` value that isn't in the `values` of the field that it tests, and a `requiredWhen` that matches a value that the field's `acceptedWhen` on the same field doesn't. It warns about a call that sends the object and doesn't require its discriminant, whose request keeps one type, with the conditional fields optional, unless the discriminant has a `default`, which a request that leaves it out gets, such as Lambda's `LoggingConfig.LogFormat`, which is `Text` when a `LoggingConfig` leaves it out.

Give the members of an unmapped `object` or `list<object>` in a call's `sends` or `returns` as more unmapped names, whose paths continue the object's path. `[]` steps into each entry of a list, in a request too: `{ "path": "logGroupTags", "type": "list<object>" }` with `{ "path": "logGroupTags[].key", "type": "string", "required": true }` makes each entry need a `key`, and `logGroupTags` stays optional. `required` on a member means the object needs the member, and `omittedWhen` means the answer can leave it out of the object. In `returns`, `nullWhen` on a name says when the answer has the name with the value `null`, and the generated client's type of the name allows `null`. On a name that maps a field, give it only in the calls whose answers are proved to give `null`, and record the proof in a note on the field, such as an account token's `name`, which the POST, GET and list give as `null` when the name sent was only whitespace. A name that the answer leaves out has `omittedWhen` instead, and a name that the answer can leave out or give as `null` has both. Take the members from the API model or the provider's API reference. A request lists the object's own name too, which says whether the request can leave the object out. Members map no field, and a name that maps a field has no members. The exception is an envelope: an unmapped `object` in `returns` that the answer can leave out, around names that map fields. List the envelope with `omittedWhen`, which makes it optional. For example, Lambda's reads answer `Configuration.ImageConfigResponse.ImageConfig`, which maps the field `ImageConfig`, and leave `ImageConfigResponse` out for a Zip function, so `Configuration.ImageConfigResponse` is an unmapped `object` with `omittedWhen`. `pok check` refuses a member of a name whose type has no members, a member path without a `[]` for each list, a member in a request whose object isn't listed, a member of a name that maps a field, and a name that maps a field inside an unmapped `object` in `returns` without `omittedWhen`.

A name that maps a list field has the whole list as its value. Its path steps into a list with `[]` only where the field is inside that list, such as `result.rules[].origins` for `rules[].origins`, or into the list of resources that the call carries: the list of a list call's answer, such as `result[]` or `result.domains[]`, a list that another answer starts with, or the request's whole body, `$[]`. When a request or an answer gives each entry of a list as an object, such as Lambda's reads, which answer each layer as an object with an `Arn`, make the field a `list<object>` with the members as its fields, and map them, such as `Configuration.Layers[].Arn` to `Layers[].Arn`. A request that sends each entry as a field inside the list ends the path with `[]`, such as `Layers[]` for `Layers[].Arn`. `pok check` refuses a name that maps a list field and steps into any other list.

When the test account refuses a value that the account may not have access to (such as a government or enterprise feature), keep it in `values` if the API model or the docs list it, because a refusal on one account doesn't show that every account is refused.

When reads return a value of an `enum` field that requests can't send, such as the kind `default` that the Containers registry list gives for the account's own registry and that the POST refuses, keep it in `values` and list it in `readOnlyValues`, with proof that a read returns it and that a request is refused. Record the refusal's error in `refuses` too. The client's request types leave the read-only values out, and its response and resource types keep them. `pok check` refuses `readOnlyValues` on a field that isn't an `enum` or a list or map of one, and a read-only value that isn't in `values`.

When a call removes a field's value, name it in the field's `unsetCall`, and say how in `unsetRequest`. When no call removes the value once it is set, give the field `unsetReplaces`, with proof that each way of removing it that the API suggests, such as sending `null` or `""`, keeps the value. Removing such a value needs the resource to be replaced. For example, UpdateStage keeps an API Gateway stage's `Description` when it sends `""` or `null`. Record what those requests do besides keeping the value in a note, such as a throttling limit of `0`, which throttles every request. `pok check` refuses `unsetReplaces` on a field with an `unsetCall`.

When an output field is set on create and keeps its value until the resource is deleted, such as an ARN, give it `"immutable": true`. A consumer that plans an update treats every other output as one that may change, so a missing mark only makes its plan show more possible changes, while a wrong mark hides a replacement. Leave the field unmarked when in doubt. An input that no call can change has `"changeCall": null` instead, and an output that a call changes as a side effect, such as a token's `modified_on`, names that call in `changeCall`.

Prove the mark in a note on the field whose `path` is `immutable`. These count as proof:
- a test that changes the resource with the calls of its update operation, and reads the same value before and after. Make each call change a value, and include the calls and fields that could plausibly affect the output.
- for an output that is a key in `identity.key`, a test that changes the resource and then finds it by the same key.

The format of a value, such as an ARN made of the Region, the account and the name, supports a test but doesn't replace it. Don't count a test that reads the value twice without a change between the reads, or one that creates the resource again. Check each value that the output is built from: a Worker's `subdomain.url` has the Worker's name, which a PATCH changes, and the account's subdomain, which can change without a call on the Worker, so it isn't immutable. An event source mapping's `FunctionArn` isn't either, because an update can move the mapping to another function. Don't mark an output that gets its value some time after the create, or one that is inside a list, a map or an object that an `unsetCall` removes. Don't mark the outputs of a resource that has no update operation: no update can change them, so the mark would add nothing. `pok check` refuses `immutable` without such a note, with an `assumed` one, and inside a list, map or removable object. The schema refuses it on an input and beside a `changeCall`, and refuses `"changeCall": null` on an output.

When a program makes a call about the resource that is not part of creating, reading, changing or deleting it, such as a call that makes short-lived credentials for it, list the call in `calls` and name it in `otherCalls`, with what a program makes it for. Such a call stores nothing and its returns map no field. Give a secret that it returns `sensitive` on the unmapped name. A secret that the provider stores on the resource is a field with `sensitive`, not an unmapped name. `pok check` refuses a call in `otherCalls` that an operation or a field's create, change, unset or read call names, or whose returns map a field, and `sensitive` on an unmapped name of any other call.

When the provider's API model doesn't list a call, such as a call that the provider's own tools make, give the call `"unlisted": true`. `pok coverage` reports a call that the model doesn't list unless it has `unlisted`, and a call with `unlisted` that the model lists.

The Cloudflare client sends a list in the query as a parameter for each entry, such as `scopes=a&scopes=b`. When the provider reads only one value of a repeated parameter, give the name `"commaSeparated": true` in the call's `sends`, and the client sends the list as one value, such as `scopes=a,b`. Prove it with a test that sends several entries and that fails when the provider reads only the first. The client refuses an entry with a comma in a list with `commaSeparated`.

List a call in only one blueprint of a service. `pok generate` and `pok check` refuse a call that two blueprints of a service list.

When a call that another blueprint of the service lists changes or reads a field of this resource, name it by its blueprint and name in the field's `changeCall` or `readCall`, and in the `calls` of a refusal of it. For example, API Gateway's TagResource, UntagResource and GetTags are in the `aws/apigatewayv2/api` blueprint and take a stage's ARN, so the stage's `Tags` has `"changeCall": [{ "blueprint": "aws/apigatewayv2/api", "call": "TagResource" }, { "blueprint": "aws/apigatewayv2/api", "call": "UntagResource" }]`. A name alone is a call of this blueprint, and a list can mix the two forms. `pok check` refuses a call of a blueprint of another service, a blueprint or call that doesn't exist, and a call that sends no name whose `template` has a form whose `resource` is this blueprint. Give the call that form first. The error of a refusal of such a call is an entry in the `errors` of the blueprint that lists the call. Name only this blueprint's own calls in `createCall`, `unsetCall`, steps and the other properties that name calls: a call that creates the resource is a step of this blueprint's create operation, and the client adds the value of `unsetRequest` only to the request of a method whose blueprint has the field.

## 3. Version

When the blueprint is updated, bump the version:
- `MAJOR` for breaking semantic/identity/field changes 
- `MINOR` for new facts/fields/errors
- `PATCH` for clarifications or typo fixes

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
