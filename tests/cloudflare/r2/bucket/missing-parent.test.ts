import { afterAll, expect, test } from "vitest";
import { bucketCall, bucketName, removeBuckets } from "../helpers.ts";
import { childCalls, every, refusals } from "./children.ts";
import {
  allow,
  catalog,
  cleanUp,
  make,
  makeQueue,
  removeQueues,
} from "./support.ts";

const zone = process.env.CLOUDFLARE_TEST_ZONE_NAME!;
// The calls on these names should fail. If one succeeds, this removes what it
// made.
const names: string[] = [];
afterAll(() =>
  cleanUp(
    ...names.flatMap((name) => [
      () => allow(catalog("POST", name, "/delete"), "40401"),
      () =>
        allow(
          bucketCall("DELETE", name, "/domains/custom/{domain}", {
            path: { domain: `${name}.${zone}` },
          }),
          "10006",
        ),
    ]),
    removeBuckets,
    removeQueues,
  ),
);

test("on a bucket that was never created or is deleted, child calls fail with 404 10006, notification calls with 400 10085, and catalog calls with 404 40401 or 40406", async () => {
  const queue = await makeQueue();
  const deleted = await make("gone");
  await bucketCall("DELETE", deleted);
  for (const name of [bucketName("never"), deleted]) {
    names.push(name);
    const calls = childCalls(name, queue);
    for (const group of [calls.read, calls.write, calls.remove]) {
      const expected = every(group, "404 10006");
      for (const key of Object.keys(expected)) {
        if (/notifications/i.test(key)) expected[key] = "400 10085";
      }
      expect(await refusals(group)).toEqual(expected);
    }
    expect(await refusals(calls.catalog)).toEqual({
      get: "404 40401",
      enable: "404 40406",
      disable: "404 40401",
      delete: "404 40401",
    });
  }
});
