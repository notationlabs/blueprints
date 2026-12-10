import { afterAll, beforeAll, expect, test } from "vitest";
import {
  accountId,
  containers,
  deleteTestImage,
  found,
  hostedNamespace,
  pushTestImage,
  recordCreated,
  removeCreated,
  removeWorkers,
  settle,
  type TestImage,
} from "./helpers.ts";
import { applicationName } from "../helpers.ts";
import { setTimeout as sleep } from "node:timers/promises";

let image: TestImage;

beforeAll(async () => {
  image = await pushTestImage("read-lag");
});
afterAll(removeCreated);
afterAll(removeWorkers);
afterAll(async () => {
  if (image) await deleteTestImage(image);
});

// The lags are measured over several applications, each on a new namespace.
test("a POST on a new namespace succeeds within seconds of the version that creates it, and the GET finds the application within seconds of the POST", async () => {
  const lags: { refusals: number; createMs: number; readMs: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const { namespaceId } = await hostedNamespace("read-lag");
    const started = Date.now();
    let refusals = 0;
    let id: string | undefined;
    while (!id) {
      const attempt = await settle(
        containers.createApplication({
          account_id: accountId,
          name: applicationName("read-lag"),
          scheduling_policy: "default",
          instances: 0,
          max_instances: 0,
          durable_objects: { namespace_id: namespaceId },
          configuration: { image: image.image },
        }),
      );
      if (attempt.ok) {
        id = attempt.body.id;
        recordCreated(id);
        break;
      }
      expect(attempt.error.code).toBe("1606");
      refusals++;
      expect(Date.now() - started).toBeLessThan(90_000);
      await sleep(5000);
    }
    const createMs = Date.now() - started;
    lags.push({ refusals, createMs, readMs: await found(id) });
  }
  console.log(JSON.stringify(lags));
  for (const lag of lags) expect(lag.readMs).toBeLessThan(10_000);
});
