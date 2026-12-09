import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure } from "../helpers.ts";
import { addRoute, badRequest } from "./helpers.ts";

// The error of a RouteSettings key that no route of the API has.
const unknownRouteKey = (key: string) => ({
  kind: "invalid input",
  code: "NotFoundException",
  status: 404,
  message: `Unable to find Route by key ${key} within the provided RouteSettings`,
});

const create = apis();
let ApiId: string;
let webSocketApiId: string;

beforeAll(async () => {
  ApiId = (await create("stage-routes")).ApiId!;
  await addRoute(ApiId, "GET /a");
  await addRoute(ApiId, "GET /b");
  webSocketApiId = (
    await create("stage-routes-ws", {
      ProtocolType: "WEBSOCKET",
      RouteSelectionExpression: "$request.body.action",
    })
  ).ApiId!;
  await apigw.createRoute({ ApiId: webSocketApiId, RouteKey: "$connect" });
});

test("DefaultRouteSettings takes throttling limits of 0 and of 100000, a fractional rate, and DetailedMetricsEnabled; a negative limit is BadRequestException 400 'Invalid throttling setting'", async () => {
  for (const [StageName, settings] of [
    ["zero", { ThrottlingBurstLimit: 0, ThrottlingRateLimit: 0 }],
    ["large", { ThrottlingBurstLimit: 100000, ThrottlingRateLimit: 100000 }],
    [
      "fraction",
      {
        ThrottlingBurstLimit: 5,
        ThrottlingRateLimit: 1.5,
        DetailedMetricsEnabled: true,
      },
    ],
  ] as const) {
    const answer = await apigw.createStage({
      ApiId,
      StageName,
      DefaultRouteSettings: settings,
    });
    expect(answer.DefaultRouteSettings).toEqual({
      DetailedMetricsEnabled: false,
      ...settings,
    });
  }
  for (const settings of [
    { ThrottlingBurstLimit: -1 },
    { ThrottlingRateLimit: -1 },
  ]) {
    expectError(
      await failure(
        apigw.createStage({
          ApiId,
          StageName: "negative",
          DefaultRouteSettings: settings,
        }),
      ),
      AwsInvalidInputError,
      badRequest("Invalid throttling setting"),
    );
  }
});

test("an entry of RouteSettings takes throttling limits of 0 and of 100000 and a fractional rate, and refuses a negative limit with BadRequestException 400 'Invalid throttling setting'; an entry without a burst limit reads back with a burst limit of 5000, and without DetailedMetricsEnabled, DataTraceEnabled or LoggingLevel", async () => {
  for (const [StageName, settings, read] of [
    [
      "route-zero",
      { ThrottlingBurstLimit: 0, ThrottlingRateLimit: 0 },
      { ThrottlingBurstLimit: 0, ThrottlingRateLimit: 0 },
    ],
    [
      "route-large",
      { ThrottlingBurstLimit: 100000, ThrottlingRateLimit: 100000 },
      { ThrottlingBurstLimit: 100000, ThrottlingRateLimit: 100000 },
    ],
    [
      "route-rate",
      { ThrottlingRateLimit: 1.5 },
      { ThrottlingBurstLimit: 5000, ThrottlingRateLimit: 1.5 },
    ],
  ] as const) {
    const answer = await apigw.createStage({
      ApiId,
      StageName,
      RouteSettings: { "GET /a": settings },
    });
    expect(answer.RouteSettings).toEqual({ "GET /a": read });
  }
  for (const settings of [
    { ThrottlingBurstLimit: -1 },
    { ThrottlingRateLimit: -1 },
  ]) {
    expectError(
      await failure(
        apigw.createStage({
          ApiId,
          StageName: "route-negative",
          RouteSettings: { "GET /a": settings },
        }),
      ),
      AwsInvalidInputError,
      badRequest("Invalid throttling setting"),
    );
  }
});

test("UpdateStage with some of the DefaultRouteSettings changes those and keeps the others", async () => {
  await apigw.createStage({
    ApiId,
    StageName: "partial",
    DefaultRouteSettings: { ThrottlingBurstLimit: 20, ThrottlingRateLimit: 10 },
  });
  const answer = await apigw.updateStage({
    ApiId,
    StageName: "partial",
    DefaultRouteSettings: { ThrottlingBurstLimit: 7 },
  });
  expect(answer.DefaultRouteSettings).toEqual({
    DetailedMetricsEnabled: false,
    ThrottlingBurstLimit: 7,
    ThrottlingRateLimit: 10,
  });
});

test("on an HTTP API, LoggingLevel or DataTraceEnabled in DefaultRouteSettings or in an entry of RouteSettings is BadRequestException 400 'Execution logs are not supported on protocolType HTTP'", async () => {
  for (const settings of [
    { LoggingLevel: "INFO" as const },
    { LoggingLevel: "OFF" as const },
    { DataTraceEnabled: true },
  ]) {
    for (const input of [
      { DefaultRouteSettings: settings },
      { RouteSettings: { "GET /a": settings } },
    ]) {
      expectError(
        await failure(
          apigw.createStage({ ApiId, StageName: "logs", ...input }),
        ),
        AwsInvalidInputError,
        badRequest("Execution logs are not supported on protocolType HTTP"),
      );
    }
  }
});

test("on a WebSocket API, DataTraceEnabled true and LoggingLevel OFF are accepted in DefaultRouteSettings and in an entry of RouteSettings, and LoggingLevel INFO or ERROR, without a CloudWatch Logs role in the account's settings, is BadRequestException 400 'CloudWatch Logs role ARN must be set in account settings to enable logging'", async () => {
  const settings = { DataTraceEnabled: true, LoggingLevel: "OFF" as const };
  const answer = await apigw.createStage({
    ApiId: webSocketApiId,
    StageName: "trace",
    DefaultRouteSettings: settings,
    RouteSettings: { $connect: settings },
  });
  expect(answer.DefaultRouteSettings).toEqual({
    ...settings,
    DetailedMetricsEnabled: false,
  });
  expect(answer.RouteSettings!.$connect).toMatchObject(settings);
  for (const LoggingLevel of ["INFO", "ERROR"] as const) {
    for (const input of [
      { DefaultRouteSettings: { LoggingLevel } },
      { RouteSettings: { $connect: { LoggingLevel } } },
    ]) {
      const error = await failure(
        apigw.createStage({
          ApiId: webSocketApiId,
          StageName: "info",
          ...input,
        }),
      );
      expectError(error, AwsInvalidInputError, {
        kind: "invalid input",
        code: "BadRequestException",
        status: 400,
        message:
          "CloudWatch Logs role ARN must be set in account settings to enable logging",
      });
    }
  }
});

test("RouteSettings takes the key of a route of the API and $default; a key that no route has is NotFoundException 404 'Unable to find Route by key {RouteKey} within the provided RouteSettings'", async () => {
  const answer = await apigw.createStage({
    ApiId,
    StageName: "keys",
    RouteSettings: {
      "GET /a": { ThrottlingBurstLimit: 3 },
      $default: { ThrottlingBurstLimit: 4 },
    },
  });
  expect(answer.RouteSettings).toEqual({
    "GET /a": { ThrottlingBurstLimit: 3, ThrottlingRateLimit: 10000 },
    $default: { ThrottlingBurstLimit: 4, ThrottlingRateLimit: 10000 },
  });
  const error = await failure(
    apigw.createStage({
      ApiId,
      StageName: "nokey",
      RouteSettings: { "GET /nope": { ThrottlingBurstLimit: 3 } },
    }),
  );
  expectError(error, AwsInvalidInputError, unknownRouteKey("GET /nope"));
});

test("UpdateStage with a RouteSettings key that no route has is NotFoundException 404 'Unable to find Route by key {RouteKey} within the provided RouteSettings' and leaves the stage's settings as they were", async () => {
  await apigw.createStage({
    ApiId,
    StageName: "updatekey",
    RouteSettings: { "GET /a": { ThrottlingBurstLimit: 3 } },
  });
  expectError(
    await failure(
      apigw.updateStage({
        ApiId,
        StageName: "updatekey",
        RouteSettings: { "GET /nope": { ThrottlingBurstLimit: 4 } },
      }),
    ),
    AwsInvalidInputError,
    unknownRouteKey("GET /nope"),
  );
  const read = await apigw.getStage({ ApiId, StageName: "updatekey" });
  expect(read.RouteSettings).toEqual({
    "GET /a": { ThrottlingBurstLimit: 3, ThrottlingRateLimit: 10000 },
  });
});

test("UpdateStage with RouteSettings adds or replaces the entries it is given and keeps the others; DeleteRouteSettings removes one entry, and on a key that the stage has no settings for is NotFoundException 404 \"The settings for the Route with key '{RouteKey}' does not exist\"", async () => {
  await apigw.createStage({
    ApiId,
    StageName: "entries",
    RouteSettings: { "GET /a": { ThrottlingBurstLimit: 3 } },
  });
  let answer = await apigw.updateStage({
    ApiId,
    StageName: "entries",
    RouteSettings: { "GET /b": { ThrottlingBurstLimit: 5 } },
  });
  expect(Object.keys(answer.RouteSettings!).sort()).toEqual([
    "GET /a",
    "GET /b",
  ]);
  answer = await apigw.updateStage({
    ApiId,
    StageName: "entries",
    RouteSettings: { "GET /a": { DetailedMetricsEnabled: true } },
  });
  expect(answer.RouteSettings!["GET /a"]).toEqual({
    DetailedMetricsEnabled: true,
    ThrottlingBurstLimit: 3,
    ThrottlingRateLimit: 10000,
  });
  await apigw.deleteRouteSettings({
    ApiId,
    StageName: "entries",
    RouteKey: "GET /a",
  });
  const read = await apigw.getStage({ ApiId, StageName: "entries" });
  expect(Object.keys(read.RouteSettings!)).toEqual(["GET /b"]);
  expectError(
    await failure(
      apigw.deleteRouteSettings({
        ApiId,
        StageName: "entries",
        RouteKey: "GET /a",
      }),
    ),
    AwsPreconditionError,
    {
      kind: "refused",
      code: "NotFoundException",
      status: 404,
      message: "The settings for the Route with key 'GET /a' does not exist",
    },
  );
});
