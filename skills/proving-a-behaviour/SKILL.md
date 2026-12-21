---
name: proving-a-behaviour
description: Turn a blueprint claim into a live provider test and cite the result.
---

# Proving a behaviour

Test what a caller can observe. Don’t run a separate probe for behaviour you’ll cover in a test.

## Prepare the tests

Install dependencies and set up shared clients, fixtures and cleanup before the first batch. Changes to shared helpers can invalidate cached results for every test file that imports them, even indirectly. Keep specialised helpers in separate modules.

## Manage fixtures and costs

You may run live tests, create fixtures and incur test charges in the configured test account without separate approval. Warn before incurring charges, minimise costs and respect the user's budget.

- Tag billable tests `cost` and keep their setup inside the gate. Check the applied quota before testing exhaustion and require explicit opt-in for those tests.
- Register cleanup as soon as a fixture exists, including unexpected successes. Bound polling, attempt all cleanups and check for leftovers.
- For new AWS services use `fixtures()` from the scaffolded helper. If a test needs an Organizations policy, create it in the test, attach it only to the test account, then detach and delete it. Leave existing policies untouched.

## Write the assertion

Use the generated client in `tests/<id>/<behaviour>.test.ts`. For unmodelled calls or raw responses use the AWS SDK or Cloudflare transport `call`. The generated Cloudflare client exposes `result` and sometimes `result_info`.

For deliberately invalid inputs use `as never`. Check errors with `expectError(await failure(call), Class, entry)` using [expectError](../../tests/helpers.ts). Expect the provider base error for unknown or unmatched responses. Use `matchError` to distinguish ambiguous matches. Separate account restrictions from invalid inputs.

Keep calls and assertions together unless a call is slow or expensive. In that case, [saving observations](runs.md#replay-an-observation) lets you refine assertions without repeating the call.

## Run the tests

Start long waits early. Prioritise uncertain behaviours that affect other tests. Batch independent files together. A failed file yields no citations, so isolate rare cases and waits over ten minutes in `.slow.test.ts` files.

```sh
pok test <files> --run <name> --plan
pok test <files> --run <name> --record
```

Use the same run name through final verification. Add `--slow` to select slow files only and `--cost` to include billable tests. Plan long batches with the same selection and flags. Finish shared edits and offline checks before rerunning a large batch.

While a batch runs, work on independent tasks. Editing its tests, helpers or blueprints can invalidate the results. Use `pok wait <name>` to collect them.

See [managing test runs](runs.md) to rerun selected files, queue a batch or recover fixtures and locks after an interruption.

## Cite the result

Cite the test file and name for exactly what its assertions prove. `--evidence` prints citations. `--record` updates verification dates and preserves the original dates of reused evidence.
