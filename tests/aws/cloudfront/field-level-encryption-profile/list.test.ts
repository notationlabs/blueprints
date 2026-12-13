import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  failure,
  invalidArgument,
  profiles,
  publicKey,
} from "./helpers.ts";

const key = publicKey();
const profile = profiles(key);

test("ListFieldLevelEncryptionProfiles pages with MaxItems and NextMarker, which the last page leaves out, leaves out Items from a page without profiles, and refuses a Marker that isn't a profile's Id with InvalidArgument", async () => {
  const ids = new Set<string>();
  for (let i = 0; i < 3; i++)
    ids.add((await profile()).FieldLevelEncryptionProfile.Id);
  const seen: string[] = [];
  let Marker: string | undefined;
  let pages = 0;
  for (;;) {
    const { FieldLevelEncryptionProfileList: page } =
      await cloudfront.listFieldLevelEncryptionProfiles({
        Marker,
        MaxItems: 1,
      });
    pages++;
    expect(page.MaxItems).toBe(1);
    expect(page.Quantity).toBe(1);
    expect(page.Items).toHaveLength(1);
    seen.push(page.Items![0]!.Id);
    if (!page.NextMarker) break;
    expect(page.NextMarker).toBe(page.Items![0]!.Id);
    Marker = page.NextMarker;
  }
  expect(pages).toBe(seen.length);
  for (const id of ids) expect(seen).toContain(id);

  const empty = await cloudfront.listFieldLevelEncryptionProfiles({
    MaxItems: 0,
  });
  expect(empty.FieldLevelEncryptionProfileList).toEqual({
    MaxItems: 0,
    Quantity: 0,
  });

  const error = await failure(
    cloudfront.listFieldLevelEncryptionProfiles({ Marker: "zzz" }),
  );
  expectError(error, AwsInvalidInputError, invalidArgument);
  expect(error.message).toBe(
    "Marker must be a valid FieldLevelEncryption profile Id",
  );
});
