import { defineTask } from "@pokit/core";
import { z } from "zod";

export const vitestTask = defineTask({
  label: "Run the tests",
  params: z.object({
    /** Test files to run, or parts of their paths. All when empty. */
    files: z.array(z.string()),
    /** Where vitest writes its JSON report. */
    reportPath: z.string(),
  }),
  exec: ({ params }) => [
    "pnpm",
    "exec",
    "vitest",
    "run",
    "--reporter=default",
    "--includeTaskLocation",
    "--reporter=json",
    `--outputFile.json=${params.reportPath}`,
    ...params.files,
  ],
});

export const vitestListTask = defineTask({
  label: "List the test files",
  params: z.object({
    /** Test files to list, or parts of their paths. All when empty. */
    files: z.array(z.string()),
    /** Where vitest writes the list as JSON. */
    reportPath: z.string(),
  }),
  exec: ({ params }) => [
    "pnpm",
    "exec",
    "vitest",
    "list",
    "--filesOnly",
    `--json=${params.reportPath}`,
    ...params.files,
  ],
});
