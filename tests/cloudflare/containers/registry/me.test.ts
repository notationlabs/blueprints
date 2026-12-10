import { afterAll, expect, test } from "vitest";
import {
  deleteTestImage,
  manifestStatus,
  pushTestImage,
  registryCredentials,
  REGISTRY,
  type TestImage,
  uploadStatus,
} from "../image.ts";
import { accountId, containers } from "./helpers.ts";

// GET /me reads the account and changes nothing. The pushes go to `bp-`
// repositories, which the guard allows, and the image is deleted after.

const pushed: TestImage[] = [];
afterAll(async () => {
  for (const image of pushed) await deleteTestImage(image);
});

test("a GET of /me answers the account's ID as external_account_id, 32 hex digits, as the credentials POST answers it", async () => {
  const me = await containers.getContainerAccount({ account_id: accountId });
  expect(Object.keys(me).sort()).toEqual(
    [
      "defaults",
      "external_account_id",
      "legacy_identity",
      "limits",
      "locations",
    ].sort(),
  );
  expect(me.external_account_id).toMatch(/^[0-9a-f]{32}$/);
  expect(me.external_account_id).toBe(accountId);
  expect(typeof me.legacy_identity).toBe("string");
  expect(Array.isArray(me.locations)).toBe(true);
  const credentials = await registryCredentials(["pull"]);
  expect(credentials.account_id).toBe(me.external_account_id);
});

test("an image pushes to registry.cloudflare.com under external_account_id, and a push under another account's ID is refused with 401", async () => {
  const { external_account_id } = await containers.getContainerAccount({
    account_id: accountId,
  });
  const image = await pushTestImage("me", external_account_id);
  pushed.push(image);
  expect(image.image).toBe(
    `${REGISTRY}/${external_account_id}/${image.repository.split("/")[1]}@${image.digest}`,
  );
  expect(await manifestStatus(image)).toBe(200);
  // An ID in the format of an account's that no account has.
  const other = "0".repeat(32);
  const status = await uploadStatus(`${other}/bp-me-other`);
  expect(status).toBe(401);
});
