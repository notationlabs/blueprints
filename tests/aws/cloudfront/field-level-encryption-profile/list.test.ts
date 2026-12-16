import { listedIds } from "../helpers.ts";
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
  const seen = await listedIds(
    1,
    "InvalidArgument",
    async (Marker, MaxItems) => {
      const { FieldLevelEncryptionProfileList: page } =
        await cloudfront.listFieldLevelEncryptionProfiles({ Marker, MaxItems });
      return { ...page, ids: (page.Items ?? []).map((item) => item.Id) };
    },
  );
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
