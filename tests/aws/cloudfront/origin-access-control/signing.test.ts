import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPermissionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  config,
  entries,
  failure,
  oacs,
  refusedCreate,
  retrying,
  update,
  type OacConfig,
} from "./helpers.ts";

const oac = oacs();

// Creates an origin access control from `overrides` and checks that the
// reads return what was sent.
async function accepted(overrides: Partial<OacConfig>) {
  const sent = config(overrides);
  const Id = (await oac(sent)).OriginAccessControl!.Id;
  expect(
    (await retrying(() => cloudfront.getOriginAccessControlConfig({ Id })))
      .OriginAccessControlConfig,
  ).toEqual(sent);
  return Id;
}

test("CreateOriginAccessControl accepts each origin type, s3, lambda, mediastore and mediapackagev2, with sigv4 and always, and refuses execute-api with AccessDenied 'Access Denied.'", async () => {
  for (const type of [
    "s3",
    "lambda",
    "mediastore",
    "mediapackagev2",
  ] as const) {
    await accepted({ OriginAccessControlOriginType: type });
  }
  const error = await refusedCreate(
    config({ OriginAccessControlOriginType: "execute-api" as never }),
  );
  expectError(error, AwsPermissionError, entries.denied);
  expect(error.message).toBe("Access Denied.");
});

test("sigv4a is accepted with s3 and lambda origins, and refused with mediastore and mediapackagev2 origins by CreateOriginAccessControl and UpdateOriginAccessControl with InvalidArgument", async () => {
  await accepted({
    SigningProtocol: "sigv4a",
    OriginAccessControlOriginType: "s3",
  });
  const Id = await accepted({
    SigningProtocol: "sigv4a",
    OriginAccessControlOriginType: "lambda",
  });
  for (const type of ["mediastore", "mediapackagev2"] as const) {
    const refused = config({
      SigningProtocol: "sigv4a",
      OriginAccessControlOriginType: type,
    });
    for (const error of [
      await refusedCreate(refused),
      await failure(() => update(Id, refused)),
    ]) {
      expectError(error, AwsInvalidInputError, {
        ...entries.invalidArgument,
        message:
          "The parameter OriginType sigv4a is only supported with s3 or lambda origin types.",
      });
    }
  }
});

test("never and no-override are accepted with s3 and lambda origins, and always-amz-auth with lambda origins only: CreateOriginAccessControl and UpdateOriginAccessControl refuse it with an s3, mediastore or mediapackagev2 origin with InvalidArgument", async () => {
  for (const type of ["s3", "lambda"] as const) {
    for (const behavior of ["never", "no-override"] as const) {
      await accepted({
        SigningBehavior: behavior,
        OriginAccessControlOriginType: type,
      });
    }
  }
  const Id = await accepted({
    SigningBehavior: "always-amz-auth",
    OriginAccessControlOriginType: "lambda",
  });
  for (const type of ["s3", "mediastore", "mediapackagev2"] as const) {
    const refused = config({
      SigningBehavior: "always-amz-auth",
      OriginAccessControlOriginType: type,
    });
    for (const error of [
      await refusedCreate(refused),
      await failure(() => update(Id, refused)),
    ]) {
      expectError(error, AwsInvalidInputError, {
        ...entries.invalidArgument,
        message:
          "The parameter SigningBehavior always-amz-auth is only supported with lambda origin type.",
      });
    }
  }
});

test("a SigningProtocol, SigningBehavior or OriginAccessControlOriginType outside its values is refused by CreateOriginAccessControl and UpdateOriginAccessControl with MalformedXML of the enum", async () => {
  const Id = (await oac()).OriginAccessControl!.Id;
  const cases = [
    {
      overrides: { SigningProtocol: "sigv5" },
      message:
        "1 validation error detected: Value 'sigv5' at 'originAccessControlConfig.signingProtocol' failed to satisfy constraint: Member must satisfy enum value set: [sigv4, sigv4a]",
    },
    {
      overrides: { SigningBehavior: "sometimes" },
      message:
        "1 validation error detected: Value 'sometimes' at 'originAccessControlConfig.signingBehavior' failed to satisfy constraint: Member must satisfy enum value set: [always-amz-auth, never, always, no-override]",
    },
    {
      overrides: { OriginAccessControlOriginType: "ec2" },
      message:
        "1 validation error detected: Value 'ec2' at 'originAccessControlConfig.originAccessControlOriginType' failed to satisfy constraint: Member must satisfy enum value set: [s3, execute-api, lambda, mediastore, mediapackagev2]",
    },
  ];
  for (const { overrides, message } of cases) {
    const refused = config(overrides as never);
    for (const error of [
      await refusedCreate(refused),
      await failure(() => update(Id, refused)),
    ]) {
      expectError(error, AwsInvalidInputError, entries.malformed);
      expect(error.message).toBe(message);
    }
  }
});
