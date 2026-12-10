import { setTimeout as sleep } from "node:timers/promises";
import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure, sdk } from "../helpers.ts";
import { addRoute, badRequest, waitForStage } from "./helpers.ts";

const create = apis();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await create("stage-deploy")).ApiId!;
});

// CreateDeployment is allowed once every 5 seconds per account.
async function deploy(StageName?: string) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await sdk.createDeployment({ ApiId, StageName });
    } catch (error) {
      if (
        (error as { name?: string }).name === "TooManyRequestsException" &&
        attempt < 10
      ) {
        await sleep(5000);
        continue;
      }
      throw error;
    }
  }
}

test("a stage with AutoDeploy of an API that has no routes has no DeploymentId, and its LastDeploymentStatusMessage says that the deployment failed; once the API has a route, API Gateway deploys it to the stage within seconds and sets both, and again after each change of the API's routes and integrations, but not after a change of the stage", async () => {
  await apigw.createStage({ ApiId, StageName: "auto", AutoDeploy: true });
  await sleep(5000);
  const empty = await apigw.getStage({ ApiId, StageName: "auto" });
  expect(empty.DeploymentId).toBeUndefined();
  expect(empty.LastDeploymentStatusMessage).toBe(
    "Deployment attempt failed: Unable to deploy API because no valid routes exist in this API",
  );

  const route = await addRoute(ApiId, "GET /a");
  const first = await waitForStage(
    ApiId,
    "auto",
    (stage) => stage.DeploymentId !== undefined,
  );
  expect(first.LastDeploymentStatusMessage).toBe(
    `Successfully deployed stage with deployment ID '${first.DeploymentId}'`,
  );

  await addRoute(ApiId, "GET /b");
  const second = await waitForStage(
    ApiId,
    "auto",
    (stage) => stage.DeploymentId !== first.DeploymentId,
  );
  expect(second.LastDeploymentStatusMessage).toBe(
    `Successfully deployed stage with deployment ID '${second.DeploymentId}'`,
  );

  await apigw.updateStage({ ApiId, StageName: "auto", Description: "x" });
  // The deployments above came within seconds; 15 seconds without one shows
  // that the stage's change doesn't deploy.
  await sleep(15_000);
  const unchanged = await apigw.getStage({ ApiId, StageName: "auto" });
  expect(unchanged.DeploymentId).toBe(second.DeploymentId);

  await apigw.updateIntegration({
    ApiId,
    IntegrationId: route.Target!.replace("integrations/", ""),
    IntegrationUri: "https://example.org",
  });
  await waitForStage(
    ApiId,
    "auto",
    (stage) => stage.DeploymentId !== second.DeploymentId,
  );
});

test("UpdateStage with a DeploymentId while AutoDeploy is on is BadRequestException 400 'Deployment ID cannot be set on this stage {AccountId}:{ApiId} because AutoDeploy is enabled.'; once AutoDeploy is off, the stage keeps its DeploymentId and UpdateStage sets one", async () => {
  await addRoute(ApiId, "GET /c");
  await apigw.createStage({ ApiId, StageName: "pinned", AutoDeploy: true });
  const deployed = await waitForStage(
    ApiId,
    "pinned",
    (stage) => stage.DeploymentId !== undefined,
  );
  const { DeploymentId } = await deploy();
  const error = await failure(
    apigw.updateStage({ ApiId, StageName: "pinned", DeploymentId }),
  );
  expectError(error, AwsPreconditionError, {
    kind: "refused",
    code: "BadRequestException",
    status: 400,
    message:
      "Deployment ID cannot be set on this stage {AccountId}:{ApiId} because AutoDeploy is enabled.",
  });
  const off = await apigw.updateStage({
    ApiId,
    StageName: "pinned",
    AutoDeploy: false,
  });
  expect(off.AutoDeploy).toBe(false);
  expect(off.DeploymentId).toBe(deployed.DeploymentId);
  const set = await apigw.updateStage({
    ApiId,
    StageName: "pinned",
    DeploymentId,
  });
  expect(set.DeploymentId).toBe(DeploymentId);
});

test("CreateStage takes the DeploymentId of a deployment of the API, with or without AutoDeploy; a DeploymentId that the API has no deployment with is BadRequestException 400 'Deployment id does not exist'", async () => {
  await addRoute(ApiId, "GET /d");
  const { DeploymentId } = await deploy();
  const manual = await apigw.createStage({
    ApiId,
    StageName: "manual",
    DeploymentId,
  });
  expect(manual.DeploymentId).toBe(DeploymentId);
  expect(manual.LastDeploymentStatusMessage).toBeUndefined();
  const both = await apigw.createStage({
    ApiId,
    StageName: "both",
    DeploymentId,
    AutoDeploy: true,
  });
  expect(both.DeploymentId).toBe(DeploymentId);
  expectError(
    await failure(
      apigw.createStage({
        ApiId,
        StageName: "nodeploy",
        DeploymentId: "abc123",
      }),
    ),
    AwsInvalidInputError,
    badRequest("Deployment id does not exist"),
  );
});

test("CreateDeployment with a StageName sets the stage's DeploymentId", async () => {
  await addRoute(ApiId, "GET /e");
  await apigw.createStage({ ApiId, StageName: "target" });
  const { DeploymentId } = await deploy("target");
  const read = await apigw.getStage({ ApiId, StageName: "target" });
  expect(read.DeploymentId).toBe(DeploymentId);
});
