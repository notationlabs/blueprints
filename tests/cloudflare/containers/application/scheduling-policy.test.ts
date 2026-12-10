import { afterAll, beforeAll, test } from "vitest";
import { CloudflarePermissionError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  deleteTestImage,
  expectError,
  hostedNamespace,
  pushTestImage,
  refusedCreate,
  removeCreated,
  removeWorkers,
  type TestImage,
} from "./helpers.ts";
import { applicationName } from "../helpers.ts";

let image: TestImage;

beforeAll(async () => {
  image = await pushTestImage("policy");
});
afterAll(removeCreated);
afterAll(removeWorkers);
afterAll(async () => {
  if (image) await deleteTestImage(image);
});

test("a POST with the durable_object scheduling policy is refused with 403 1000 on the test account", async () => {
  const { namespaceId } = await hostedNamespace("policy");
  const error = await refusedCreate({
    account_id: accountId,
    name: applicationName("policy"),
    scheduling_policy: "durable_object",
    durable_objects: { namespace_id: namespaceId },
    configuration: { image: image.image, instance_type: "lite" },
  });
  expectError(error, CloudflarePermissionError, {
    kind: "permission",
    code: "1000",
    status: 403,
    message:
      '{"error":"Application startup defaults are not enabled for this account"}',
  });
});
