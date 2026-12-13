import { expect, test } from "vitest";
import { name, sdk } from "../helpers.ts";
import {
  cloudfront,
  keyConfig,
  publicKeys,
  withoutMetadata,
} from "./helpers.ts";

const key = publicKeys();

// Finds a key in every page of ListPublicKeys.
async function listed(Id: string) {
  let Marker: string | undefined;
  do {
    const { PublicKeyList } = await cloudfront.listPublicKeys({ Marker });
    const found = PublicKeyList!.Items?.find((item) => item.Id === Id);
    if (found) return found;
    Marker = PublicKeyList!.NextMarker;
  } while (Marker);
  return undefined;
}

test("CreatePublicKey answers the key with its Id, CreatedTime and config, an ETag and a Location, and GetPublicKey, GetPublicKeyConfig and ListPublicKeys read it at once", async () => {
  const config = keyConfig({ Comment: "a comment" });
  const created = withoutMetadata(
    await cloudfront.createPublicKey({ PublicKeyConfig: config }),
  );
  const Id = created.PublicKey!.Id;
  key.track(Id);
  expect(Id).toMatch(/^K[A-Z0-9]+$/);
  expect(created).toEqual({
    PublicKey: {
      Id,
      CreatedTime: expect.any(Date),
      PublicKeyConfig: config,
    },
    ETag: expect.any(String),
    Location: `https://cloudfront.amazonaws.com/2020-05-31/public-key/${Id}`,
  });

  expect(withoutMetadata(await cloudfront.getPublicKey({ Id }))).toEqual({
    PublicKey: created.PublicKey,
    ETag: created.ETag,
  });
  expect(withoutMetadata(await cloudfront.getPublicKeyConfig({ Id }))).toEqual({
    PublicKeyConfig: config,
    ETag: created.ETag,
  });
  // ListPublicKeys leaves out the CallerReference.
  expect(await listed(Id)).toEqual({
    Id,
    Name: config.Name,
    CreatedTime: created.PublicKey!.CreatedTime,
    EncodedKey: config.EncodedKey,
    Comment: "a comment",
  });
  await key.destroy(Id);
});

test("a key created without Comment has an empty Comment in the answers of CreatePublicKey, GetPublicKey and GetPublicKeyConfig, and ListPublicKeys leaves Comment out", async () => {
  const created = await key();
  const Id = created.PublicKey!.Id;
  expect(created.PublicKey!.PublicKeyConfig.Comment).toBe("");
  expect(
    (await cloudfront.getPublicKey({ Id })).PublicKey!.PublicKeyConfig.Comment,
  ).toBe("");
  expect(
    (await cloudfront.getPublicKeyConfig({ Id })).PublicKeyConfig!.Comment,
  ).toBe("");
  const item = await listed(Id);
  expect(item).toBeDefined();
  expect(item).not.toHaveProperty("Comment");
  await key.destroy(Id);
});

test("in 3 rounds, GetPublicKey and ListPublicKeys find a key at once after CreatePublicKey and don't at once after DeletePublicKey", async () => {
  for (let round = 0; round < 3; round++) {
    const { PublicKey, ETag } = await cloudfront.createPublicKey({
      PublicKeyConfig: keyConfig({ Name: name("round") }),
    });
    const Id = PublicKey!.Id;
    key.track(Id);
    expect((await cloudfront.getPublicKey({ Id })).PublicKey!.Id).toBe(Id);
    expect(await listed(Id)).toBeDefined();
    await cloudfront.deletePublicKey({ Id, IfMatch: ETag });
    await expect(sdk.getPublicKey({ Id })).rejects.toHaveProperty(
      "name",
      "NoSuchPublicKey",
    );
    expect(await listed(Id)).toBeUndefined();
  }
});
