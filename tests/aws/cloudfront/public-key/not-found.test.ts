import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  failure,
  invalidArgument,
  noSuchPublicKey,
  publicKeys,
} from "./helpers.ts";

const key = publicKeys();

test("GetPublicKey, GetPublicKeyConfig, UpdatePublicKey and DeletePublicKey of a deleted key are refused with NoSuchPublicKey 404, and of a malformed Id with NoSuchPublicKey 'Id format is invalid', which UpdatePublicKey answers with InvalidArgument", async () => {
  const created = await key();
  const { Id: deleted, PublicKeyConfig } = created.PublicKey!;
  await cloudfront.deletePublicKey({ Id: deleted, IfMatch: created.ETag });
  for (const [Id, message] of [
    [deleted, "The specified CloudFront public key does not exist."],
    ["bad id!", "Id format is invalid"],
  ]) {
    for (const call of [
      () => cloudfront.getPublicKey({ Id }),
      () => cloudfront.getPublicKeyConfig({ Id }),
      () => cloudfront.deletePublicKey({ Id, IfMatch: created.ETag }),
    ]) {
      const error = await failure(call());
      expectError(error, AwsNotFoundError, noSuchPublicKey);
      expect(error.message).toBe(message);
    }
  }
  const update = (Id: string) =>
    cloudfront.updatePublicKey({ Id, IfMatch: created.ETag, PublicKeyConfig });
  const gone = await failure(update(deleted));
  expectError(gone, AwsNotFoundError, noSuchPublicKey);
  expect(gone.message).toBe(
    "The specified CloudFront public key does not exist.",
  );
  expectError(await failure(update("bad id!")), AwsInvalidInputError, {
    ...invalidArgument,
    message: "Id format is invalid",
  });
});
