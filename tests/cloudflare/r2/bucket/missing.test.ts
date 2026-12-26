import { expect, test } from "vitest";
import { bucketCall, bucketName } from "../helpers.ts";
import { refusal, setClass } from "./support.ts";

test("GET, PATCH and DELETE of a bucket that doesn't exist are refused with 404 10006", async () => {
  const name = bucketName("none");
  for (const call of [
    () => bucketCall("GET", name),
    () => setClass(name, "Standard"),
    () => bucketCall("DELETE", name),
  ]) {
    expect(await refusal(call())).toEqual({
      status: 404,
      code: "10006",
      message: "The specified bucket does not exist.",
    });
  }
});
