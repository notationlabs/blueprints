import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import { lambda } from "../../lambda/helpers.ts";
import { apis, region } from "../helpers.ts";
import { apigw, lambdaFunction, lambdaProxy, retrying } from "./helpers.ts";

const create = apis();
const fn = lambdaFunction("integ-invoke");

// Requests `url` until its answer's status isn't 404, which the stage answers
// until its first deployment is live, or until `until` accepts the answer.
async function request(
  url: string,
  until: (status: number) => boolean,
): Promise<{ status: number; body: string }> {
  const start = Date.now();
  for (;;) {
    const response = await fetch(url);
    const answer = { status: response.status, body: await response.text() };
    if (until(answer.status) || Date.now() - start > 120_000) return answer;
    await sleep(2000);
  }
}

test("a Lambda proxy integration doesn't let API Gateway invoke the function: a request is answered 500 'Internal Server Error' until a Lambda permission lets apigateway.amazonaws.com invoke it from the API, and then with the function's answer", async () => {
  const { FunctionArn, FunctionName } = fn();
  const api = await retrying(() => create("integ-invoke"));
  const ApiId = api.ApiId!;
  const { IntegrationId } = await lambdaProxy(ApiId, FunctionArn);
  await apigw.createRoute({
    ApiId,
    RouteKey: "$default",
    Target: `integrations/${IntegrationId}`,
  });
  await apigw.createStage({ ApiId, StageName: "$default", AutoDeploy: true });

  const denied = await request(api.ApiEndpoint!, (status) => status !== 404);
  expect(denied).toEqual({
    status: 500,
    body: '{"message":"Internal Server Error"}',
  });

  const account = FunctionArn.split(":")[4];
  await lambda.addPermission({
    FunctionName,
    StatementId: "apigateway",
    Action: "lambda:InvokeFunction",
    Principal: "apigateway.amazonaws.com",
    SourceArn: `arn:aws:execute-api:${region}:${account}:${ApiId}/*`,
  });
  const allowed = await request(api.ApiEndpoint!, (status) => status === 200);
  expect(allowed).toEqual({ status: 200, body: "ok" });
});
