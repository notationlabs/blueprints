---
name: proving-a-behaviour
description: Write and run a test that calls a provider's API and shows one behaviour. Use when asked to test a behaviour for a blueprint.
---

Write one vitest test file, `tests/<id>/<behaviour>.test.ts`, where `<id>` is the blueprint's `id`. The test calls the provider's API and asserts the behaviour you were asked to test.

## Making calls

- Call the API through the service's client, so that the test makes the same calls that Notation makes. For example:
  - `new R2()` from `blueprints/cloudflare/r2.ts`
  - `new CloudWatchLogs({ region })` from `blueprints/aws/cloudwatch-logs/index.ts`
- To send a value that the client's types refuse, cast the input with `as never`.
- To make a call that no blueprint has, use the provider's own client, such as `call` in `blueprints/cloudflare/transport.ts`, or the AWS SDK. Install the SDK if it isn't installed.
- A Cloudflare method returns only the `result` of the answer, or `{ result, result_info }`. To prove another part of the answer, such as `messages`, make the call with `call`, which returns the whole answer.

## Proving errors

- Await the failing call with `failure`, which returns the error that the call threw.
- Check the error with `expectError` from `tests/helpers.ts`:

  ```ts
  expectError(await failure(r2.deleteBucket(input)), CloudflareNotFoundError, {
    kind: "not found",
    code: "10006",
    status: 404,
    message: "The specified bucket does not exist.",
  });
  ```

  It checks the error's class, code and status, and that the entry's message template describes the provider's message.
- An answer that no entry describes, or an entry of kind `unknown`, gives `CloudflareError` or `AwsError` itself.
- When two entries of the call have the same class, code and status, check which one matched with `matchError` from `@notation/blueprints-core`, such as `matchError(error, r2.deleteBucket)`.

## Rules

- Make sure the test proves the behaviour, without false positives or false negatives.
- Create the resources that the test uses inside the test, and delete them afterwards.
- If a test needs an AWS Organizations policy, create it during setup and attach it only to the test account. Register cleanup as each step succeeds so teardown detaches and deletes the policy even when the test fails. Leave existing policies untouched.
- The test account may refuse a value because the account doesn't have access to it, such as a government or enterprise feature. Don't record a `rejectedInputs` entry when that is the probable cause.

## Running the test

- Run the test with `pok test <file>`, which loads credentials from `.env`.
- Name the file `<behaviour>.slow.test.ts` if the test must wait longer than the 10 minute timeout, or if it proves a rare behaviour and fails in runs that don't show it. `pok test` skips slow tests. Run them with `pok test --slow [file]`.
- Give a test the tag `cost` if it uses a resource that the provider bills for outside its free tier, such as an R2 InfrequentAccess bucket: `test(name, { tags: ["cost"] }, fn)`. Put only the calls that need the billed resource in tagged tests. `pok test` skips them. Run them with `pok test --cost [file]`, and only when the user asks.

Report the behaviour that the test showed and the path of the test file.
