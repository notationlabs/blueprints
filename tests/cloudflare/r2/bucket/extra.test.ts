import { afterAll, expect, test } from "vitest";
import { bucketCall, removeBuckets } from "../helpers.ts";
import { make, read, refusal } from "./support.ts";

afterAll(removeBuckets);

test("a GET of an invalid bucket name is refused with 400 10005", async () => {
  expect(await refusal(bucketCall("GET", "AB"))).toEqual({
    status: 400,
    code: "10005",
    message: "The specified bucket name is not valid.",
  });
});
