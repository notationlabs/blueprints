import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import { s3Distribution } from "./distribution.ts";
import {
  cloudfront,
  config,
  destroy,
  failure,
  retrying,
  update,
} from "./helpers.ts";

let Id: string;
const distribution = s3Distribution(async () => {
  if (Id) await destroy(Id);
});

beforeAll(async () => {
  Id = (
    await retrying(() =>
      cloudfront.createOriginAccessControl({
        OriginAccessControlConfig: config(),
      }),
    )
  ).OriginAccessControl!.Id;
  await distribution({
    OriginAccessControlId: Id,
    S3OriginConfig: { OriginAccessIdentity: "" },
  });
}, 120_000);

test("DeleteOriginAccessControl of an origin access control that an origin of a distribution uses is refused with OriginAccessControlInUse, and the origin access control stays", async () => {
  const { ETag } = await retrying(() =>
    cloudfront.getOriginAccessControl({ Id }),
  );
  expectError(
    await failure(() =>
      cloudfront.deleteOriginAccessControl({ Id, IfMatch: ETag }),
    ),
    AwsPreconditionError,
    {
      kind: "refused",
      code: "OriginAccessControlInUse",
      status: 409,
      message: "The CloudFront origin access control is still being used.",
    },
  );
  const after = await retrying(() => cloudfront.getOriginAccessControl({ Id }));
  expect(after.ETag).toBe(ETag);
});

test("while an origin of a distribution uses an origin access control, UpdateOriginAccessControl refuses a change of OriginAccessControlOriginType or SigningProtocol with IllegalUpdate, and changes the Name, Description and SigningBehavior", async () => {
  const read = async () =>
    (await retrying(() => cloudfront.getOriginAccessControlConfig({ Id })))
      .OriginAccessControlConfig!;
  const current = await read();
  for (const change of [
    { OriginAccessControlOriginType: "lambda" },
    { SigningProtocol: "sigv4a" },
  ] as const) {
    expectError(
      await failure(() => update(Id, { ...current, ...change })),
      AwsInvalidInputError,
      {
        kind: "invalid input",
        code: "IllegalUpdate",
        status: 400,
        message: "Cannot update origin type when associated to origins.",
      },
    );
  }
  expect(await read()).toEqual(current);
  const changed = {
    ...current,
    Name: name("oac-in-use"),
    Description: "changed",
    SigningBehavior: "no-override",
  } as const;
  await retrying(() => update(Id, changed));
  expect(await read()).toEqual(changed);
});
