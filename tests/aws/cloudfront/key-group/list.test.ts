import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  failure,
  invalidArgument,
  keyGroups,
  publicKeys,
} from "./helpers.ts";

const key = publicKeys();
const group = keyGroups();

test("ListKeyGroups pages with MaxItems and Marker, answering NextMarker until the last page, and refuses a malformed Marker with InvalidArgument", async () => {
  const pk = (await key()).PublicKey!.Id;
  const a = await group({ Items: [pk] });
  const b = await group({ Items: [pk] });
  const ids = new Set<string>();
  let Marker: string | undefined;
  let pages = 0;
  do {
    const { KeyGroupList } = await cloudfront.listKeyGroups({
      Marker,
      MaxItems: 1,
    });
    pages++;
    expect(KeyGroupList!.MaxItems).toBe(1);
    expect(KeyGroupList!.Quantity).toBe(KeyGroupList!.Items?.length ?? 0);
    expect(KeyGroupList!.Quantity).toBeLessThanOrEqual(1);
    for (const item of KeyGroupList!.Items ?? []) {
      expect(ids.has(item.KeyGroup.Id)).toBe(false);
      ids.add(item.KeyGroup.Id);
    }
    Marker = KeyGroupList!.NextMarker;
  } while (Marker);
  expect(Marker).toBeUndefined();
  expect(pages).toBeGreaterThanOrEqual(2);
  expect(ids).toContain(a.KeyGroup!.Id);
  expect(ids).toContain(b.KeyGroup!.Id);

  const error = await failure(cloudfront.listKeyGroups({ Marker: "nonsense" }));
  expectError(error, AwsInvalidInputError, {
    ...invalidArgument,
    message: "The request contains an invalid key group marker.",
  });
  await group.destroy(a.KeyGroup!.Id);
  await group.destroy(b.KeyGroup!.Id);
  await key.destroy(pk);
});
