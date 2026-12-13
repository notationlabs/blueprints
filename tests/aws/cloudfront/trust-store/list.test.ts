import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  bundles,
  certificate,
  cloudfront,
  failure,
  missingId,
  notFound,
  source,
  trustStores,
} from "./helpers.ts";

const trustStore = trustStores();
const bucket = bundles();

test("ListTrustStores pages with MaxItems and Marker, answering the Id of the page's last trust store as NextMarker even on the last page, and the page after the last is empty without NextMarker", async () => {
  const CaCertificatesBundleSource = source(await bucket.put(certificate()));
  const ids = [];
  for (let i = 0; i < 3; i++) {
    ids.push((await trustStore({ CaCertificatesBundleSource })).TrustStore!.Id);
  }
  const all = await cloudfront.listTrustStores({});
  const listed = all.TrustStoreList!.map((store) => store.Id);
  expect(listed).toEqual(expect.arrayContaining(ids));
  expect(all.NextMarker).toBe(listed.at(-1));
  const after = await cloudfront.listTrustStores({ Marker: all.NextMarker });
  expect(after.TrustStoreList ?? []).toEqual([]);
  expect(after.NextMarker).toBeUndefined();

  const paged = [];
  let Marker: string | undefined;
  for (;;) {
    const page = await cloudfront.listTrustStores({ MaxItems: 2, Marker });
    const pageIds = (page.TrustStoreList ?? []).map((store) => store.Id);
    expect(pageIds.length).toBeLessThanOrEqual(2);
    if (!pageIds.length) {
      expect(page.NextMarker).toBeUndefined();
      break;
    }
    expect(page.NextMarker).toBe(pageIds.at(-1));
    paged.push(...pageIds);
    Marker = page.NextMarker;
  }
  expect(paged).toEqual(listed);
});

test("ListTrustStores with MaxItems 0 answers no trust stores and no NextMarker", async () => {
  await trustStore({
    CaCertificatesBundleSource: source(await bucket.put(certificate())),
  });
  const page = await cloudfront.listTrustStores({ MaxItems: 0 });
  expect(page.TrustStoreList ?? []).toEqual([]);
  expect(page.NextMarker).toBeUndefined();
});

test("ListTrustStores with a Marker that isn't the Id of a trust store is refused with EntityNotFound", async () => {
  for (const Marker of [missingId, "not-a-marker"]) {
    expectError(
      await failure(cloudfront.listTrustStores({ Marker })),
      AwsNotFoundError,
      notFound,
    );
  }
});
