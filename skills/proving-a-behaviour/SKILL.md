---
name: proving-a-behaviour
description: Write a live API test that can disprove a blueprint claim and cite the result in the blueprint.
---

# Proving a behaviour

Identify the outcome that would disprove the claim. Reuse an existing test if it would fail under those conditions. Otherwise, write the test and run it directly. Skip any exploratory script that would repeat the same calls.

## Check the test account

You can create test resources and run billable tests in the configured test account without asking for separate approval. Before incurring charges, tell the user what will cost money. Keep charges as low as possible and stay within the user's budget.

Run the command for your provider before creating resources. Neither command tests write permissions.

- **AWS** — Run `pok preflight aws/<service> --region <region>`. Confirm the account ID and region. Check whether the quotas you need are applied to the account or listed only as defaults. If AWS uses a different service code for quotas, add `--quotas <service-code>`.
- **Cloudflare** — Run `pok preflight cloudflare/<service>` for an account token or add `--user-token` for a user token. Check which reads succeeded. An active token can still lack access to the service. If there was no supported read to try, service access remains unknown.

## Prepare shared code before the first batch

Install dependencies and set up the client, resource creation and cleanup helpers that the tests will share. A change to a shared helper can force every test that imports it, even indirectly, to run again. Keep code that only a few tests need in a separate module.

## Write the test

Put the test in `tests/<blueprint-id>/<behaviour>.test.ts`. Give each `test` or `it` a unique string literal as its title. The CLI can't cite a test with a dynamic or duplicate title. For a table of cases, every row must pass.

Use the generated client. For a call it doesn't expose, or when you need the raw response, use the AWS SDK or Cloudflare's transport function `call`. The generated Cloudflare client returns `result` and sometimes `result_info`.

### Resource ownership and cleanup

- Register cleanup as soon as you create a resource, even when you expected creation to fail. For a new AWS service, set `const register = fixtures()` during suite setup. After each creation, call `register(id, remove)` with the resource ID and a function that deletes it.
- Give polling a deadline. If a deletion fails, try the remaining deletions and report any resources left behind.
- If a test needs an AWS Organizations policy, create it in the test, attach it only to the test account, then detach and delete it. Leave existing policies alone.
- Tag billable tests with `{ tags: ["cost"] }`. Put billable setup inside the tagged test so skipping it also skips the charges. Require explicit opt-in for quota exhaustion tests and check the applied quota first.

### Assertions

Assert the effect the blueprint describes. For example, to prove a rejected update leaves a resource unchanged, compare the resource before and after the call as well as checking the error.

For deliberately invalid inputs, use `as never`. Check the error class, code, status and message with [expectError](../../tests/helpers.ts). If several entries could match, check which entry `matchError` selected. Expect the provider's base error class for an unmatched response. A refusal due to account permissions cannot prove that an input is invalid.

Keep API calls and assertions in the same test unless the calls are slow or expensive enough to justify [saving the observation for replay](runs.md#replay-an-observation).

## Run the tests

Choose a run name for the whole change. Use `--run <name>` for every batch so you can check all the citations together at the end.

Start the longest tests early, including tests that wait for changes to take effect. Also prioritise tests whose results determine how to write the others. Group independent files in a batch.

If any test in a file fails, the CLI produces no citations for that file. Isolate tests that depend on rare events or waits over ten minutes in separate `.slow.test.ts` files.

```text
pok test <files> --run <name> --evidence --record
```

Add `--slow` to select only slow files. Add `--cost` to include billable tests. Before a long batch, add `--plan` to the same command and [check why each file will run](runs.md#decide-what-to-rerun).

Work on unrelated files while the batch runs. If you change a test or its dependencies during the batch, you must rerun the affected file. Use `pok wait <name>` to wait for a background batch. If it stops unexpectedly, [check for leftover resources](runs.md#recover-from-interruption).

## Cite a passing test

Use the path, test name and date from `--evidence` in the claim's `proof.tests`. Cite only what the assertions establish. When a test disproves a documented claim, include the source URL in `proof.contradicts`.

With `--record`, the CLI updates `verifiedAt` for tests it ran and results it adopted from the shared cache. For a result reused from the local run, keep the date printed by `--evidence`.
