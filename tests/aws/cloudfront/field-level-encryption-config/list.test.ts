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
  const seen = new Set<string>();
  let Marker: string | undefined;
  for (;;) {
    const { FieldLevelEncryptionList: page } =
      await cloudfront.listFieldLevelEncryptionConfigs({ Marker, MaxItems: 1 });
    expect(page.MaxItems).toBe(1);
    expect(page.Quantity).toBe(1);
    expect(page.Items).toHaveLength(1);
    const id = page.Items![0]!.Id;
    expect(seen.has(id)).toBe(false);
    seen.add(id);
    if (page.NextMarker === undefined) break;
    expect(page.NextMarker).toBe(id);
    Marker = page.NextMarker;
  }
  for (const id of ids) expect(seen.has(id)).toBe(true);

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
