import { afterAll, expect, test } from "vitest";
import { bucketCall, bucketName, removeBuckets, settle } from "../helpers.ts";
import { api, make, post, wait } from "./support.ts";

const script_name = bucketName("worker");
let bucket: string;

afterAll(async () => {
  await settle(
    api("DELETE /accounts/{account_id}/workers/scripts/{script_name}", {
      path: { script_name },
      query: { force: true },
    }),
  );
  if (bucket)
    await settle(
      bucketCall("DELETE", bucket, "/objects/{object_key}", {
        path: { object_key: "k" },
      }),
    );
  await removeBuckets();
});

const source = `export default { async fetch(request, env) {
  try {
    if (new URL(request.url).searchParams.has("put")) await env.B.put("k", "v");
    return Response.json({ keys: (await env.B.list()).objects.map((o) => o.key) });
  } catch (error) { return Response.json({ error: error.message }); }
} };`;

test("a bound bucket can be deleted, and the Worker's binding reaches a new bucket of the same name", async () => {
  bucket = await make("bound");
  await api("PUT /accounts/{account_id}/workers/scripts/{script_name}", {
    path: { script_name },
    part: {
      metadata: {
        main_module: "index.js",
        compatibility_date: "2026-01-01",
        bindings: [{ type: "r2_bucket", name: "B", bucket_name: bucket }],
      },
      "index.js": new File([source], "index.js", {
        type: "application/javascript+module",
      }),
    },
  });
  await api(
    "POST /accounts/{account_id}/workers/scripts/{script_name}/subdomain",
    { path: { script_name }, body: { enabled: true } },
  );
  const { result } = await api("GET /accounts/{account_id}/workers/subdomain");
  const url = `https://${script_name}.${result.subdomain}.workers.dev`;
  const until = async (query: string, done: (body: any) => boolean) => {
    let body: any;
    for (let i = 0; i < 40; i++) {
      const response = await fetch(url + query);
      if (response.ok) body = await response.json();
      if (body && done(body)) return body;
      await wait(3);
    }
    return body;
  };
  expect(await until("", (b) => !!b.keys)).toEqual({ keys: [] });

  await bucketCall("DELETE", bucket);
  const settings = await api(
    "GET /accounts/{account_id}/workers/scripts/{script_name}/settings",
    { path: { script_name } },
  );
  expect(settings.result.bindings).toEqual([
    { type: "r2_bucket", name: "B", bucket_name: bucket },
  ]);
  expect(await until("", (b) => !!b.error)).toEqual({
    error: "list: The specified bucket does not exist. (10006)",
  });

  await wait(65);
  await post({ name: bucket });
  expect(await until("?put", (b) => !!b.keys)).toEqual({ keys: ["k"] });
  const objects = (await bucketCall("GET", bucket, "/objects")).result as {
    key: string;
  }[];
  expect(objects.map((o) => o.key)).toEqual(["k"]);
});
