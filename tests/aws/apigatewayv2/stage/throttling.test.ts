import { setTimeout as sleep } from "node:timers/promises";
import { GetCallerIdentityCommand, STSClient } from "@aws-sdk/client-sts";
import { beforeAll, expect, test } from "vitest";
import { apigw, apis, region } from "../helpers.ts";

// An HTTP API with the route GET /x, whose integration is a Lambda function
// that doesn't exist. A request that API Gateway serves gets 500, and a
// request that it throttles 429, so no function is needed.

const create = apis();
let ApiId: string;
let endpoint: string;

beforeAll(async () => {
  const api = await create("stage-throttle");
  ApiId = api.ApiId!;
  endpoint = api.ApiEndpoint!;
  const { Account } = await new STSClient({ region }).send(
    new GetCallerIdentityCommand({}),
  );
  const { IntegrationId } = await apigw.createIntegration({
    ApiId,
    IntegrationType: "AWS_PROXY",
    IntegrationUri: `arn:aws:lambda:${region}:${Account}:function:bp-missing-function`,
    PayloadFormatVersion: "2.0",
  });
  await apigw.createRoute({
    ApiId,
    RouteKey: "GET /x",
    Target: `integrations/${IntegrationId}`,
  });
});

// Requests GET /x until three requests in a row get `status`, for up to two
// minutes, since a change of the stage takes seconds to reach the endpoint.
async function waitForStatus(status: number) {
  const started = Date.now();
  let inARow = 0;
  while (inARow < 3) {
    expect(Date.now() - started).toBeLessThan(120_000);
    const answer = await fetch(`${endpoint}/x`);
    inARow = answer.status === status ? inARow + 1 : 0;
    if (inARow === 0) await sleep(2000);
  }
}

test("DefaultRouteSettings throttling limits of 0 throttle every request with 429, so 0 doesn't remove a limit; limits of 5000 and 10000 let the requests through again", async () => {
  await apigw.createStage({ ApiId, StageName: "$default", AutoDeploy: true });
  await waitForStatus(500);
  await apigw.updateStage({
    ApiId,
    StageName: "$default",
    DefaultRouteSettings: { ThrottlingBurstLimit: 0, ThrottlingRateLimit: 0 },
  });
  await waitForStatus(429);
  await apigw.updateStage({
    ApiId,
    StageName: "$default",
    DefaultRouteSettings: {
      ThrottlingBurstLimit: 5000,
      ThrottlingRateLimit: 10000,
    },
  });
  await waitForStatus(500);
});
