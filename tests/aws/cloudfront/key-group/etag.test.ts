import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  failure,
  keyGroups,
  publicKeys,
  withoutMetadata,
} from "./helpers.ts";

const key = publicKeys();
const group = keyGroups();

const invalidIfMatch = {
  kind: "invalid input",
  code: "InvalidIfMatchVersion",
  status: 400,
  message: "The If-Match version is missing or not valid for the resource.",
};
const preconditionFailed = {
  kind: "refused",
  code: "PreconditionFailed",
  status: 412,
  message:
    "The request failed because it didn't meet the preconditions for this operation.",
};

test("UpdateKeyGroup and DeleteKeyGroup without IfMatch, or with a value that isn't an ETag, are refused with InvalidIfMatchVersion, and with an earlier ETag with PreconditionFailed, and the group is unchanged", async () => {
  const pk = (await key()).PublicKey!.Id;
  const created = await group({ Items: [pk], Comment: "first" });
  const { Id, KeyGroupConfig } = created.KeyGroup!;
  const updated = await cloudfront.updateKeyGroup({
    Id,
    IfMatch: created.ETag,
    KeyGroupConfig: { ...KeyGroupConfig, Comment: "second" },
  });
  const before = withoutMetadata(await cloudfront.getKeyGroup({ Id }));
  const config = { ...KeyGroupConfig, Comment: "third" };

  // The client's types require IfMatch, so a request without it is cast.
  for (const IfMatch of [undefined, "not-an-etag"] as never[]) {
    expectError(
      await failure(
        cloudfront.updateKeyGroup({ Id, IfMatch, KeyGroupConfig: config }),
      ),
      AwsInvalidInputError,
      invalidIfMatch,
    );
    expectError(
      await failure(cloudfront.deleteKeyGroup({ Id, IfMatch })),
      AwsInvalidInputError,
      invalidIfMatch,
    );
  }
  expectError(
    await failure(
      cloudfront.updateKeyGroup({
        Id,
        IfMatch: created.ETag,
        KeyGroupConfig: config,
      }),
    ),
    AwsPreconditionError,
    preconditionFailed,
  );
  expectError(
    await failure(cloudfront.deleteKeyGroup({ Id, IfMatch: created.ETag })),
    AwsPreconditionError,
    preconditionFailed,
  );
  expect(withoutMetadata(await cloudfront.getKeyGroup({ Id }))).toEqual(before);
  await cloudfront.deleteKeyGroup({ Id, IfMatch: updated.ETag });
  await key.destroy(pk);
});

test("two new groups share an initial ETag, and even an unchanged configuration gives a new ETag on UpdateKeyGroup and a later LastModifiedTime that the reads return", async () => {
  const pk = (await key()).PublicKey!.Id;
  const a = await group({ Items: [pk] });
  const b = await group({ Items: [pk] });
  expect(a.KeyGroup!.Id).not.toBe(b.KeyGroup!.Id);
  expect(a.ETag).toBe(b.ETag);
  const { Id, KeyGroupConfig } = a.KeyGroup!;
  const seen = new Set([a.ETag]);
  let ETag = a.ETag;
  let modified = a.KeyGroup!.LastModifiedTime.getTime();
  for (const Comment of [undefined, undefined, "changed"]) {
    const answer = await cloudfront.updateKeyGroup({
      Id,
      IfMatch: ETag,
      KeyGroupConfig: { ...KeyGroupConfig, Comment },
    });
    expect(seen.has(answer.ETag)).toBe(false);
    seen.add(answer.ETag);
    ETag = answer.ETag;
    const time = answer.KeyGroup!.LastModifiedTime.getTime();
    expect(time).toBeGreaterThan(modified);
    modified = time;
    const read = await cloudfront.getKeyGroup({ Id });
    expect(read.ETag).toBe(ETag);
    expect(read.KeyGroup!.LastModifiedTime.getTime()).toBe(time);
    expect((await cloudfront.getKeyGroupConfig({ Id })).ETag).toBe(ETag);
  }
  await group.destroy(Id);
  await group.destroy(b.KeyGroup!.Id);
  await key.destroy(pk);
});
