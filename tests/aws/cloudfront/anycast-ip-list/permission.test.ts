import { STS } from "@aws-sdk/client-sts";
import { expect, test } from "vitest";
import {
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { credentials, name, region } from "../helpers.ts";
import { failure, missingId, refusedCreate, someETag } from "./helpers.ts";

// The default user in .env has no CloudFront permissions.
const denied = new CloudFront({ region });
const create = refusedCreate(denied);

test("a caller whose policies don't allow the call is AccessDenied 403 from CreateAnycastIpList, GetAnycastIpList, UpdateAnycastIpList, DeleteAnycastIpList and ListAnycastIpLists, naming arn:aws:cloudfront::{account}:anycast-ip-list/{Id} or, for create and list, anycast-ip-list/*", async () => {
  const account = (await new STS({ region, credentials }).getCallerIdentity({}))
    .Account!;
  const one = `arn:aws:cloudfront::${account}:anycast-ip-list/${missingId}`;
  const all = `arn:aws:cloudfront::${account}:anycast-ip-list/*`;
  const resources = [all, one, one, one, all];
  const calls = [
    () => denied.getAnycastIpList({ Id: missingId }),
    () =>
      denied.updateAnycastIpList({
        Id: missingId,
        IfMatch: someETag,
        IpAddressType: "ipv4",
      }),
    () => denied.deleteAnycastIpList({ Id: missingId, IfMatch: someETag }),
    () => denied.listAnycastIpLists({}),
  ];
  const refused = [
    () => create({ Name: name("aip-denied"), IpCount: 3 }),
    ...calls.map((call) => () => failure(call)),
  ];
  for (const [i, call] of refused.entries()) {
    const error = await call();
    expect(error.message).toContain(
      `is not authorized to perform: cloudfront:${error.call} on resource: ${resources[i]} because`,
    );
    expectError(error, AwsPermissionError, {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: cloudfront:{action} on resource: {resource} because no identity-based policy allows the cloudfront:{action} action",
    });
  }
});
