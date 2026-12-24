import { afterAll, expect, test } from "vitest";
import { bucketCall, bucketName, removeBuckets, track } from "../helpers.ts";
import { make, post, read, refusal, wait } from "./support.ts";

afterAll(removeBuckets);

test("each location hint, also in uppercase, gives a bucket whose location is the hint in uppercase", async () => {
  for (const hint of ["apac", "eeur", "enam", "weur", "wnam", "oc", "WNAM"]) {
    const name = await make("hint", { locationHint: hint });
    expect((await read(name)).location).toBe(hint.toUpperCase());
  }
});

test("an unknown or empty location hint is refused with 400 10044 and creates nothing", async () => {
  for (const hint of ["mars", ""]) {
    const name = track(bucketName("badhint"));
    expect(await refusal(post({ name, locationHint: hint }))).toEqual({
      status: 400,
      code: "10044",
      message: `The region name '${hint}' is not valid. Must be one of: wnam, enam, weur, eeur, apac, oc, auto`,
    });
    expect((await refusal(bucketCall("GET", name))).code).toBe("10006");
  }
});

test("a deleted name created again with another location hint takes the new hint", async () => {
  const hinted = await make("rehint", { locationHint: "apac" });
  const unhinted = await make("rehint");
  const automatic = (await read(unhinted)).location;
  const other = automatic === "ENAM" ? "apac" : "enam";
  await bucketCall("DELETE", hinted);
  await bucketCall("DELETE", unhinted);
  await wait(65);
  await post({ name: hinted, locationHint: "weur" });
  await post({ name: unhinted, locationHint: other });
  expect((await read(hinted)).location).toBe("WEUR");
  expect((await read(unhinted)).location).toBe(other.toUpperCase());
});
