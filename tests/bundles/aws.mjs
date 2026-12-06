// Checks that the build of `@notation/blueprints-aws`, with the AWS SDK bundled
// in it, loads and sends a call, which the unit tests can't, since they run
// the sources. The call goes to a closed port with dummy credentials, so the
// check needs no network or AWS account, and fails before an answer arrives.
//
// Run by `pok check` after the package's build: `node tests/bundles/aws.mjs`.

import assert from "node:assert/strict";
import { errorMetadata } from "../../blueprints/aws/dist/index.js";
import { CloudWatchLogs } from "../../blueprints/aws/dist/logs.js";

const logs = new CloudWatchLogs({
  region: "us-east-1",
  credentials: { accessKeyId: "AKIDEXAMPLE", secretAccessKey: "secret" },
  endpoint: "http://127.0.0.1:1",
});

const error = await logs.createLogGroup({ logGroupName: "smoke" }).then(
  () => assert.fail("the call to a closed port succeeded"),
  (error) => error,
);

assert.equal(error.code, "ECONNREFUSED", error.stack);
assert.deepEqual(errorMetadata(error), {
  provider: "AWS",
  service: "logs",
  call: "CreateLogGroup",
  command: "CreateLogGroupCommand",
});
console.log("The bundle of `@notation/blueprints-aws` sends its calls.");
