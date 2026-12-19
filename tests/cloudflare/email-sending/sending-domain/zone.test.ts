import { expect, test } from "vitest";
import { email, failure } from "../helpers.ts";

test("the list of an unknown zone is refused as a missing permission", async () => {
  expect(
    await failure(email.listSendingDomains({ zone_id: "0".repeat(32) })),
  ).toMatchObject({
    status: 403,
    code: "10000",
    matched: { kind: "permission" },
  });
});
