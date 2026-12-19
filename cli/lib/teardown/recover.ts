import type { Accounts, Provider } from "../files/account.ts";
import { clearInterrupted, type LiveTests } from "../files/test-run.ts";
import { type Batch, endedBatches, removeRecord } from "./records.ts";
import { tearDown } from "./teardown.ts";

/** Whether a teardown can clean up after the owner of a local test lock. */
export const isRecoverable = (lock: string) =>
  endedBatches().some((batch) => batch.lock === lock);

/** The ended batches that may have left something in one of the accounts. */
export const batchesOf = (accounts: Accounts) =>
  endedBatches().filter((batch) =>
    (Object.keys(accounts) as Provider[]).some(
      (provider) => batch.accounts[provider] === accounts[provider],
    ),
  );

/**
 * Cleans up after an ended batch. Throws when something may be left, in which
 * case `tests` stays unsettled in the name of that batch.
 */
export async function recover(
  batch: Batch,
  tests: LiveTests,
  info: (message: string) => void,
) {
  const { id } = tests;
  tests.id = batch.lock;
  tests.unsettled = true;
  info(
    `Cleaning up after the test run of ${new Date(batch.started).toISOString()} in ${batch.cwd}`,
  );
  const left = await tearDown(batch, { info });
  if (left.length) throw new Error(leftMessage(batch, left));
  forget(batch);
  tests.id = id;
  tests.unsettled = false;
}

/** Removes the record of a batch, and the local mark of its interruption. */
export function forget(batch: Batch) {
  removeRecord(batch);
  clearInterrupted(batch.lock);
}

export const leftMessage = ({ id }: Batch, left: string[]) =>
  `The tests may have left these resources on the provider:\n${left.map((l) => "  " + l).join("\n")}\nRun pok teardown to try again. If you removed them yourself, run: pok teardown --forget ${id}`;
