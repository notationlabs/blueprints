import { afterAll, expect, test } from "vitest";
import {
  accountId,
  bytes,
  kv,
  makeNamespace,
  removeNamespaces,
  settle,
  sleep,
} from "./helpers.ts";

afterAll(removeNamespaces);

test("a new namespace takes writes within seconds of its create, and a PUT before then is refused with 404 10013 'get namespace: 'namespace not found''", async () => {
  for (let run = 0; run < 5; run++) {
    const namespace_id = await makeNamespace("value-new", false);
    const at = { account_id: accountId, namespace_id, key_name: "first" };
    const start = Date.now();
    for (;;) {
      const written = await settle(kv.putValue({ ...at, value: bytes("x") }));
      const ms = Date.now() - start;
      if (written.ok) {
        console.log(`run ${run}: the PUT succeeded after ${ms} ms`);
        break;
      }
      console.log(`run ${run}: the PUT was refused after ${ms} ms`);
      expect(written.error.status).toBe(404);
      expect(written.error.code).toBe("10013");
      expect(written.error.message).toBe(
        "get namespace: 'namespace not found'",
      );
      expect(ms).toBeLessThan(30_000);
      await sleep(500);
    }
  }
});
