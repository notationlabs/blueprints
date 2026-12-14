import { expect, test } from "vitest";
import {
  AwsNotFoundError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { credentials, name } from "../helpers.ts";
import {
  cloudfront,
  failure,
  noSuchResource,
  keyGroups,
  publicKeys,
  withoutMetadata,
} from "./helpers.ts";

const key = publicKeys();
const group = keyGroups();

// Finds a group in every page of ListKeyGroups.
async function listed(Id: string) {
  let Marker: string | undefined;
  do {
    const { KeyGroupList } = await cloudfront.listKeyGroups({ Marker });
    const found = KeyGroupList!.Items?.find((item) => item.KeyGroup.Id === Id);
    if (found) return found;
    Marker = KeyGroupList!.NextMarker;
  } while (Marker);
  return undefined;
}

test("CreateKeyGroup answers the group with its Id, LastModifiedTime and config, an ETag and a Location, and GetKeyGroup, GetKeyGroupConfig and ListKeyGroups read it at once", async () => {
  const pk = await key();
  const config = {
    Name: name("kg"),
    Items: [pk.PublicKey!.Id],
    Comment: "a comment",
  };
  const created = withoutMetadata(
    await cloudfront.createKeyGroup({ KeyGroupConfig: config }),
  );
  const Id = created.KeyGroup!.Id;
  group.track(Id);
  expect(Id).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
  );
  expect(created).toEqual({
    KeyGroup: {
      Id,
      LastModifiedTime: expect.any(Date),
      KeyGroupConfig: config,
    },
    ETag: expect.any(String),
    Location: `https://cloudfront.amazonaws.com/2020-05-31/key-group/${Id}`,
  });
  expect(withoutMetadata(await cloudfront.getKeyGroup({ Id }))).toEqual({
    KeyGroup: created.KeyGroup,
    ETag: created.ETag,
  });
  expect(withoutMetadata(await cloudfront.getKeyGroupConfig({ Id }))).toEqual({
    KeyGroupConfig: config,
    ETag: created.ETag,
  });
  expect(await listed(Id)).toEqual({ KeyGroup: created.KeyGroup });
  await group.destroy(Id);
  await key.destroy(pk.PublicKey!.Id);
});

test("a group created without Comment is read without Comment", async () => {
  const pk = await key();
  const created = await group({ Items: [pk.PublicKey!.Id] });
  const Id = created.KeyGroup!.Id;
  expect(created.KeyGroup!.KeyGroupConfig).not.toHaveProperty("Comment");
  expect(
    (await cloudfront.getKeyGroup({ Id })).KeyGroup!.KeyGroupConfig,
  ).not.toHaveProperty("Comment");
  expect(
    (await cloudfront.getKeyGroupConfig({ Id })).KeyGroupConfig,
  ).not.toHaveProperty("Comment");
  expect((await listed(Id))!.KeyGroup.KeyGroupConfig).not.toHaveProperty(
    "Comment",
  );
  await group.destroy(Id);
  await key.destroy(pk.PublicKey!.Id);
});

test("in 3 rounds, GetKeyGroup and ListKeyGroups find a group at once after CreateKeyGroup and don't at once after DeleteKeyGroup", async () => {
  const pk = await key();
  for (let round = 0; round < 3; round++) {
    const { KeyGroup, ETag } = await cloudfront.createKeyGroup({
      KeyGroupConfig: { Name: name("round"), Items: [pk.PublicKey!.Id] },
    });
    const Id = KeyGroup!.Id;
    group.track(Id);
    expect((await cloudfront.getKeyGroup({ Id })).KeyGroup!.Id).toBe(Id);
    expect(await listed(Id)).toBeDefined();
    await cloudfront.deleteKeyGroup({ Id, IfMatch: ETag });
    expectError(
      await failure(cloudfront.getKeyGroup({ Id })),
      AwsNotFoundError,
      noSuchResource,
    );
    expect(await listed(Id)).toBeUndefined();
  }
  await key.destroy(pk.PublicKey!.Id);
});

test("a client configured for eu-north-1 reads the group created through us-east-1 by its Id", async () => {
  const pk = await key();
  const created = await group({ Items: [pk.PublicKey!.Id] });
  const Id = created.KeyGroup!.Id;
  const other = new CloudFront({ credentials, region: "eu-north-1" });
  expect((await other.getKeyGroup({ Id })).KeyGroup).toEqual(created.KeyGroup);
  await group.destroy(Id);
  await key.destroy(pk.PublicKey!.Id);
});
