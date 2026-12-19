import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { cacheClient } from "../lib/files/cache-client.ts";
import { sharedLock } from "../lib/files/shared-lock.ts";
import { withTestLock } from "../lib/files/test-run.ts";
import {
  type Batch,
  endedBatches,
  removeRecord,
  startRecord,
} from "../lib/teardown/records.ts";
import { forget, isRecoverable, recover } from "../lib/teardown/recover.ts";

export const command = defineCommand({
  label: "Remove what interrupted tests left on the providers",
  context: {
    forget: {
      from: "flag",
      schema: z.array(z.uuid()).default([]),
      description:
        "Don't clean up after the test run with this ID, from the error of a teardown. Verify first that its resources are gone",
    },
  },
  run: async (r, { context }) => {
    await withTestLock(
      async (tests) => {
        const batches = endedBatches();
        for (const id of context.forget)
          if (!batches.some((batch) => batch.id === id))
            throw new Error(`No ended test run has the ID ${id}`);
        if (!batches.length) {
          r.reporter.success("No test run left anything to remove");
          return;
        }
        const client = cacheClient();
        const warn = (message: string) => r.reporter.warn(message);
        const failures: { batch: Batch; message: string }[] = [];
        // Lets the next teardown take over if this one is stopped.
        const record = startRecord(tests.id);
        for (const batch of batches) {
          // No other machine can test during the teardown. The lock of a batch
          // of this machine is taken over, and released at the end.
          const lock = client && sharedLock(client, warn);
          record.locking(batch.accounts);
          try {
            await lock?.acquire(batch.accounts);
            if (context.forget.includes(batch.id)) forget(batch);
            else
              await recover(batch, tests, (message) =>
                r.reporter.info(message),
              );
          } catch (error) {
            failures.push({ batch, message: (error as Error).message });
          } finally {
            await lock?.release(tests.unsettled);
            tests.unsettled = false;
          }
        }
        removeRecord(record.batch);
        if (failures.length) {
          tests.unsettled = true;
          tests.id = failures[0]!.batch.lock;
          throw new Error(failures.map(({ message }) => message).join("\n"));
        }
        r.reporter.success("The tests left nothing on the providers");
      },
      { isRecoverable },
    );
  },
});
