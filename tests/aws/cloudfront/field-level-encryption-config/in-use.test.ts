import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { sdk } from "../helpers.ts";
import {
  cloudfront,
  configs,
  contentType,
  contentTypes,
  failure,
  profiles,
  queryArgs,
} from "./helpers.ts";

const profile = profiles(2);
const config = configs(profile);

test("DeleteFieldLevelEncryptionProfile of a profile that only a query arg profile of a config names is refused with FieldLevelEncryptionProfileInUse, and the profile stays", async () => {
  const [P1, P2] = profile() as [string, string];
  await config({
    QueryArgProfileConfig: queryArgs([{ QueryArg: "a", ProfileId: P2 }]),
    ContentTypeProfileConfig: contentTypes([contentType(P1)]),
  });
  const { ETag } = await sdk.getFieldLevelEncryptionProfile({ Id: P2 });
  const error = await failure(
    cloudfront.deleteFieldLevelEncryptionProfile({ Id: P2, IfMatch: ETag! }),
  );
  expectError(error, AwsPreconditionError, {
    kind: "refused",
    code: "FieldLevelEncryptionProfileInUse",
    status: 409,
    message:
      "The field level encryption profile is currently associated with a field level encryption config. Please disassociate the profile before deleting.",
  });
  expect((await sdk.getFieldLevelEncryptionProfile({ Id: P2 })).ETag).toBe(
    ETag,
  );
});
