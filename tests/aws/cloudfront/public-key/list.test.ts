import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, failure, invalidArgument, publicKeys } from "./helpers.ts";

const key = publicKeys();

test("ListPublicKeys pages with MaxItems and Marker, answering NextMarker until the last page, and refuses a malformed Marker with InvalidArgument", async () => {
  const a = await key();
  const b = await key();
  const ids = new Set<string>();
  let Marker: string | undefined;
  let pages = 0;
  do {
    const { PublicKeyList } = await cloudfront.listPublicKeys({
      Marker,
      MaxItems: 1,
    });
    pages++;
    expect(PublicKeyList!.MaxItems).toBe(1);
    expect(PublicKeyList!.Quantity).toBe(PublicKeyList!.Items?.length ?? 0);
    expect(PublicKeyList!.Quantity).toBeLessThanOrEqual(1);
    for (const item of PublicKeyList!.Items ?? []) {
      expect(ids.has(item.Id)).toBe(false);
      ids.add(item.Id);
    }
    if (PublicKeyList!.NextMarker) {
      // The marker is the Id of the last key on the page.
      expect(PublicKeyList!.NextMarker).toBe(PublicKeyList!.Items!.at(-1)!.Id);
    }
    Marker = PublicKeyList!.NextMarker;
  } while (Marker);
  expect(Marker).toBeUndefined();
  expect(pages).toBeGreaterThanOrEqual(2);
  expect(ids).toContain(a.PublicKey!.Id);
  expect(ids).toContain(b.PublicKey!.Id);

  // More than 100 is answered as 100.
  expect(
    (await cloudfront.listPublicKeys({ MaxItems: 101 })).PublicKeyList!
      .MaxItems,
  ).toBe(100);

  expectError(
    await failure(cloudfront.listPublicKeys({ Marker: "nonsense" })),
    AwsInvalidInputError,
    { ...invalidArgument, message: "Marker must be a valid CF public key Id" },
  );
  await key.destroy(a.PublicKey!.Id);
  await key.destroy(b.PublicKey!.Id);
});
