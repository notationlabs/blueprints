import { expect, test } from "vitest";
import type { PutWorkflowInput } from "../../../../blueprints/cloudflare/workflows.ts";
import { invalid, workflows } from "../helpers.ts";
import { create, current } from "../fixtures.ts";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Expects both retention settings to store each duration as its milliseconds. */
async function expectStored(durations: [string | number, number][]) {
  const { at, input } = await create();
  for (const [duration, milliseconds] of durations) {
    const { version_id } = await workflows.putWorkflow({
      ...input,
      default_retention: {
        success_retention: duration,
        error_retention: duration,
      },
    } as PutWorkflowInput);
    expect(
      (await current(at, version_id)).default_retention,
      JSON.stringify(duration),
    ).toEqual({
      success_retention: milliseconds,
      error_retention: milliseconds,
    });
  }
}

test("retention understands lowercase units from second to year, singular or plural", async () => {
  await expectStored([
    ["1 second", SECOND],
    ["2 seconds", 2 * SECOND],
    ["1 minute", MINUTE],
    ["2 minutes", 2 * MINUTE],
    ["1 hour", HOUR],
    ["2 hours", 2 * HOUR],
    ["1 day", DAY],
    ["2 days", 2 * DAY],
    ["1 week", 7 * DAY],
    ["2 weeks", 14 * DAY],
    ["1 month", 30 * DAY],
    ["0.5 months", 15 * DAY],
    // A whole year is over the 30-day limit.
    ["0.01 year", 3.6525 * DAY],
    ["0.02 years", 7.305 * DAY],
    ["1 hours", HOUR],
    ["2 hour", 2 * HOUR],
  ]);
});

test("retention accepts any JavaScript number and several spaces before the unit", async () => {
  await expectStored([
    ["1.5 hours", 1.5 * HOUR],
    [".5 minutes", 30 * SECOND],
    ["+5 seconds", 5 * SECOND],
    ["1e1 seconds", 10 * SECOND],
    ["0x10 seconds", 16 * SECOND],
    ["10   minutes", 10 * MINUTE],
  ]);
});

test("retention reads a number with an unknown unit or no unit as milliseconds", async () => {
  await expectStored([
    ["1 HOUR", 1],
    ["5 Minutes", 5],
    ["10 h", 10],
    ["30 min", 30],
    ["5 mins", 5],
    ["20 ms", 20],
    ["20 milliseconds", 20],
    ["7 fortnights", 7],
    ["5000", 5000],
    ["2592000000 h", 30 * DAY],
  ]);
});

test("retention drops fractions of a millisecond, so less than 1 ms is stored as 0", async () => {
  await expectStored([
    [1.9, 1],
    ["1.9 h", 1],
    ["0.0019 seconds", 1],
    [0.5, 0],
    ["0.5 h", 0],
  ]);
});

test("each retention setting refuses malformed durations and durations over 30 days", async () => {
  const { at, input, result } = await create();
  for (const setting of ["success_retention", "error_retention"]) {
    for (const duration of [
      "1hour",
      "10h",
      " 1 hour",
      "1 hour ",
      "1\thour",
      "1 hour 30 minutes",
      "hour",
      "one hour",
      "P1D",
      "",
      "-1 hours",
      "30.5 days",
      "1 year",
      "2592000001 h",
      30 * DAY + 1,
    ]) {
      await invalid(
        workflows.putWorkflow({
          ...input,
          default_retention: { [setting]: duration },
        } as never),
      );
    }
  }
  expect((await workflows.listVersions(at)).result.map((v) => v.id)).toEqual([
    result.version_id,
  ]);
});

test("retention accepts spaces around a number without a unit, digits as a unit, and a fraction over 30 days", async () => {
  await expectStored([
    [" 5000 ", 5000],
    ["10 5", 10],
    ["10 h_2", 10],
    [30 * DAY + 0.5, 30 * DAY],
  ]);
});

test("each retention setting refuses zero, negative and infinite numbers and a unit with other letters than ASCII", async () => {
  const { at, input, result } = await create();
  for (const setting of ["success_retention", "error_retention"])
    for (const duration of [
      0,
      "0",
      "0 hours",
      "0 h",
      -1,
      "-5",
      "-5 h",
      "Infinity hours",
      "10 é",
    ])
      await invalid(
        workflows.putWorkflow({
          ...input,
          default_retention: { [setting]: duration },
        } as never),
      );
  expect((await workflows.listVersions(at)).result.map((v) => v.id)).toEqual([
    result.version_id,
  ]);
});

test("retention settings with the same milliseconds reuse the version and going back to earlier settings creates one", async () => {
  const { input } = await create();
  const put = async (success_retention: string | number) =>
    (
      await workflows.putWorkflow({
        ...input,
        default_retention: { success_retention },
      } as PutWorkflowInput)
    ).version_id;
  const first = await put("1 hour");
  for (const same of [HOUR, "60 minutes", "3600000 h"])
    expect(await put(same)).toBe(first);
  const second = await put("2 hours");
  const third = await put("1 hour");
  expect(new Set([first, second, third]).size).toBe(3);
});
