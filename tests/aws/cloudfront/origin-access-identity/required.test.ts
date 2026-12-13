import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  config,
  entries,
  failure,
  oais,
  reads,
  refusedCreate,
  update,
  type OaiConfig,
} from "./helpers.ts";

const oai = oais();

test("CreateCloudFrontOriginAccessIdentity and UpdateCloudFrontOriginAccessIdentity refuse a config without CallerReference or Comment with MalformedXML that the member must not be null", async () => {
  const sent = config({ Comment: "kept" });
  const Id = (await oai(sent)).CloudFrontOriginAccessIdentity!.Id;
  const before = await reads(Id);
  for (const [field, member] of [
    ["CallerReference", "callerReference"],
    ["Comment", "comment"],
  ]) {
    const message = `1 validation error detected: Value null at 'cloudFrontOriginAccessIdentityConfig.${member}' failed to satisfy constraint: Member must not be null`;
    for (const error of [
      await refusedCreate({
        ...config(),
        [field]: undefined,
      } as unknown as OaiConfig),
      await failure(() =>
        update(Id, { ...sent, [field]: undefined } as unknown as OaiConfig),
      ),
    ]) {
      expectError(error, AwsInvalidInputError, entries.malformed);
      expect(error.message).toBe(message);
    }
  }
  expect(await reads(Id)).toEqual(before);
});
