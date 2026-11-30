import { afterAll, expect, test } from "vitest";
import {
  accountId,
  api,
  bucketName,
  client,
  deleteBucket,
  type Jurisdiction,
} from "./helpers";

const created: [string, Jurisdiction][] = [];

// Every delete runs even when an earlier one fails.
afterAll(async () => {
  const results = await Promise.allSettled(
    created.map(([name, jurisdiction]) => deleteBucket(name, jurisdiction)),
  );
  const failed = results.filter((r) => r.status === "rejected");
  if (failed.length > 0) {
    throw new Error(failed.map((r) => String(r.reason)).join("\n"));
  }
});

const eu = { "cf-r2-jurisdiction": "eu" };

async function create(name: string, jurisdiction: "default" | "eu") {
  await client.r2.buckets.create({
    account_id: accountId,
    name,
    ...(jurisdiction === "eu" ? { "cf-r2-jurisdiction": "eu" as const } : {}),
  });
  created.push([name, jurisdiction]);
}

function rule(id: string) {
  return {
    id,
    enabled: true,
    conditions: { prefix: `${id}/` },
    deleteObjectsTransition: { condition: { type: "Age", maxAge: 86400 } },
  };
}

const noSuchBucket = {
  status: 404,
  body: expect.objectContaining({
    success: false,
    errors: [{ code: 10006, message: "The specified bucket does not exist." }],
  }),
};

test("with the eu header, lifecycle PUT and GET act on the eu bucket and not on the default bucket of the same name", async () => {
  const name = bucketName("lc-jur");
  await create(name, "default");
  await create(name, "eu");
  const path = `/${name}/lifecycle`;

  const putDefault = await api("PUT", path, {
    body: { rules: [rule("default-only")] },
  });
  expect(putDefault).toMatchObject({ status: 200, body: { success: true } });
  const putEu = await api("PUT", path, {
    body: { rules: [rule("eu-only")] },
    headers: eu,
  });
  expect(putEu).toMatchObject({ status: 200, body: { success: true } });

  const getDefault = await api("GET", path);
  expect(getDefault.status).toBe(200);
  expect(getDefault.body.result.rules).toEqual([rule("default-only")]);

  const getEu = await api("GET", path, { headers: eu });
  expect(getEu.status).toBe(200);
  expect(getEu.body.result.rules).toEqual([rule("eu-only")]);
});

test("without the header, lifecycle GET and PUT on a name that exists only in eu are refused with 404 and leave the eu rules unchanged", async () => {
  const name = bucketName("lc-euonly");
  await create(name, "eu");
  const path = `/${name}/lifecycle`;

  const before = await api("GET", path, { headers: eu });
  expect(before.status).toBe(200);

  expect(await api("GET", path)).toMatchObject(noSuchBucket);
  expect(
    await api("PUT", path, { body: { rules: [rule("no-header")] } }),
  ).toMatchObject(noSuchBucket);

  const after = await api("GET", path, { headers: eu });
  expect(after.status).toBe(200);
  expect(after.body.result.rules).toEqual(before.body.result.rules);
});
