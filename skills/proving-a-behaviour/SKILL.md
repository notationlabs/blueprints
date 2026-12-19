---
name: proving-a-behaviour
description: Prove a blueprint claim with a live provider test.
---

Use the generated client in `tests/<id>/<behaviour>.test.ts`. Use `as never` for deliberately invalid inputs. For unmodelled calls or raw responses use the AWS SDK or Cloudflare transport `call`. The generated Cloudflare client exposes `result` and sometimes `result_info`.

Check errors with `expectError(await failure(call), Class, entry)` using `expectError` from `tests/helpers.ts`. Expect the provider base error for unknown or unmatched responses and distinguish ambiguous matches with `matchError`. Separate account restrictions from invalid inputs.

For new AWS services, use `fixtures()` from the scaffolded helper. Unreleased fixture IDs stay in `node_modules/.cache/blueprints/fixtures/`. Own each fixture and register cleanup as soon as it exists, including unexpected successes. Bound polling, attempt all cleanups and check for leftovers. Create any required Organizations policy inside the test, attach only to the test account, then detach and delete it. Leave existing policies untouched.

Identify which API calls will take longest to verify, including waits for downstream effects, and start those tests first so you can work on other tasks while they run.

Test uncertain behaviour early when the outcome affects other tests. Batch independent files in one `pok test` run. A failed file yields no citations, so isolate rare cases and waits over ten minutes in `.slow.test.ts` files and run them with `--slow`.

Use the same run name from the first batch through final verification. `pok test <files> --run <name> --record` reuses unchanged passing files and preserves their verification dates. A pass is reused for up to a year, and only in the same account, region and test setup.

When `BLUEPRINTS_EVIDENCE_URL` is set, `--run` also reuses passes from other worktrees and machines, and shares its own results with them. If a file fails in any of them, its older passes are no longer reused. Failures without `--run` aren't shared. If the cache can't be read, the batch warns and uses the evidence of its own run. `--replay` doesn't use the cache. See `evidence-cache/README.md`.

Before a long batch, add `--plan` to the command to see which files would run and why, without running or changing anything. With the shared cache, it only asks the provider which account the credentials are of. Add `--details` to explain each file. A change to shared test helpers or a generated client can rerun a whole service, so finish review fixes and offline checks first. Start reviews while the batch runs instead of waiting for it.

Don't edit the tests, their helpers or the blueprints they use while a batch runs. A file whose inputs change during the batch gives no citations and has to run again. `pok coverage --run <name>` also fails for passes that are out of date with the current code, and names what changed.

To run a single file again, such as after external conditions changed or to repeat an intermittent test, use `pok test --run <name> --force-file <file>`. Other files keep their evidence. Give the path or a unique part of it, and repeat the flag for more files. `--force` retests every selected file.

The output also says how many files method-level reuse would skip, because they called none of the client methods that changed. This is a trial, so those files still run. If it warns that such a file failed, find out whether the code change caused the failure, and report it.

For a slow or expensive test, consider splitting the provider calls from the assertions with `defineObservation`, as `tests/cloudflare/workers-builds/build/timeout.observation.ts` does. Keep other tests whole. The shape lists the facts to save, so include those that a later assertion is likely to need. Never put provider text, such as log lines or credentials, in a shape's labels.

When only the assertions change and the saved facts can settle them, recheck with `pok test <files> --run <name> --replay`, plus the `--slow` or `--cost` flags of the live run. It makes no provider calls and keeps the date of the observation. Without `--replay`, a missing or outdated observation starts a live run. Get fresh live evidence when a claim needs a fact that the observation lacks, or when the provider may have changed since. An unchanged observation that settles the claim needs no final `--force` run.

Report what the assertions prove and cite the file. Add `--evidence` to print citations. Once a long batch starts, work on independent tasks and use `pok wait <name>` when you need the result.

Only one local test run can use the providers at a time. With the shared cache, this also applies to machines that test the same account. Add `--queue` to wait for the current run instead of failing, and start the command in the background. `pok wait <name>` also waits for a queued batch. While live tests run, each call that makes a resource is recorded in `~/.cache/notation-blueprints/teardown`, with the resource's identifiers and no secrets. If a batch is interrupted, run `pok teardown`. It removes the recorded resources that are left and releases the locks. The next batch that uses the same account also does this before it runs. If `pok teardown` can't remove something, it names it. Remove it yourself, verify that it is gone, then use the `--forget` command that the error shows. A queued batch refuses to start after an interrupted run that has no record. Check that its tests stopped and its fixtures are gone, then remove the file that the error names. Never remove a lock or an `.interrupted` file, or use `pok unlock` or `--without-shared-lock`, just to get past the error.

Blueprint authoring includes running end-to-end tests in the configured test account, including fixture writes and billable tests. Warn before incurring charges, minimise costs and respect the user's budget. Proceed without separate approval.

Tag billable tests `cost`, keep their setup inside the gate and run them with `--cost`. Isolate quota exhaustion behind explicit opt-in and check the applied quota first.
