import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  failure,
  invalidArgument,
  keyGroups,
  publicKeys,
} from "./helpers.ts";

const key = publicKeys();
const group = keyGroups();

async function keys(count: number) {
  const ids: string[] = [];
  for (let i = 0; i < count; i++) ids.push((await key()).PublicKey!.Id);
  return ids;
}

test("the answers and reads return each ID of Items once, in an order of their own that the reads keep", async () => {
  const ids = await keys(3);
  const sent = [ids[2], ids[0], ids[1], ids[0]];
  const created = await group({ Items: sent });
  const Id = created.KeyGroup!.Id;
  const items = created.KeyGroup!.KeyGroupConfig.Items;
  expect([...items].sort()).toEqual([...ids].sort());
  for (let read = 0; read < 3; read++) {
    expect(
      (await cloudfront.getKeyGroup({ Id })).KeyGroup!.KeyGroupConfig.Items,
    ).toEqual(items);
    expect(
      (await cloudfront.getKeyGroupConfig({ Id })).KeyGroupConfig!.Items,
    ).toEqual(items);
  }
  const updated = await cloudfront.updateKeyGroup({
    Id,
    IfMatch: created.ETag,
    KeyGroupConfig: {
      Name: created.KeyGroup!.KeyGroupConfig.Name,
      Items: [ids[1], ids[0], ids[1]],
    },
  });
  expect([...updated.KeyGroup!.KeyGroupConfig.Items].sort()).toEqual(
    [ids[0], ids[1]].sort(),
  );
  await group.destroy(Id);
  for (const id of ids) await key.destroy(id);
});

test("CreateKeyGroup and UpdateKeyGroup refuse empty Items, and the ID of a public key that doesn't exist, with InvalidArgument", async () => {
  const pk = await key();
  const created = await group({ Items: [pk.PublicKey!.Id] });
  const { Id, KeyGroupConfig } = created.KeyGroup!;
  const empty = {
    ...invalidArgument,
    message: "The parameter publicKeyIdsList is invalid.",
  };
  const missing = {
    ...invalidArgument,
    message: "The specified CloudFront public key does not exist in key group.",
  };
  for (const [Items, entry] of [
    [[], empty],
    [["K1234567890ABC"], missing],
    [[pk.PublicKey!.Id, "K1234567890ABC"], missing],
  ] as const) {
    expectError(
      await failure(
        cloudfront.createKeyGroup({
          KeyGroupConfig: { Name: name("kg"), Items: [...Items] },
        }),
      ),
      AwsInvalidInputError,
      entry,
    );
    expectError(
      await failure(
        cloudfront.updateKeyGroup({
          Id,
          IfMatch: created.ETag,
          KeyGroupConfig: { ...KeyGroupConfig, Items: [...Items] },
        }),
      ),
      AwsInvalidInputError,
      entry,
    );
  }
  expect((await cloudfront.getKeyGroup({ Id })).ETag).toBe(created.ETag);
  await group.destroy(Id);
  await key.destroy(pk.PublicKey!.Id);
});

test("a group of 5 public keys is accepted, and 6 are refused with TooManyPublicKeysInKeyGroup by CreateKeyGroup and UpdateKeyGroup", async () => {
  const ids = await keys(6);
  const tooMany = {
    kind: "quota",
    code: "TooManyPublicKeysInKeyGroup",
    status: 400,
  };
  expectError(
    await failure(
      cloudfront.createKeyGroup({
        KeyGroupConfig: { Name: name("kg"), Items: ids },
      }),
    ),
    AwsQuotaExceededError,
    tooMany,
  );
  const created = await group({ Items: ids.slice(0, 5) });
  const { Id, KeyGroupConfig } = created.KeyGroup!;
  expect(KeyGroupConfig.Items).toHaveLength(5);
  expectError(
    await failure(
      cloudfront.updateKeyGroup({
        Id,
        IfMatch: created.ETag,
        KeyGroupConfig: { ...KeyGroupConfig, Items: ids },
      }),
    ),
    AwsQuotaExceededError,
    tooMany,
  );
  expect(
    (await cloudfront.getKeyGroup({ Id })).KeyGroup!.KeyGroupConfig.Items,
  ).toHaveLength(5);
  await group.destroy(Id);
  for (const id of ids) await key.destroy(id);
});
