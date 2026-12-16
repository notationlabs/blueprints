import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  failure,
  keyGroups,
  noSuchResource,
  publicKeys,
} from "./helpers.ts";

const key = publicKeys();
const group = keyGroups();

test("GetKeyGroup, GetKeyGroupConfig, UpdateKeyGroup and DeleteKeyGroup of a deleted group are refused with NoSuchResource 404, and of a malformed Id with NoSuchResource, whose message GetKeyGroup and UpdateKeyGroup give as 'Id format is invalid'", async () => {
  const pk = (await key()).PublicKey!.Id;
  const created = await group({ Items: [pk] });
  const { Id: deleted, KeyGroupConfig } = created.KeyGroup!;
  await cloudfront.deleteKeyGroup({ Id: deleted, IfMatch: created.ETag });
  const calls = (Id: string) =>
    [
      () => cloudfront.getKeyGroup({ Id }),
      () => cloudfront.getKeyGroupConfig({ Id }),
      () =>
        cloudfront.updateKeyGroup({
          Id,
          IfMatch: created.ETag,
          KeyGroupConfig,
        }),
      () => cloudfront.deleteKeyGroup({ Id, IfMatch: created.ETag }),
    ] as const;
  const gone = "The specified key group does not exist.";
  const malformed = "Id format is invalid";
  for (const [Id, messages] of [
    [deleted, [gone, gone, gone, gone]],
    ["bad id!", [malformed, gone, malformed, gone]],
  ] as const) {
    const answered: string[] = [];
    for (const call of calls(Id)) {
      const error = await failure(call());
      expectError(error, AwsNotFoundError, noSuchResource);
      answered.push(error.message);
    }
    expect(answered).toEqual(messages);
  }
  await key.destroy(pk);
});
