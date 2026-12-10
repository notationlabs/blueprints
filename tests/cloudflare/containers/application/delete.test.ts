import { afterAll, beforeAll, expect, test } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  containers,
  createApplication,
  deleteTestImage,
  expectError,
  failure,
  pushTestImage,
  removeCreated,
  type TestImage,
} from "./helpers.ts";

let image: TestImage;

beforeAll(async () => {
  image = await pushTestImage("delete");
});
afterAll(removeCreated);
afterAll(async () => {
  if (image) await deleteTestImage(image);
});

test("a DELETE answers a message, the GET is refused with 404 1609 at once, and the name can be used again at once", async () => {
  const made = await createApplication("delete", image.image);
  const input = { account_id: accountId, application_id: made.id };
  const answer = await containers.deleteApplication(input);
  expect(answer).toEqual({
    message: `Application ${made.id} has been deleted. It might take a while for all the app instances to completely shutdown.`,
  });
  expectError(
    await failure(containers.getApplication(input)),
    CloudflareNotFoundError,
    { kind: "not found", code: "1609", status: 404 },
  );
  const listed = await containers.listApplications({
    account_id: accountId,
    name: made.name,
  });
  expect(listed.result).toEqual([]);
  expectError(
    await failure(containers.deleteApplication(input)),
    CloudflareNotFoundError,
    { kind: "not found", code: "1609", status: 404 },
  );
  const again = await createApplication("delete", image.image, {
    name: made.name,
  });
  expect(again.name).toBe(made.name);
  expect(again.id).not.toBe(made.id);
});
