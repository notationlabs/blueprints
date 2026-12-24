import { afterAll, describe, expect, test } from "vitest";
import {
  bucketCall,
  deleteObjects,
  makeBucket,
  putObject,
  removeBuckets,
} from "../helpers.ts";
import { pause } from "../rules-helpers.ts";

const origin = "https://a.example.com";
const preflight = {
  method: "OPTIONS",
  headers: {
    Origin: origin,
    "Access-Control-Request-Method": "PUT",
    "Access-Control-Request-Headers": "x-a",
  },
};
const get = { headers: { Origin: origin } };

describe("CORS on a public object", () => {
  let name: string | undefined;
  afterAll(async () => {
    if (name) await deleteObjects(name, ["public.txt"]);
    await removeBuckets();
  });

  test("responses follow the policy after it is set, narrowed and deleted", async () => {
    name = await makeBucket("cors-effect");
    await putObject(name, "public.txt");
    await bucketCall("PUT", name, "/cors", {
      body: {
        rules: [
          {
            allowed: {
              methods: ["GET", "PUT"],
              origins: [origin],
              headers: ["x-a"],
            },
            exposeHeaders: ["ETag"],
            maxAgeSeconds: 600,
          },
        ],
      },
    });
    const managed = await bucketCall<{ domain: string }>(
      "PUT",
      name,
      "/domains/managed",
      { body: { enabled: true } },
    );
    const url = `https://${managed.result.domain}/public.txt`;
    const request = async (init: RequestInit) => {
      const response = await fetch(url, init);
      await response.arrayBuffer();
      return {
        status: response.status,
        ...Object.fromEntries(
          [...response.headers].filter(([key]) =>
            key.startsWith("access-control-"),
          ),
        ),
      } as Record<string, unknown>;
    };
    // Servers take on a change at different times, so wait for three answers
    // in a row that match.
    const settled = async (
      init: RequestInit,
      matches: (answer: Record<string, unknown>) => boolean,
    ) => {
      const start = Date.now();
      for (let run = 0; run < 3;) {
        const answer = await request(init);
        run = matches(answer) ? run + 1 : 0;
        if (Date.now() - start > 300_000) {
          throw new Error(`still ${JSON.stringify(answer)}`);
        }
        await pause(2000);
      }
      const answer = await request(init);
      console.log(`settled after ${(Date.now() - start) / 1000} s`);
      return answer;
    };

    expect(
      await settled(get, (a) => a["access-control-allow-origin"] === origin),
    ).toEqual({
      status: 200,
      "access-control-allow-origin": origin,
      "access-control-expose-headers": "ETag",
    });
    expect(await settled(preflight, (a) => a.status === 204)).toEqual({
      status: 204,
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET, PUT",
      "access-control-allow-headers": "x-a",
      "access-control-max-age": "600",
    });

    await bucketCall("PUT", name, "/cors", {
      body: { rules: [{ allowed: { methods: ["GET"], origins: [origin] } }] },
    });
    expect(await settled(preflight, (a) => a.status === 403)).toEqual({
      status: 403,
    });

    await bucketCall("DELETE", name, "/cors");
    expect(
      await settled(
        get,
        (a) => a.status === 200 && !a["access-control-allow-origin"],
      ),
    ).toEqual({ status: 200 });
  });
});
