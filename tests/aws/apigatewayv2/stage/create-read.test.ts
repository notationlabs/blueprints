import { beforeAll, expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure, withoutMetadata } from "../helpers.ts";
import { stageNotFound } from "./helpers.ts";

const create = apis();
let ApiId: string;
let webSocketApiId: string;

beforeAll(async () => {
  ApiId = (await create("stage-create")).ApiId!;
  webSocketApiId = (
    await create("stage-create-ws", {
      ProtocolType: "WEBSOCKET",
      RouteSelectionExpression: "$request.body.action",
    })
  ).ApiId!;
});

test("CreateStage of an HTTP API with only ApiId and StageName answers the stage with its defaults, and GetStage and GetStages read the same at once; CreatedDate and LastUpdatedDate are whole seconds, LastUpdatedDate the same second or the next", async () => {
  const answer = withoutMetadata(
    await apigw.createStage({ ApiId, StageName: "minimal" }),
  );
  expect(answer).toEqual({
    StageName: "minimal",
    CreatedDate: expect.any(Date),
    LastUpdatedDate: expect.any(Date),
    DefaultRouteSettings: { DetailedMetricsEnabled: false },
    RouteSettings: {},
    StageVariables: {},
    Tags: {},
  });
  // API Gateway sets the two dates separately, so a second can begin between
  // them.
  const createdAt = answer.CreatedDate.getTime();
  const updatedAt = answer.LastUpdatedDate.getTime();
  expect(createdAt % 1000).toBe(0);
  expect(updatedAt % 1000).toBe(0);
  expect([0, 1000]).toContain(updatedAt - createdAt);
  const read = withoutMetadata(
    await apigw.getStage({ ApiId, StageName: "minimal" }),
  );
  expect(read).toEqual(answer);
  const { Items } = await apigw.getStages({ ApiId });
  expect(Items!.find((stage) => stage.StageName === "minimal")).toEqual(answer);
});

test("on a WebSocket API, the default DefaultRouteSettings also have DataTraceEnabled false and LoggingLevel OFF", async () => {
  const answer = await apigw.createStage({
    ApiId: webSocketApiId,
    StageName: "minimal",
  });
  expect(answer.DefaultRouteSettings).toEqual({
    DataTraceEnabled: false,
    DetailedMetricsEnabled: false,
    LoggingLevel: "OFF",
  });
});

test("CreateStage with a StageName that the API has is ConflictException 409 'Stage already exists', with the same input and with another, and changes nothing; a name that differs only in case is another stage", async () => {
  await apigw.createStage({ ApiId, StageName: "taken" });
  for (const input of [{}, { Description: "other" }]) {
    expectError(
      await failure(apigw.createStage({ ApiId, StageName: "taken", ...input })),
      AwsAlreadyExistsError,
      {
        kind: "already exists",
        code: "ConflictException",
        status: 409,
        message: "Stage already exists",
      },
    );
  }
  const read = await apigw.getStage({ ApiId, StageName: "taken" });
  expect(read.Description).toBeUndefined();
  const other = await apigw.createStage({ ApiId, StageName: "TAKEN" });
  expect(other.StageName).toBe("TAKEN");
});

test("UpdateStage changes only the fields that it is given, answers the whole stage, and sets LastUpdatedDate; GetStage reads the change at once", async () => {
  const created = await apigw.createStage({
    ApiId,
    StageName: "update",
    Description: "before",
    StageVariables: { a: "1" },
  });
  // LastUpdatedDate has a resolution of one second.
  await new Promise((resolve) => setTimeout(resolve, 1100));
  const answer = withoutMetadata(
    await apigw.updateStage({
      ApiId,
      StageName: "update",
      Description: "after",
    }),
  );
  expect(answer).toEqual({
    ...withoutMetadata(created),
    Description: "after",
    LastUpdatedDate: expect.any(Date),
  });
  expect(answer.LastUpdatedDate.getTime()).toBeGreaterThan(
    created.LastUpdatedDate.getTime(),
  );
  expect(
    withoutMetadata(await apigw.getStage({ ApiId, StageName: "update" })),
  ).toEqual(answer);
});

test("CreateStage with AutoDeploy false answers and reads false", async () => {
  const answer = await apigw.createStage({
    ApiId,
    StageName: "manual-deploy",
    AutoDeploy: false,
  });
  expect(answer.AutoDeploy).toBe(false);
  const read = await apigw.getStage({ ApiId, StageName: "manual-deploy" });
  expect(read.AutoDeploy).toBe(false);
});

test("UpdateStage with Description '' or ' ' leaves the description as it was", async () => {
  await apigw.createStage({ ApiId, StageName: "describe", Description: "d" });
  for (const Description of ["", " "]) {
    const answer = await apigw.updateStage({
      ApiId,
      StageName: "describe",
      Description,
    });
    expect(answer.Description).toBe("d");
  }
  const read = await apigw.getStage({ ApiId, StageName: "describe" });
  expect(read.Description).toBe("d");
});

test("a Description of 1025 characters is accepted and kept whole", async () => {
  const Description = "x".repeat(1025);
  await apigw.createStage({ ApiId, StageName: "long", Description });
  const read = await apigw.getStage({ ApiId, StageName: "long" });
  expect(read.Description).toBe(Description);
});

test("DeleteStage deletes the stage at once: GetStage is NotFoundException 404 'Invalid stage identifier specified', and CreateStage takes the name again at once", async () => {
  await apigw.createStage({ ApiId, StageName: "gone", Description: "old" });
  await apigw.deleteStage({ ApiId, StageName: "gone" });
  expectError(
    await failure(apigw.getStage({ ApiId, StageName: "gone" })),
    AwsNotFoundError,
    stageNotFound,
  );
  const again = await apigw.createStage({ ApiId, StageName: "gone" });
  expect(again.Description).toBeUndefined();
});
