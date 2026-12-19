import { defineCommand } from "@pokit/core";
import { z } from "zod";
import type { Provider } from "../lib/files/account.ts";
import { cacheClient } from "../lib/files/cache-client.ts";
import { sharedLock } from "../lib/files/shared-lock.ts";
import { clearInterrupted, withTestLock } from "../lib/files/test-run.ts";
import {
  endedBatches,
  removeRecord,
  startRecord,
} from "../lib/teardown/records.ts";
import { isRecoverable, recover } from "../lib/teardown/recover.ts";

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
        const lock =
          client && sharedLock(client, (message) => r.reporter.warn(message));
        const providers = new Set(
          batches.flatMap(
            ({ accounts }) => Object.keys(accounts) as Provider[],
          ),
        );
        const failures: string[] = [];
        // Lets the next teardown take over if this one is stopped.
        const record = startRecord(tests.id);
        try {
          // No other machine can test during the teardown. The lock of a crashed
          // run of this machine is taken over, and released at the end.
          record.locking([...providers]);
          await lock?.acquire(providers);
          tests.unsettled = true;
          for (const batch of batches) {
            if (context.forget.includes(batch.id)) {
              removeRecord(batch);
              clearInterrupted(batch.lock);
              continue;
            }
            await recover(batch, (message) => r.reporter.info(message)).catch(
              (error: Error) => {
                failures.push(error.message);
                tests.id = batch.lock;
              },
            );
          }
          tests.unsettled = failures.length > 0;
        } finally {
          await lock?.release(tests.unsettled);
          removeRecord(record.batch);
        }
        if (failures.length) throw new Error(failures.join("\n"));
        r.reporter.success("The tests left nothing on the providers");
      },
      { isRecoverable },
    );
  },
});
