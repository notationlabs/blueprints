---
name: proving-a-behaviour
description: Test a blueprint claim against the provider's API and cite the result.
---

# Proving a behaviour

Identify the result that would disprove the claim. If an existing test would fail on that result, cite it. Otherwise, write the test. Avoid repeating the same calls in an exploratory script.

## Before running live tests

Check the test account using the [AWS](../writing-a-blueprint/aws.md#check-the-test-account) or [Cloudflare](../writing-a-blueprint/cloudflare.md#check-the-test-account) instructions.

You may create resources and run billable tests in the configured test account without separate approval. Tell the user before incurring charges. Minimise costs and respect their budget.

Install dependencies and prepare shared clients, fixtures and cleanup helpers before the first batch. Changes to a helper can invalidate results for every test file that imports it, even indirectly. Keep specialised helpers in separate modules.

## Write the test

Save the test in `tests/<blueprint-id>/<behaviour>.test.ts`.

Give each `test` or `it` a unique string literal as its title. The CLI can't cite dynamic or duplicate titles. For a table of cases, every row must pass.

Use the generated client. For calls it doesn't expose or when you need the raw response, use the AWS SDK or the [Cloudflare transport](../writing-a-blueprint/cloudflare.md#check-the-api-response).

### Test resources

Register cleanup as soon as you create a resource, even if you expected the call to fail. For AWS, follow [Create test resources](../writing-a-blueprint/aws.md#create-test-resources).

Set a deadline for polling. Attempt every deletion even if an earlier deletion failed. Report any resources left behind.

| Test | Requirement |
|---|---|
| Billable | Tag the test with `{ tags: ["cost"] }`. Keep billable setup inside the tagged test. |
| Quota exhaustion | Check the applied quota and require explicit opt-in. |
| Depends on a rare event or waits over ten minutes | Use a separate `.slow.test.ts` file. A failure prevents citation of every test in the file. |

### Assertions

Check every effect you intend to cite. For example, to prove that a rejected update leaves the resource unchanged, check the error and compare the resource before and after the call.

| Case | How to test it |
|---|---|
| Deliberately invalid input | Use `as never`. Check that the provider rejected the input for the expected reason. A permissions error doesn't establish that the input is invalid. |
| Known error | Use [expectError](../../tests/helpers.ts) to check the class, code, status and message against the blueprint entry. |
| Several errors could match | Use `matchError` to check which entry the client selected. |
| No matching entry | Expect the provider's base error class. |

Keep calls and assertions together unless the calls are slow or expensive enough to justify [saving the observation for replay](runs.md#replay-an-observation).

## Run the tests

Use the same run name for every batch through final verification.

Start the longest tests early. Prioritise tests whose results determine how to write the others. Batch independent files together.

```text
pok test <files> --run <name> --evidence --record
```

| Add | When |
|---|---|
| `--plan` | Before a long batch, [check which files need live calls](runs.md#decide-what-to-rerun). Remove this flag to run the tests. |
| `--slow` | Run only `.slow.test.ts` files. |
| `--cost` | Include billable tests. |

Leave the selected tests and their dependencies unchanged until the batch finishes. The CLI discards results for files whose inputs changed during the run.

Use `pok wait <name>` to [wait for a background batch](runs.md#queue-a-batch). If a run stops unexpectedly, [check for leftover resources](runs.md#recover-from-interruption).

## Cite the result

Copy the `path`, `name` and `verifiedAt` from `--evidence` into `proof.tests` for each claim the assertions establish.

If the test disproves a documented claim, cite the source URL in `proof.contradicts`.

For existing citations, `--record` updates `verifiedAt` for tests that ran or whose results came from the shared cache. For locally reused results, keep the date shown by `--evidence`.
