# Evidence cache

Shares the results of `pok test --run` between worktrees and machines. A test file that passed in one of them doesn't have to call the provider again in the others. It also has a lock, so that two machines don't run live tests against the same provider account at once.

It is a [Notation](https://notation.dev) app with a Cloudflare Worker and two Durable Object classes. `EvidenceStore` has an instance for each account, region and test setup. `AccountLock` has an instance for each provider account.

## When a pass is reused

A batch reuses a pass from the cache when all of these are the same as when the file passed:

- **The code.** The fingerprint covers the test file, what it imports, the config and the lockfile.
- **The account and region.** Before a batch, the CLI asks AWS STS for the account, or checks the token of `CLOUDFLARE_ACCOUNT_ID`. If that fails, the tests of that provider don't use the cache. The evidence of a test that calls both providers, such as one of a CloudFront alias, depends on both accounts.
- **The test setup.** This is the test zones and the other variables in `cli/lib/files/account.ts`.

A pass expires 365 days after the provider was observed (`LIFETIME_MS` in `shared/protocol.ts`). This also applies to the evidence that a run keeps on disk.

A failure cancels every older pass of the same test file in the same account and region, including passes of other versions of the code. Before each batch, the CLI also asks for failures of the files that its own run could reuse. `pok coverage --run` reads only the run on disk, so run `pok test --run` first.

## The lock

Every `pok test` that has live tests to run first locks the accounts that its selected files use, in all regions. It takes them in one step and in the same order on every machine, so that two machines can't wait for each other. This includes batches without `--run`. A batch that reuses all of its files needs no lock, and neither does `--replay`.

If another machine has the lock, the batch fails and names that machine. With `--queue`, it waits. Once it has the lock, it looks for evidence again, as the other machine may have just shared some.

The lock doesn't expire, because a machine that lost its connection can still be running tests. If a batch is interrupted, its lock stays:

- On the same machine, `pok teardown` removes what the tests left on the provider, then releases the lock. The next batch that uses the account does the same before it runs. If something can't be removed, the lock stays and the error names what is left.
- Other machines have no record of what the tests made, so run `pok teardown` on the machine that the error names. If that machine is lost, a person has to verify that the tests stopped and their fixtures are gone. They can then release the lock with the `pok unlock` command that the error shows.

If the cache can't be reached, live tests don't start, as another machine may be testing. If you know that no other machine is, add `--without-shared-lock`.

## Without a connection

Batches that need no lock still work, and so do live tests with `--without-shared-lock`. A batch that can't read the evidence in the cache warns, and reuses only the evidence of its own run. Until the machine is online again, it can't see failures from other machines.

Results that can't be sent wait in `~/.cache/notation-blueprints/outbox`, outside the worktree. The next `pok test --run` on the machine sends them before it reads the cache. Results are sent with their age and not a time of day, so the clocks of the machines can differ.

A pass is shared only if the CLI confirmed the same account before and after the batch. A failure is shared for each account that it confirmed, before or after.

## What is uploaded

| Field           | Content                                                                                     |
| :-------------- | :------------------------------------------------------------------------------------------ |
| `scope`         | A SHA-256 hash of the account, region and test setup                                        |
| `path`          | The path of the test file                                                                   |
| `fingerprint`   | A SHA-256 hash of the code                                                                  |
| `status`, `age` | Whether the file passed, and how long ago                                                   |
| `tests`         | The titles of the tests that passed, as written in the source, and their `verifiedAt` dates |

The lock uses a SHA-256 hash of the account, the host name of the machine and random IDs.

Saved observations, error messages and provider responses stay on the machine. The Worker refuses a request that has any other field.

## Set up a machine

Add both variables to the `.env` file of each worktree:

```sh
BLUEPRINTS_EVIDENCE_URL=https://<the Worker's workers.dev URL>
BLUEPRINTS_EVIDENCE_TOKEN=<the token>
```

The token is in 1Password, in the field `BLUEPRINTS_CACHE_TOKEN` of the item `Blueprints Infra`, in the vault `secrets-notation-testing`. `pok test` doesn't read it from there, since every run would then ask for approval.

Anyone with the token can read and add evidence, and release locks. Without these variables, `pok test` uses neither the cache nor the shared lock, so set them on every machine that tests.

## Develop and deploy

The app has its own lockfile. If it shared the lockfile of the repo, a change to the app's dependencies would change the fingerprint of every test.

```sh
cd evidence-cache
pnpm install
pnpm typecheck
pnpm test       # compiles the app and runs its Worker locally
```

Notation reads both of the app's tokens from 1Password during `plan` and `deploy`. They are in the item `Blueprints Infra` of the vault `secrets-notation-testing`:

| Field                          | Used by                                     |
| ------------------------------ | ------------------------------------------- |
| `BLUEPRINTS_CACHE_TOKEN`       | `pok test` and the Worker                   |
| `BLUEPRINTS_CACHE_STATE_TOKEN` | Notation, to read and write the app's state |

To deploy a change, sign in to the [1Password CLI](https://developer.1password.com/docs/cli/get-started/), set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in the shell, then run `pnpm run deploy`. 1Password asks you to approve the access.

To find the Worker's URL, run `pnpm exec notation dashboard` and look up the outputs of `worker:api`.

Don't delete the state token. Without it, the app can't be updated.
