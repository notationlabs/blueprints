import { test, expect, afterAll } from "vitest";
import {
  api,
  bucketName,
  deleteBucket,
  type ApiResponse,
  type Jurisdiction,
} from "./helpers.js";

const created: { name: string; jurisdiction: Jurisdiction }[] = [];

afterAll(async () => {
  for (const b of created) await deleteBucket(b.name, b.jurisdiction);
});

const notFound = {
  code: 10006,
  message: "The specified bucket does not exist.",
};

async function create(
  label: string,
  jurisdiction: string | undefined,
  extra: Record<string, unknown> = {},
): Promise<{ name: string; res: ApiResponse }> {
  const name = bucketName(label);
  const res = await api("POST", "", {
    body: { name, ...extra },
    headers:
      jurisdiction === undefined ? {} : { "cf-r2-jurisdiction": jurisdiction },
  });
  if (res.body.success) {
    created.push({ name, jurisdiction: res.body.result.jurisdiction });
  }
  return { name, res };
}

test(
  "an eu bucket is only reachable with the eu jurisdiction header",
  { timeout: 120_000 },
  async () => {
    const { name, res } = await create("jur-eu", "eu");
    expect(res.status).toBe(200);
    expect(res.body.result).toMatchObject({
      name,
      jurisdiction: "eu",
      location: expect.toBeOneOf(["EEUR", "WEUR"]),
    });

    const eu = { "cf-r2-jurisdiction": "eu" };
    const got = await api("GET", `/${name}`, { headers: eu });
    expect(got.status).toBe(200);
    expect(got.body.result).toMatchObject({
      jurisdiction: "eu",
      location: expect.toBeOneOf(["EEUR", "WEUR"]),
    });

    const misses = [
      await api("GET", `/${name}`),
      await api("GET", `/${name}`, {
        headers: { "cf-r2-jurisdiction": "default" },
      }),
      await api("PATCH", `/${name}`, {
        headers: { "cf-r2-storage-class": "InfrequentAccess" },
      }),
      await api("DELETE", `/${name}`),
      await api("GET", `/${name}/cors`),
    ];
    for (const miss of misses) {
      expect(miss.status).toBe(404);
      expect(miss.body.errors).toEqual([notFound]);
    }

    const listDefault = await api("GET", `?name_contains=${name}`);
    expect(listDefault.status).toBe(200);
    expect(listDefault.body.result.buckets).toEqual([]);

    const listEu = await api("GET", `?name_contains=${name}`, { headers: eu });
    expect(listEu.status).toBe(200);
    expect(listEu.body.result.buckets.map((b: any) => b.name)).toEqual([name]);

    // The refused PATCH and DELETE left the bucket as it was.
    const after = await api("GET", `/${name}`, { headers: eu });
    expect(after.body.result.storage_class).toBe("Standard");
  },
);

test("create accepts us and refuses fedramp on a non-Enterprise account", async () => {
  const us = await create("jur-us", "us");
  expect(us.res.status).toBe(200);
  // The location of a us bucket was ENAM on some runs and WNAM on others.
  expect(us.res.body.result).toMatchObject({
    jurisdiction: "us",
    location: expect.toBeOneOf(["ENAM", "WNAM"]),
  });

  const fedramp = await create("jur-fr", "fedramp");
  expect(fedramp.res.status).toBe(403);
  expect(fedramp.res.body.errors).toEqual([
    { code: 10003, message: "Access Denied" },
  ]);

  // fedramp-high is in the OpenAPI enum but is refused as an unknown value,
  // with a plain-text body rather than the JSON error envelope.
  const high = await create("jur-frh", "fedramp-high");
  expect(high.res.status).toBe(400);
  expect(high.res.body.result).toBe("BadRequest: invalid jurisdiction");
});

test("create refuses unknown jurisdictions and treats an empty one as default", async () => {
  for (const value of ["EU", "xx"]) {
    const { res } = await create("jur-bad", value);
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([]);
    expect(res.body.result).toBe("BadRequest: invalid jurisdiction");
  }

  const empty = await create("jur-empty", "");
  expect(empty.res.status).toBe(200);
  expect(empty.res.body.result.jurisdiction).toBe("default");
});

test("an eu bucket ignores a location hint outside the eu", async () => {
  const { name, res } = await create("jur-euw", "eu", { locationHint: "wnam" });
  expect(res.status).toBe(200);
  expect(res.body.result).toMatchObject({
    jurisdiction: "eu",
    location: expect.toBeOneOf(["EEUR", "WEUR"]),
  });
  const got = await api("GET", `/${name}`, {
    headers: { "cf-r2-jurisdiction": "eu" },
  });
  expect(got.body.result).toMatchObject({
    jurisdiction: "eu",
    location: expect.toBeOneOf(["EEUR", "WEUR"]),
  });
});
