import { beforeAll, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { missingApiId } from "../guard.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, destroyApi, failure } from "../helpers.ts";
import { apiNotFound, stageNotFound } from "./helpers.ts";

const create = apis();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await create("stage-missing")).ApiId!;
});

test("GetStage, UpdateStage, DeleteStage, DeleteAccessLogSettings and DeleteRouteSettings of a stage that the API doesn't have are NotFoundException 404 'Invalid stage identifier specified'", async () => {
  const StageName = "nope";
  for (const call of [
    apigw.getStage({ ApiId, StageName }),
    apigw.updateStage({ ApiId, StageName, Description: "x" }),
    apigw.deleteStage({ ApiId, StageName }),
    apigw.deleteAccessLogSettings({ ApiId, StageName }),
    apigw.deleteRouteSettings({ ApiId, StageName, RouteKey: "$default" }),
  ]) {
    expectError(await failure(call), AwsNotFoundError, stageNotFound);
  }
});

test("CreateStage on an API that doesn't exist is NotFoundException 404 'Invalid API identifier specified {AccountId}:{ApiId}'", async () => {
  expectError(
    await failure(
      apigw.createStage({ ApiId: missingApiId, StageName: "nope" }),
    ),
    AwsInvalidInputError,
    { ...apiNotFound, kind: "invalid input" },
  );
});

test("GetStage, GetStages, UpdateStage, DeleteStage, DeleteAccessLogSettings and DeleteRouteSettings of an API that doesn't exist are NotFoundException 404 'Invalid API identifier specified {AccountId}:{ApiId}'", async () => {
  const input = { ApiId: missingApiId, StageName: "nope" };
  for (const call of [
    () => apigw.getStage(input),
    () => apigw.getStages({ ApiId: missingApiId }),
    () => apigw.updateStage({ ...input, Description: "x" }),
    () => apigw.deleteStage(input),
    () => apigw.deleteAccessLogSettings(input),
    () => apigw.deleteRouteSettings({ ...input, RouteKey: "$default" }),
  ]) {
    expectError(await failure(call()), AwsNotFoundError, apiNotFound);
  }
});

test("deleting the API deletes its stages: GetStage is then NotFoundException 404 'Invalid API identifier specified {AccountId}:{ApiId}'", async () => {
  const { ApiId: deleted } = await create("stage-api-deleted");
  await apigw.createStage({ ApiId: deleted!, StageName: "orphan" });
  await destroyApi(deleted!);
  expectError(
    await failure(apigw.getStage({ ApiId: deleted!, StageName: "orphan" })),
    AwsNotFoundError,
    apiNotFound,
  );
});
