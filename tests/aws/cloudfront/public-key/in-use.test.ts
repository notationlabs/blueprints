import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import { cloudfront, failure, publicKeys } from "./helpers.ts";

const key = publicKeys();

test("DeletePublicKey of a key in a key group is refused with PublicKeyInUse 409, and the key stays until the group leaves it out", async () => {
  const kept = await key();
  const removed = await key();
  const group = await cloudfront.createKeyGroup({
    KeyGroupConfig: {
      Name: name("kg"),
      Items: [kept.PublicKey!.Id, removed.PublicKey!.Id],
    },
  });
  const groupId = group.KeyGroup!.Id!;
  try {
    const Id = removed.PublicKey!.Id;
    expectError(
      await failure(cloudfront.deletePublicKey({ Id, IfMatch: removed.ETag })),
      AwsPreconditionError,
      {
        kind: "refused",
        code: "PublicKeyInUse",
        status: 409,
        message:
          "The Cloudfront public key is currently associated with either Key Group or a field level encryption profile. Please disassociate the key before deleting.",
      },
    );
    expect((await cloudfront.getPublicKey({ Id })).ETag).toBe(removed.ETag);
    await cloudfront.updateKeyGroup({
      Id: groupId,
      IfMatch: group.ETag,
      KeyGroupConfig: {
        Name: group.KeyGroup!.KeyGroupConfig!.Name,
        Items: [kept.PublicKey!.Id],
      },
    });
    await cloudfront.deletePublicKey({ Id, IfMatch: removed.ETag });
  } finally {
    const { ETag } = await cloudfront.getKeyGroup({ Id: groupId });
    await cloudfront.deleteKeyGroup({ Id: groupId, IfMatch: ETag });
  }
  await key.destroy(kept.PublicKey!.Id);
});
