import { afterAll, beforeAll, expect, test } from "vitest";
import {
  accountId,
  containers,
  createApplication,
  deleteTestImage,
  getApplication,
  pushTestImage,
  removeCreated,
  type TestImage,
} from "./helpers.ts";

let image: TestImage;
beforeAll(async () => {
  image = await pushTestImage("account-id");
});
afterAll(removeCreated);
afterAll(async () => {
  if (image) await deleteTestImage(image);
});

test("the POST, the GET, the list and the PATCH of an application answer its account_id", async () => {
  const created = await createApplication("account-id", image.image);
  const listed = await containers.listApplications({
    account_id: accountId,
    name: created.name,
  });
  const patched = await containers.modifyApplication({
    account_id: accountId,
    application_id: created.id,
    max_instances: 1,
  });
  expect(created).toHaveProperty("account_id", accountId);
  expect(await getApplication(created.id)).toHaveProperty(
    "account_id",
    accountId,
  );
  expect(listed.result).toEqual([
    expect.objectContaining({ id: created.id, account_id: accountId }),
  ]);
  expect(patched).toHaveProperty("account_id", accountId);
});
