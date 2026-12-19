import type { Provider } from "../files/account.ts";
import { clearInterrupted } from "../files/test-run.ts";
import { type Batch, endedBatches, removeRecord } from "./records.ts";
import { tearDown } from "./teardown.ts";

/** Whether a teardown can clean up after the owner of a local test lock. */
export const isRecoverable = (lock: string) =>
  endedBatches().some((batch) => batch.lock === lock);

/** The crashed batches that tested one of the providers. */
export const crashedBatches = (providers: Provider[]) =>
  endedBatches().filter(
    ({ finished, accounts }) =>
      !finished && providers.some((provider) => provider in accounts),
  );

/**
 * Tears a batch down, then removes its record and the local mark of its
 * interruption. Throws when something may be left.
 */
export async function recover(batch: Batch, info: (message: string) => void) {
  info(
    `Cleaning up after the test run of ${new Date(batch.started).toISOString()} in ${batch.cwd}`,
  );
  const left = await tearDown(batch, { info });
  if (left.length) throw new Error(leftMessage(batch, left));
  removeRecord(batch);
  clearInterrupted(batch.lock);
}

export const leftMessage = ({ id }: Batch, left: string[]) =>
  `The tests may have left these resources on the provider:\n${left.map((l) => "  " + l).join("\n")}\nRun pok teardown to try again. If you removed them yourself, run: pok teardown --forget ${id}`;
