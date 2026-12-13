import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  config,
  entries,
  failure,
  oacs,
  retrying,
  withoutMetadata,
} from "./helpers.ts";

const oac = oacs();

test("UpdateOriginAccessControl and DeleteOriginAccessControl refuse a request without IfMatch, or with an IfMatch that no version has, with InvalidIfMatchVersion, and an earlier ETag with PreconditionFailed, and the origin access control is unchanged", async () => {
  const created = await oac({ Description: "first" });
  const Id = created.OriginAccessControl!.Id;
  const sent = created.OriginAccessControl!.OriginAccessControlConfig!;
  const updated = await retrying(() =>
    cloudfront.updateOriginAccessControl({
      Id,
      IfMatch: created.ETag,
      OriginAccessControlConfig: { ...sent, Description: "second" },
    }),
  );
  const before = withoutMetadata(
    await retrying(() => cloudfront.getOriginAccessControl({ Id })),
  );
  const change = { ...sent, Description: "third" };
  // The client's types require IfMatch, so the missing one is sent by a cast.
  for (const IfMatch of [undefined as never as string, "EXXXXXXXXXXXX"]) {
    for (const error of [
      await failure(() =>
        cloudfront.updateOriginAccessControl({
          Id,
          IfMatch,
          OriginAccessControlConfig: change,
        }),
      ),
      await failure(() =>
        cloudfront.deleteOriginAccessControl({ Id, IfMatch }),
      ),
    ]) {
      expectError(error, AwsInvalidInputError, entries.ifMatch);
    }
  }
  for (const error of [
    await failure(() =>
      cloudfront.updateOriginAccessControl({
        Id,
        IfMatch: created.ETag,
        OriginAccessControlConfig: change,
      }),
    ),
    await failure(() =>
      cloudfront.deleteOriginAccessControl({ Id, IfMatch: created.ETag }),
    ),
  ]) {
    expectError(error, AwsPreconditionError, entries.precondition);
  }
  expect(
    withoutMetadata(
      await retrying(() => cloudfront.getOriginAccessControl({ Id })),
    ),
  ).toEqual(before);
  expect(before.ETag).toBe(updated.ETag);
});

test("two new origin access controls have the same ETag, and an update gives a new one", async () => {
  const first = await oac();
  const second = await oac();
  expect(second.ETag).toBe(first.ETag);
  const Id = first.OriginAccessControl!.Id;
  const updated = await retrying(() =>
    cloudfront.updateOriginAccessControl({
      Id,
      IfMatch: first.ETag,
      OriginAccessControlConfig: config({ Description: "changed" }),
    }),
  );
  expect(updated.ETag).not.toBe(first.ETag);
});
