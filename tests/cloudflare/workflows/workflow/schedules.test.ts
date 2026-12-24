import { expect, test } from "vitest";
import { CloudflareError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  billable,
  expectError,
  failure,
  invalid,
  workflows,
} from "../helpers.ts";
import { create } from "../fixtures.ts";

// Half a year ahead, so that no schedule fires while a test runs.
const month = ((new Date().getUTCMonth() + 5) % 12) + 1;
const monthName = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ")[
  month - 1
];

async function scheduled() {
  const { at, input } = await create();
  const put = (crons: string[]) =>
    workflows.putWorkflow({
      ...input,
      schedules: crons.map((cron) => ({ cron })),
    });
  const read = async () => {
    const detail = await workflows.getWorkflow(at);
    const list = await workflows.listWorkflows({
      ...account,
      search: at.workflow_name,
    });
    expect(list.result).toEqual([detail]);
    return detail.schedules!.map(({ cron, next_instance }) => {
      expect(next_instance.startsWith(cron + "-")).toBe(true);
      return { cron, next: Number(next_instance.slice(cron.length + 1)) };
    });
  };
  return { put, read };
}

test(
  "equivalent cron expressions are separate schedules and are returned exactly as sent",
  billable,
  async () => {
    const { put, read } = await scheduled();
    const equivalent = [
      `1 2 10 ${month} *`,
      `1  2 10 ${month} *`,
      `1\t2 10 ${month} *`,
      `01 02 10 ${month} *`,
      `1,1 2 10 ${month} *`,
      `1 2 10 ${monthName} *`,
      `1 2 10 ${monthName.toLowerCase()} *`,
    ];
    await put(equivalent);
    const stored = await read();
    expect(stored.map((s) => s.cron).sort()).toEqual([...equivalent].sort());
    expect(new Set(stored.map((s) => s.next)).size).toBe(1);
    for (const cron of [` 1 2 10 ${month} *`, `1 2 10 ${month} * `])
      await invalid(put([cron]));
    expect(await read()).toEqual(stored);
  },
);

test(
  "schedules are returned in the order of their text and sending them in another order reuses the version",
  billable,
  async () => {
    const { put, read } = await scheduled();
    // This order differs from the order of the minutes and of the next runs.
    const sorted = [
      `10 4 2 ${month} *`,
      `30 1 20 ${month} *`,
      `5 9 11 ${month} *`,
      `7 3 25 ${month} *`,
    ];
    const [a, b, c, d] = sorted;
    const versions = new Set<string>();
    for (const sent of [
      [b, c, d, a],
      [d, c, b, a],
      [c, a, d, b],
    ]) {
      versions.add((await put(sent)).version_id);
      const stored = await read();
      expect(stored.map((s) => s.cron)).toEqual(sorted);
      const next = stored.map((s) => s.next);
      expect(next).not.toEqual([...next].sort((x, y) => x - y));
    }
    expect(versions.size).toBe(1);
  },
);

test(
  "cron days of the week run from 1 for Sunday to 7 for Saturday and 0 and 8 are refused",
  billable,
  async () => {
    const { put, read } = await scheduled();
    const names = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    for (const days of [names.map((_, index) => String(index + 1)), names]) {
      await put(days.map((day) => `1 2 * ${month} ${day}`));
      const stored = await read();
      expect(
        Object.fromEntries(
          stored.map((s) => [
            s.cron.split(" ")[4],
            new Date(s.next).getUTCDay(),
          ]),
        ),
      ).toEqual(Object.fromEntries(days.map((day, index) => [day, index])));
    }
    const before = await read();
    for (const day of ["0", "8", "0-5"])
      await invalid(put([`1 2 * ${month} ${day}`]));
    expect(await read()).toEqual(before);
  },
);

test(
  "a cron expression with a tab at its start or end is refused and one with a line break produces an internal error",
  billable,
  async () => {
    const { put, read } = await scheduled();
    await put([`1 2 10 ${month} *`]);
    const before = await read();
    for (const cron of [`\t1 2 10 ${month} *`, `1 2 10 ${month} *\t`])
      await invalid(put([cron]));
    for (const cron of [
      `1\n2 10 ${month} *`,
      `1 2 10 ${month} *\n`,
      `1\r2 10 ${month} *`,
    ])
      expectError(await failure(put([cron])), CloudflareError, {
        status: 500,
        code: "10001",
        message: "workflows.api.error.internal_server",
      });
    expect(await read()).toEqual(before);
  },
);

test(
  "schedules are returned in the byte order of their text, with upper case before lower case",
  billable,
  async () => {
    const { put, read } = await scheduled();
    // A dictionary order would put the lower-case name first.
    const sorted = [
      `*/7 2 10 ${month} *`,
      `1 2 10 ${month} *`,
      `1 2 10 ${monthName} *`,
      `1 2 10 ${monthName.toLowerCase()} *`,
    ];
    await put([...sorted].reverse());
    expect((await read()).map((s) => s.cron)).toEqual(sorted);
  },
);
