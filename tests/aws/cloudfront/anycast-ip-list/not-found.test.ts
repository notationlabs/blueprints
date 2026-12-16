import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, failure, missingId, someETag } from "./helpers.ts";

test("GetAnycastIpList, UpdateAnycastIpList and DeleteAnycastIpList of an ID that no list has are EntityNotFound 404 'The specified Anycast IP list does not exist'", async () => {
  const errors = [
    await failure(() => cloudfront.getAnycastIpList({ Id: missingId })),
    await failure(() =>
      cloudfront.updateAnycastIpList({
        Id: missingId,
        IfMatch: someETag,
        IpAddressType: "ipv4",
      }),
    ),
    await failure(() =>
      cloudfront.deleteAnycastIpList({ Id: missingId, IfMatch: someETag }),
    ),
  ];
  for (const error of errors) {
    expectError(error, AwsNotFoundError, {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified Anycast IP list does not exist",
    });
  }
});

test("GetAnycastIpList, UpdateAnycastIpList and DeleteAnycastIpList of an Id that isn't in the form of a CloudFront ID are InvalidArgument 400 'Id format is invalid'", async () => {
  for (const Id of ["nonsense", "aip_0123456789abcdef", missingId + "A"]) {
    const errors = [
      await failure(() => cloudfront.getAnycastIpList({ Id })),
      await failure(() =>
        cloudfront.updateAnycastIpList({
          Id,
          IfMatch: someETag,
          IpAddressType: "ipv4",
        }),
      ),
      await failure(() =>
        cloudfront.deleteAnycastIpList({ Id, IfMatch: someETag }),
      ),
    ];
    for (const error of errors) {
      expect(error.message).toBe("Id format is invalid");
      expectError(error, AwsInvalidInputError, {
        kind: "invalid input",
        code: "InvalidArgument",
        status: 400,
      });
    }
  }
});

test("UpdateAnycastIpList and DeleteAnycastIpList with an IfMatch that isn't in the form of an ETag, such as E123 or an empty string, are InvalidIfMatchVersion 400 'The If-Match version is missing or not valid for the resource.', even for an ID that no list has", async () => {
  for (const IfMatch of ["E123", ""]) {
    const errors = [
      await failure(() =>
        cloudfront.updateAnycastIpList({
          Id: missingId,
          IfMatch,
          IpAddressType: "ipv4",
        }),
      ),
      await failure(() =>
        cloudfront.deleteAnycastIpList({ Id: missingId, IfMatch }),
      ),
    ];
    for (const error of errors) {
      expectError(error, AwsInvalidInputError, {
        kind: "invalid input",
        code: "InvalidIfMatchVersion",
        status: 400,
        message:
          "The If-Match version is missing or not valid for the resource.",
      });
    }
  }
});

test("UpdateAnycastIpList and DeleteAnycastIpList without IfMatch are MalformedXML 400 'Value null at 'ifMatch' failed to satisfy constraint: Member must not be null'", async () => {
  const errors = [
    await failure(() =>
      cloudfront.updateAnycastIpList({
        Id: missingId,
        IpAddressType: "ipv4",
      } as never),
    ),
    await failure(() =>
      cloudfront.deleteAnycastIpList({ Id: missingId } as never),
    ),
  ];
  for (const error of errors) {
    expectError(error, AwsInvalidInputError, {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    });
  }
});
