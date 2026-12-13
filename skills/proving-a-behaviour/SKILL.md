---
name: proving-a-behaviour
description: Write and run a test that calls a provider's API and shows one behaviour. Use when asked to test a behaviour for a blueprint.
---

Write one vitest test file, `tests/<id>/<behaviour>.test.ts`, where `<id>` is the blueprint's `id`. The test calls the provider's API and asserts the behaviour you were asked to test.

In the test:

- Call the API through the service's client, such as `new R2()` from `blueprints/cloudflare/r2.ts`, or `new CloudWatchLogs({ region })` from `blueprints/aws/cloudwatch-logs/index.ts`, the root of `@notation/blueprints-aws-cloudwatch-logs`, which sends each call as the AWS SDK's command. A test's client calls are then the calls that Notation makes.
- To send a value that the client's types refuse, cast the input with `as never` when the client sends it as given. To make a call that no blueprint has, use the provider's own client: the transport for a REST API, such as `call` in `blueprints/cloudflare/transport.ts`, or the AWS SDK. If an SDK is not already installed, install it. A Cloudflare method returns only the `result` of Cloudflare's answer (and `result_info`, as `{ result, result_info }`, when the answer has it), so to prove the rest of the answer, such as `success` or `messages`, make the call with `call`, which returns the whole answer.
- To prove an error, await the failing call with `failure`, which returns the error that the call threw for the provider's answer, a `CloudflareError` or an `AwsError` of the class of the kind of the entry that it matched, such as `CloudflareNotFoundError` for `not found`. Check it against the entry you expect with `expectError` from `tests/helpers.ts`: `expectError(await failure(r2.deleteBucket(input)), CloudflareNotFoundError, { kind: "not found", code: "10006", status: 404, message: "The specified bucket does not exist." })`. It asserts that the error is of that class itself, not a subclass, and has the entry's code and status, and a message that the entry's message template describes, so a template that stops fitting the provider's message fails the test. An entry of kind `unknown`, or an answer that no entry describes, gives `CloudflareError` or `AwsError` itself. An `AwsError` has the SDK's error as its `cause`. The error also has the entry that the client matched as `matched`. When two entries of the call have the same class, code and status, check which entry matched with `matchError` from `@notation/blueprints-core`: `matchError(error, r2.deleteBucket)` returns the entry when the call of `r2.deleteBucket` threw the error, and undefined when another call threw it or no entry matched.
- Ensure the test actually proves the behaviour and does not report false positives or false negatives.
- A refusal from the test account may, in some cases, be because it is not available the the account (e.g. a government or enterprise feature). Don't record a `rejectedInputs` entry if it is probable that the refusal was because of an account-level restriction.
- Ensure resources being tested are created inside the test and torn down after.

Run the test with `pok test <file>`, which loads credentials from `.env`.

If the test must wait longer than the 10 minute default timeout, or proves a rare behaviour and fails in runs that don't show it, name it `<behaviour>.slow.test.ts`. `pok test` skips slow tests. Run them with `pok test --slow [file]`.

If the test uses a resource that the provider bills for outside its free tier, such as an R2 InfrequentAccess bucket, give the test the tag `cost`: `test(name, { tags: ["cost"] }, fn)`. Put only the calls that need the billed resource in tagged tests. `pok test` skips them. Run them with `pok test --cost [file]`, and only when the user asks.

Report the behaviour the test showed and the test file's path.
