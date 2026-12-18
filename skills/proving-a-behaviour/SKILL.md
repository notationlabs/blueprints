---
name: proving-a-behaviour
description: Prove a blueprint claim with a live provider test.
---

Use the generated client in `tests/<id>/<behaviour>.test.ts`. Use `as never` for deliberately invalid inputs. For unmodelled calls or raw responses use the AWS SDK or Cloudflare transport `call`. The generated Cloudflare client exposes `result` and sometimes `result_info`.

Check errors with `expectError(await failure(call), Class, entry)` using `expectError` from `tests/helpers.ts`. Expect the provider base error for unknown or unmatched responses and distinguish ambiguous matches with `matchError`. Separate account restrictions from invalid inputs.

For new AWS services, use `fixtures()` from the scaffolded helper. Unreleased fixture IDs stay in `node_modules/.cache/blueprints/fixtures/`. Own each fixture and register cleanup as soon as it exists, including unexpected successes. Bound polling, attempt all cleanups and check for leftovers. Create any required Organizations policy inside the test, attach only to the test account, then detach and delete it. Leave existing policies untouched.

Identify which API calls will take longest to verify, including waits for downstream effects, and start those tests first so you can work on other tasks while they run.

Test uncertain behaviour early when the outcome affects other tests. Batch independent files in one `pok test` run. A failed file yields no citations, so isolate rare cases and waits over ten minutes in `.slow.test.ts` files and run them with `--slow`.

Use the same run name from the first batch through final verification. `pok test <files> --run <name> --record` reuses unchanged passing files and preserves their verification dates. Start a new run when switching accounts or regions. Use `--force` to retest selected files when external conditions or untracked inputs change.

For a slow or expensive test, consider splitting the provider calls from the assertions with `defineObservation`, as `tests/cloudflare/workers-builds/build/timeout.observation.ts` does. Keep other tests whole. The shape lists the facts to save, so include those that a later assertion is likely to need. Never put provider text, such as log lines or credentials, in a shape's labels.

When only the assertions change and the saved facts can settle them, recheck with `pok test <files> --run <name> --replay`, plus the `--slow` or `--cost` flags of the live run. It makes no provider calls and keeps the date of the observation. Without `--replay`, a missing or outdated observation starts a live run. Get fresh live evidence when a claim needs a fact that the observation lacks, or when the provider may have changed since. An unchanged observation that settles the claim needs no final `--force` run.

Report what the assertions prove and cite the file. Add `--evidence` to print citations. Once a long batch starts, work on independent tasks and use `pok wait <name>` when you need the result.

Only one local test run can use the providers at a time. Add `--queue` to wait for the current run instead of failing, and start the command in the background. `pok wait <name>` also waits for a queued batch. A queued batch refuses to start after another run was interrupted, because the interrupted tests may still be running or may have left fixtures. Check both, then remove the file that the error names. Never remove a lock or an `.interrupted` file just to get past the error.

Blueprint authoring includes running end-to-end tests in the configured test account, including fixture writes and billable tests. Warn before incurring charges, minimise costs and respect the user's budget. Proceed without separate approval.

Tag billable tests `cost`, keep their setup inside the gate and run them with `--cost`. Isolate quota exhaustion behind explicit opt-in and check the applied quota first.
