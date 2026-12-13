import { expect, test } from "vitest";
import { cloudfront, oais, retrying, withoutMetadata } from "./helpers.ts";

const oai = oais();

test("ListCloudFrontOriginAccessIdentities pages with MaxItems and Marker, leaves out NextMarker on the last page, and leaves out Items on a page without any", async () => {
  const ids = [
    (await oai()).CloudFrontOriginAccessIdentity!.Id,
    (await oai()).CloudFrontOriginAccessIdentity!.Id,
  ];
  const seen: string[] = [];
  let Marker: string | undefined;
  let last: string | undefined;
  for (;;) {
    const { CloudFrontOriginAccessIdentityList: page } = await retrying(() =>
      cloudfront.listCloudFrontOriginAccessIdentities({ Marker, MaxItems: 1 }),
    );
    expect(page!.Marker).toBe(Marker ?? "");
    expect(page!.MaxItems).toBe(1);
    expect(page!.Quantity).toBe(page!.Items?.length ?? 0);
    for (const item of page!.Items ?? []) seen.push(item.Id);
    if (!page!.IsTruncated) {
      expect(page).not.toHaveProperty("NextMarker");
      last = page!.Items?.at(-1)?.Id;
      break;
    }
    // The marker of the next page is the Id of the page's last item.
    expect(page!.NextMarker).toBe(page!.Items!.at(-1)!.Id);
    Marker = page!.NextMarker;
  }
  expect(seen).toEqual(expect.arrayContaining(ids));
  expect(new Set(seen).size).toBe(seen.length);
  // A page after the last item has none.
  const after = withoutMetadata(
    await retrying(() =>
      cloudfront.listCloudFrontOriginAccessIdentities({ Marker: last }),
    ),
  );
  expect(after.CloudFrontOriginAccessIdentityList).toEqual({
    Marker: last,
    MaxItems: expect.any(Number),
    IsTruncated: false,
    Quantity: 0,
  });
});
