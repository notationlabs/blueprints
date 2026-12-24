import { randomBytes } from "node:crypto";
import { afterAll, expect, test } from "vitest";
import { bucketCall, removeBuckets, settle, track } from "../helpers.ts";
import { post, read, refusal } from "./support.ts";

afterAll(removeBuckets);

const invalid = {
  status: 400,
  code: "10005",
  message: "The specified bucket name is not valid.",
};
const id = () => randomBytes(4).toString("hex");

test("names of 3 and 63 characters, with a leading digit or a double hyphen, are accepted", async () => {
  const names = [
    `z${id().slice(0, 2)}`,
    `bp-${id()}`.padEnd(63, "a"),
    `1${id()}`,
    `bp--${id()}`,
  ];
  for (const name of names) {
    track(name);
    await post({ name });
    expect((await read(name)).name).toBe(name);
  }
});

test("POST and PUT refuse names of 2 or 64 characters, with a leading or trailing hyphen, an uppercase letter, a dot or an underscore", async () => {
  const names = [
    "zq",
    `bp-${id()}`.padEnd(64, "a"),
    `-bp-${id()}`,
    `bp-${id()}-`,
    `Bp-${id()}`,
    `bp.${id()}`,
    `bp_${id()}`,
  ];
  for (const name of names) {
    for (const create of [
      () => post({ name }),
      () => bucketCall("PUT", name),
    ]) {
      const answer = await settle<unknown>(create());
      if (answer.ok) await bucketCall("DELETE", name);
      expect(answer.ok, name).toBe(false);
    }
    expect(await refusal(post({ name })), name).toEqual(invalid);
    expect(await refusal(bucketCall("PUT", name)), name).toEqual(invalid);
  }
});
