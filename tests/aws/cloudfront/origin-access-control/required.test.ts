import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  config,
  entries,
  failure,
  oacs,
  refusedCreate,
  retrying,
  type OacConfig,
} from "./helpers.ts";

const oac = oacs();

const members = {
  Name: "name",
  SigningProtocol: "signingProtocol",
  SigningBehavior: "signingBehavior",
  OriginAccessControlOriginType: "originAccessControlOriginType",
} as const;

test("CreateOriginAccessControl and UpdateOriginAccessControl refuse a config without Name, SigningProtocol, SigningBehavior or OriginAccessControlOriginType with MalformedXML that the member must not be null", async () => {
  const created = await oac();
  const Id = created.OriginAccessControl!.Id;
  const { ETag } = await retrying(() =>
    cloudfront.getOriginAccessControl({ Id }),
  );
  for (const [field, member] of Object.entries(members)) {
    const without = { ...config(), [field]: undefined } as unknown as OacConfig;
    const message = `1 validation error detected: Value null at 'originAccessControlConfig.${member}' failed to satisfy constraint: Member must not be null`;
    const errors = [
      await refusedCreate(without),
      await failure(() =>
        cloudfront.updateOriginAccessControl({
          Id,
          IfMatch: ETag,
          OriginAccessControlConfig: without,
        }),
      ),
    ];
    for (const error of errors) {
      expectError(error, AwsInvalidInputError, entries.malformed);
      expect(error.message).toBe(message);
    }
  }
  const after = await retrying(() => cloudfront.getOriginAccessControl({ Id }));
  expect(after.ETag).toBe(ETag);
});
