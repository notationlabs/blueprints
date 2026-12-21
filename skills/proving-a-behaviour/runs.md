# Managing test runs

## Decide what to rerun

`pok test <files> --run <name> --plan` explains which files would run and why. Add `--details` for each file. Planning runs no tests. With shared evidence it can query the provider for account identity.

| Situation | Action |
|---|---|
| Inputs changed or a file failed | Run the batch normally. Unchanged passes can be reused. |
| External conditions changed or a failure is intermittent | Add `--force-file <file>` for each affected file. A unique part of its path works. |
| Every selected file needs a fresh observation | Add `--force`. |
| Coverage reports a stale pass | Check the named inputs and rerun the affected files before repeating `pok coverage --run <name>`. |

If the CLI reports a failure that method-level reuse would have skipped, investigate whether the change caused it and report the result.

With `BLUEPRINTS_CACHE_URL`, named runs share evidence across worktrees and machines. See [reuse conditions and expiry](../../test-cache/README.md#when-a-pass-is-reused) and [cache outages](../../test-cache/README.md#without-a-connection).

## Replay an observation

For slow or expensive calls, separate observations from assertions with [defineObservation](../../tests/cloudflare/workers-builds/build/timeout.observation.ts). Save the facts later assertions may need. Never put provider text, log lines or credentials in shape labels.

When only assertions change and the saved facts answer the question, use `pok test <files> --run <name> --replay` with the original `--slow` and `--cost` flags. Replay makes no provider calls and preserves the observation date. No final forced run is needed.

Get fresh evidence if a fact is missing or provider behaviour may have changed. Without `--replay`, a missing or outdated observation starts a live run.

## Wait for another batch

Only one local batch can use providers at a time. The [shared lock](../../test-cache/README.md#the-lock) also covers other machines testing the same account. Add `--queue` and run the command in the background. `pok wait <name>` waits for queued batches too.

## Recover from interruption

Run `pok teardown` on the machine that ran the tests. It uses the records in `~/.cache/notation-blueprints/teardown` to remove remaining resources and release locks. The next live batch on the same account also attempts recovery. AWS fixture IDs remain in `node_modules/.cache/blueprints/fixtures/` until released.

If teardown fails, remove the resources it names and verify they are gone before using the reported `--forget` command. If a queued batch reports an interruption without a record, confirm that the tests stopped and all fixtures are gone before removing the named marker.

Never remove a lock or an `.interrupted` file, or use `pok unlock` or `--without-shared-lock`, just to bypass a failure.
