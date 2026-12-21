# Managing test runs

## Decide what to rerun

Add `--plan` to the test command you intend to run. Add `--details` to see why the CLI would run or skip each file.

```text
pok test <files> --run <name> --plan --details
```

Planning runs no tests. If you use the shared cache, the CLI may contact the provider to identify the account. Remove `--plan` before running the batch.

| What you need | How to run the batch |
|---|---|
| Retest changes and failures | Run the batch with the original flags. The CLI can reuse passing files whose inputs are unchanged. |
| Check an intermittent failure or a change outside the repo | Add `--force-file <file>` for each file you need to run again. A unique part of the path is enough. |
| Collect fresh results for every selected file | Add `--force`. |

With `BLUEPRINTS_CACHE_URL` set, you can reuse passes from other machines and worktrees. See [which results qualify](../../test-cache/README.md#when-a-pass-is-reused) and [what happens when the cache is offline](../../test-cache/README.md#without-a-connection).

### “Method-level reuse would skip”

The CLI still runs these files. The changes appear to affect only client methods the tests didn't call last time. If a test fails, investigate whether the change caused the failure and report what you found.

## Check service coverage

`pok coverage <service-id> --evidence --run <name>` compares all test citations for the service with the named run.

| Report | Action |
|---|---|
| Unaccounted operation | Check the inventory. Define the call, explain its permanent exclusion or report it as unfinished. |
| No matching pass | Compare the citation's path, name and date with `--evidence`. Run any missing tests with the same run name. |
| Outdated pass | Finish editing the inputs listed in the report. Run `pok check` and rerun the affected files. |
| Uncited pass | Check for a missing claim or a redundant test. Cite the test only where its assertions support the claim. |
| Failed run | Fix the failures and rerun the failed files. |

Repeat the coverage check after making corrections.

## Replay an observation

For a slow or expensive test, put the API calls in a [separate module](../../tests/cloudflare/workers-builds/build/timeout.observation.ts) with `defineObservation`. Keep the [assertions in the test file](../../tests/cloudflare/workers-builds/build/timeout.slow.test.ts) so you can edit them without invalidating the saved observation.

Specify which facts to save. Use fixed labels. Never put credentials, log lines or other provider output in labels.

If you changed only the assertions and saved all the facts they need, replay the observation with the original `--slow` and `--cost` settings.

```text
pok test <files> --run <name> --replay --evidence --record
```

Replay makes no provider calls and keeps the original observation date. If `pok coverage --run` accepts the replayed result, you can cite it without another live run. If the observation has expired, lacks a fact you need or may no longer reflect the provider's behaviour, remove `--replay` and use `--force-file <file>` to collect a fresh result.

## Queue a batch

Only one local batch can call providers at a time. The [shared lock](../../test-cache/README.md#the-lock) also prevents two machines from running live tests against the same account at the same time.

Add `--queue` to the test command and start it in the background. Use `pok wait <name>` to wait for the batch to start and finish. The default wait is an hour. Set `--timeout <seconds>` if you need longer.

## Recover from interruption

1. On the machine that ran the interrupted tests, run `pok teardown`. It uses records in `~/.cache/notation-blueprints/teardown` to delete leftover resources before releasing the lock. The next live batch for that account also attempts this cleanup.
2. If cleanup fails, inspect the resources named in the error. For AWS, you can also find outstanding fixture IDs in `node_modules/.cache/blueprints/fixtures/`. Remove only resources you can attribute to the test. Verify that they are gone before using the `--forget` command from the error.
3. If a queued batch reports an interruption and there is no cleanup record, verify that the tests stopped and their resources are gone. Only then remove the `.interrupted` file named in the error.

Never delete a lock or use `pok unlock` or `--without-shared-lock` to get past a cleanup failure.
