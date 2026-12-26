import { afterAll, expect, test } from "vitest";
import {
  cleanUp,
  disable,
  enable,
  makeCatalogBucket,
  makeNamespace,
  readCatalog,
  token,
} from "./setup.ts";

afterAll(cleanUp, 120_000);

test(
  "a disabled catalog stops serving its Iceberg REST API, and serves its namespaces again once enabled",
  { timeout: 180_000 },
  async () => {
    const bucket = await makeCatalogBucket();
    await enable(bucket);
    await makeNamespace(bucket, "one");
    const { name, catalog_uri } = await readCatalog(bucket);
    const headers = { Authorization: `Bearer ${token}` };
    const config = async () =>
      fetch(`${catalog_uri}/v1/config?warehouse=${name}`, { headers });
    const { overrides } = (await (await config()).json()) as {
      overrides: { prefix: string };
    };
    const namespaces = async () => {
      const response = await fetch(
        `${catalog_uri}/v1/${overrides.prefix}/namespaces`,
        { headers },
      );
      const body = await response.text();
      return response.ok
        ? (JSON.parse(body) as { namespaces: string[][] }).namespaces
        : response.status;
    };
    expect(await namespaces()).toEqual([["one"]]);

    await disable(bucket);
    await expect
      .poll(namespaces, { timeout: 30_000, interval: 3_000 })
      .toEqual(expect.any(Number));

    await enable(bucket);
    await expect
      .poll(namespaces, { timeout: 30_000, interval: 3_000 })
      .toEqual([["one"]]);
  },
);
