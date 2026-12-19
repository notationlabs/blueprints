import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import { account_id, cleanUp, host, makeWorker, routing } from "../helpers.ts";

afterAll(cleanUp);

test("the host name serves the Worker over HTTPS within 8 minutes", async () => {
  const service = await makeWorker("serving");
  const hostname = host("serving");
  await routing.putCustomDomain({ account_id, hostname, service });
  // Wait first: a resolver that is asked too early caches the missing name.
  const deadline = Date.now() + 480_000;
  let body: string | undefined;
  while (body !== service && Date.now() < deadline) {
    await sleep(15_000);
    body = await fetch(`https://${hostname}/`)
      .then((response) => response.text())
      .catch(() => undefined);
  }
  expect(body).toBe(service);
});
