import { test } from "vitest";
import {
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name, region } from "../helpers.ts";
import { failure, missingId, someETag } from "./helpers.ts";

// The default user in .env has no CloudFront permissions.
const denied = new CloudFront({ region });

test("a caller whose policies don't allow the call is AccessDenied 403 from CreateAnycastIpList, GetAnycastIpList, UpdateAnycastIpList, DeleteAnycastIpList and ListAnycastIpLists", async () => {
  const calls = [
    () => denied.createAnycastIpList({ Name: name("aip-denied"), IpCount: 3 }),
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
  for (const call of calls) {
    const error = await failure(call);
    expectError(error, AwsPermissionError, {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: cloudfront:{action} on resource: {resource} because no identity-based policy allows the cloudfront:{action} action",
    });
  }
});
