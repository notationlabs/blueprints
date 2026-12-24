---
name: proving-a-behaviour
description: Write a live API test and cite it in a blueprint.
---

# Proving a behaviour

## What to assert

When a blueprint describes how an API call changes a resource, read the resource after the call and assert the resulting state.

For example, the [Step Functions alias blueprint](../../blueprints/aws/sfn/state-machine-alias.json) records `onOmittedFields: "kept"` for `UpdateStateMachineAlias`. To prove that AWS preserves each omitted field, the [routing test](../../tests/aws/sfn/state-machine-alias/routing.test.ts) makes the following updates.

| Update | Expected result from `DescribeStateMachineAlias` |
|---|---|
| Change only the description | The alias has the new description and the original routes. |
| Change only the routes | The alias has the new routes and the previous description. |

Checking only the description after a routing change would let the test pass before AWS applied the update.

## Before running live tests

Check the test account using the [AWS](../writing-a-blueprint/aws.md#check-the-test-account) or [Cloudflare](../writing-a-blueprint/cloudflare.md#check-the-test-account) instructions.

You may create resources and run live tests in the configured test account without separate approval. Tell the user before incurring charges above the ordinary allowance. Minimise costs and respect their budget.

### Shared helpers

Changes to a shared helper can invalidate saved results for every test file that imports it, even indirectly.

Install dependencies and write the shared setup and cleanup helpers before running the first batch. Keep helpers specific to a single test file in that file.

## Write the test

### File and title

Blueprints cite tests by file path and title.

- Save the test in `tests/<blueprint-id>/<behaviour>.test.ts`.
- Write the title as a string literal in the `test` or `it` call. It must be unique within the file, even across `describe` blocks.
- For `test.each`, cite the title as written in the file. Every row must pass.

### Calling the API

Use the generated service client. If you need the raw response or a call the client doesn't expose, use the AWS SDK or the [Cloudflare transport](../writing-a-blueprint/cloudflare.md#check-the-api-response).

If you already know which calls and assertions to make, write the test directly. For slow or expensive calls, you can [save the observations](runs.md#replay-an-observation) and rerun the assertions without calling the provider again.

### Test resources

Register each resource for cleanup as soon as the provider creates it, even if you expect the call to fail. For AWS, use the [fixture helper](../writing-a-blueprint/aws.md#create-test-resources).

If deletion is asynchronous, repeat the read until the provider reports the resource missing. Set a timeout for this and any other polling loop.

During cleanup, attempt to delete every resource the test created, even if a deletion fails. Report the IDs of any resources that remain after cleanup.

### Tests that need an opt-in

| Test | How to run it |
|---|---|
| Uses billable resources | Tag the test with `{ tags: ["cost"] }` and run with `--cost`. Keep billable setup inside the tagged test. |
| Exhausts an account quota | Skip the test unless explicitly enabled, for example with an environment variable. Check the applied quota before creating resources. |
| Depends on a rare event or waits over ten minutes | Put the test in a `.slow.test.ts` file. Use `--slow` to run only these files. Increase the test's `timeout` if it needs longer than the ten-minute default. |

### Testing errors

For deliberately invalid input, use `as never` to bypass the TypeScript check. Check the provider's error to distinguish an invalid value from a lack of permission.

| Expected error | Assertion |
|---|---|
| An error listed in the blueprint | Use [`expectError`](../../tests/helpers.ts) to compare the error class, code and any status or message specified in the entry. |
| Several entries could match the same response | Also use `matchError` to check which entry the client selected. |
| The blueprint has no matching entry | Expect the provider's base error class. |

If the blueprint says a failed update leaves a field unchanged, read the field before and after the rejected request and compare the values.

## Run the tests

Use the same run name for all batches. You'll need it to [check the citations](runs.md#check-service-coverage) across the whole service.

```sh
pok test tests/aws/sfn/state-machine-alias/routing.test.ts --run sfn-tests --evidence --record
```

Pass several file paths to run a batch. Start with the tests you expect to take longest and those whose results you need to write other tests.

Use [`--plan`](runs.md#decide-what-to-rerun) to see which files will run. While a batch is running, leave those files and their dependencies unchanged. If you edit them, the CLI discards the affected results.

Use `pok wait <name>` to wait for a [queued batch](runs.md#queue-a-batch) to finish. If a batch stops unexpectedly, [check for leftover resources](runs.md#recover-from-interruption).

## Cite the result

`--evidence` prints citations for passing tests. If a test or cleanup hook fails, you won't get citations for any test in that file.

For a new citation, add the object containing `path`, `name` and `verifiedAt` to the blueprint’s `tests` under a unique ID such as `T1`. Include that ID in `claims.<key>.tests`. In the alias example, cite the test on the claim about omitted fields in the `UpdateStateMachineAlias` call.

If a test contradicts the documentation, record [separate claims](../writing-a-blueprint/SKILL.md#evidence-for-individual-claims) for the documented rule and the observed exception. Cite the test on the observation. If the same test establishes several claims, cite it on each.

For existing citations, `--record` updates `verifiedAt` for tests that ran or whose results came from the shared cache. For locally reused results, keep the date shown by `--evidence`.
