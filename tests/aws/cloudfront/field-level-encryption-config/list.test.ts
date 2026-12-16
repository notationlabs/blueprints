import { listedIds } from "../helpers.ts";
import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  configs,
  failure,
  invalidArgument,
  profiles,
} from "./helpers.ts";

const profile = profiles();
const config = configs(profile);

test("ListFieldLevelEncryptionConfigs pages with MaxItems and NextMarker, which the last page leaves out, leaves out Items from a page without configs, and refuses a Marker that isn't a config's Id with InvalidArgument", async () => {
  const ids = new Set<string>();
  for (let i = 0; i < 3; i++) ids.add((await config()).FieldLevelEncryption.Id);
  const seen = await listedIds(
    1,
    "InvalidArgument",
    async (Marker, MaxItems) => {
      const { FieldLevelEncryptionList: page } =
        await cloudfront.listFieldLevelEncryptionConfigs({ Marker, MaxItems });
      return { ...page, ids: (page.Items ?? []).map((item) => item.Id) };
    },
  );
  for (const id of ids) expect(seen).toContain(id);

  const empty = await cloudfront.listFieldLevelEncryptionConfigs({
    MaxItems: 0,
  });
  expect(empty.FieldLevelEncryptionList).toEqual({ MaxItems: 0, Quantity: 0 });

  const error = await failure(
    cloudfront.listFieldLevelEncryptionConfigs({ Marker: "zzz" }),
  );
  expectError(error, AwsInvalidInputError, invalidArgument);
  expect(error.message).toBe(
    "Marker must be a valid FieldLevelEncryption Config Id",
  );
});
