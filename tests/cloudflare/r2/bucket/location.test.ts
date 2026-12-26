import { afterAll, expect, test } from "vitest";
import { bucketCall, bucketName, removeBuckets, track } from "../helpers.ts";
import { make, post, read, refusal } from "./support.ts";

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
