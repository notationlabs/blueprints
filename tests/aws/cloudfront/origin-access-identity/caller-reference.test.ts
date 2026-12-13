import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  config,
  destroy,
  entries,
  failure,
  oais,
  reads,
  refusedCreate,
  retrying,
  update,
  withoutMetadata,
} from "./helpers.ts";

const oai = oais();

test("CreateCloudFrontOriginAccessIdentity with the CallerReference of an identity answers that identity when the Comment is the identity's current one, and is refused with CloudFrontOriginAccessIdentityAlreadyExists when it isn't, also after an update changed the Comment", async () => {
  const sent = config({ Comment: "first" });
  const created = withoutMetadata(await oai(sent));
  const Id = created.CloudFrontOriginAccessIdentity!.Id;
  const again = withoutMetadata(
    await retrying(() =>
      cloudfront.createCloudFrontOriginAccessIdentity({
        CloudFrontOriginAccessIdentityConfig: sent,
      }),
    ),
  );
  expect(again).toEqual(created);
  expectError(
    await refusedCreate({ ...sent, Comment: "second" }),
    AwsAlreadyExistsError,
    entries.alreadyExists,
  );
  const updated = await retrying(() =>
    update(Id, { ...sent, Comment: "second" }),
  );
  // The create now compares with the current Comment.
  expectError(
    await refusedCreate(sent),
    AwsAlreadyExistsError,
    entries.alreadyExists,
  );
  const same = await retrying(() =>
    cloudfront.createCloudFrontOriginAccessIdentity({
      CloudFrontOriginAccessIdentityConfig: { ...sent, Comment: "second" },
    }),
  );
  expect(same.CloudFrontOriginAccessIdentity!.Id).toBe(Id);
  expect(same.ETag).toBe(updated.ETag);
  expect((await reads(Id)).get?.CloudFrontOriginAccessIdentityConfig).toEqual({
    ...sent,
    Comment: "second",
  });
});

test("once the identity is deleted, its CallerReference creates a new identity, with a new Id and S3CanonicalUserId", async () => {
  const sent = config();
  const first = (await oai(sent)).CloudFrontOriginAccessIdentity!;
  await destroy(first.Id);
  const second = (await oai({ ...sent, Comment: "another" }))
    .CloudFrontOriginAccessIdentity!;
  expect(second.Id).not.toBe(first.Id);
  expect(second.S3CanonicalUserId).not.toBe(first.S3CanonicalUserId);
  expect(second.CloudFrontOriginAccessIdentityConfig).toEqual({
    ...sent,
    Comment: "another",
  });
});

test("UpdateCloudFrontOriginAccessIdentity refuses a different CallerReference with IllegalUpdate 'You cannot update the value of CallerReference.', and the identity is unchanged", async () => {
  const sent = config({ Comment: "kept" });
  const Id = (await oai(sent)).CloudFrontOriginAccessIdentity!.Id;
  const before = await reads(Id);
  expectError(
    await failure(() =>
      update(Id, { ...sent, CallerReference: name("other") }),
    ),
    AwsInvalidInputError,
    entries.illegalUpdate,
  );
  expect(await reads(Id)).toEqual(before);
});

test("a CallerReference of 128 characters is accepted, 129 are refused with InvalidArgument 'The parameter CallerReference is too big.', and an empty one with InvalidArgument 'The parameter CallerReference is too small or empty.'", async () => {
  const CallerReference = name("r").padEnd(128, "r");
  const Id = (await oai({ CallerReference })).CloudFrontOriginAccessIdentity!
    .Id;
  expect((await reads(Id)).config?.CallerReference).toBe(CallerReference);
  expectError(
    await refusedCreate(
      config({ CallerReference: name("r").padEnd(129, "r") }),
    ),
    AwsInvalidInputError,
    {
      ...entries.invalidArgument,
      message: "The parameter CallerReference is too big.",
    },
  );
  expectError(
    await refusedCreate(config({ CallerReference: "" })),
    AwsInvalidInputError,
    {
      ...entries.invalidArgument,
      message: "The parameter CallerReference is too small or empty.",
    },
  );
});
