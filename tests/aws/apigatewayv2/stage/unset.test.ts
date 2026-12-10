import {
  APIGatewayClient,
  DeleteClientCertificateCommand,
  GenerateClientCertificateCommand,
} from "@aws-sdk/client-api-gateway";
import { UpdateStageCommand } from "@aws-sdk/client-apigatewayv2";
import { afterAll, beforeAll, expect, test } from "vitest";
import { guardedSdk } from "../guard.ts";
import { apigw, apis, name, region } from "../helpers.ts";

// Client certificates belong to the account, not to an API, and API Gateway
// v1's client makes them. A certificate that a stage uses can't be deleted,
// and vitest runs afterAll hooks in the reverse order of registration, so this
// hook is registered before `apis()`'s and runs after it deletes the APIs.
const v1 = new APIGatewayClient({ region });
const certificates: string[] = [];
afterAll(async () => {
  for (const clientCertificateId of certificates) {
    await v1.send(new DeleteClientCertificateCommand({ clientCertificateId }));
  }
});

const create = apis();

// The SDK leaves a null member out of the request, so this client sends
// UpdateStage with the body that `replaceBody` makes of the SDK's.
const raw = guardedSdk({ region });
let replaceBody: ((body: Record<string, unknown>) => void) | undefined;
raw.middlewareStack.add(
  (next) => async (args) => {
    const request = args.request as {
      body?: Uint8Array | string;
      headers: Record<string, string>;
    };
    if (replaceBody && request.body !== undefined) {
      const body = JSON.parse(
        typeof request.body === "string"
          ? request.body
          : new TextDecoder().decode(request.body),
      );
      replaceBody(body);
      request.body = JSON.stringify(body);
      request.headers["content-length"] = String(
        Buffer.byteLength(request.body),
      );
    }
    return next(args);
  },
  { step: "build", name: "replaceBody" },
);

// Sends UpdateStage of the stage with `body` as the whole request body.
async function updateWithBody(
  ApiId: string,
  StageName: string,
  body: Record<string, unknown>,
) {
  replaceBody = (sent) => {
    for (const key of Object.keys(sent)) delete sent[key];
    Object.assign(sent, body);
  };
  try {
    // The SDK sends a body only when the input has a member for it.
    return await raw.send(
      new UpdateStageCommand({ ApiId, StageName, Description: "replaced" }),
    );
  } finally {
    replaceBody = undefined;
  }
}

let ApiId: string;
let webSocketApiId: string;

beforeAll(async () => {
  ApiId = (await create("stage-unset")).ApiId!;
  webSocketApiId = (
    await create("stage-unset-ws", {
      ProtocolType: "WEBSOCKET",
      RouteSelectionExpression: "$request.body.action",
    })
  ).ApiId!;
});

test("UpdateStage with ClientCertificateId '' removes the client certificate of a WebSocket API's stage, and GetStage reads the stage without it at once", async () => {
  const { clientCertificateId } = await v1.send(
    new GenerateClientCertificateCommand({ description: name("cert") }),
  );
  certificates.push(clientCertificateId!);
  const created = await apigw.createStage({
    ApiId: webSocketApiId,
    StageName: "cert",
    ClientCertificateId: clientCertificateId!,
  });
  expect(created.ClientCertificateId).toBe(clientCertificateId);
  const updated = await apigw.updateStage({
    ApiId: webSocketApiId,
    StageName: "cert",
    ClientCertificateId: "",
  });
  expect(updated).not.toHaveProperty("ClientCertificateId");
  const read = await apigw.getStage({
    ApiId: webSocketApiId,
    StageName: "cert",
  });
  expect(read).not.toHaveProperty("ClientCertificateId");
});

test("UpdateStage with Description null leaves the description as it was", async () => {
  await apigw.createStage({ ApiId, StageName: "describe", Description: "d" });
  const answer = await updateWithBody(ApiId, "describe", { description: null });
  expect(answer.Description).toBe("d");
  const read = await apigw.getStage({ ApiId, StageName: "describe" });
  expect(read.Description).toBe("d");
});

test("UpdateStage can't remove the throttling limits of DefaultRouteSettings: DefaultRouteSettings {} or null, and limits of null, leave the limits as they were", async () => {
  const limits = { ThrottlingBurstLimit: 20, ThrottlingRateLimit: 10 };
  await apigw.createStage({
    ApiId,
    StageName: "limits",
    DefaultRouteSettings: limits,
  });
  const expected = { DetailedMetricsEnabled: false, ...limits };
  const empty = await apigw.updateStage({
    ApiId,
    StageName: "limits",
    DefaultRouteSettings: {},
  });
  expect(empty.DefaultRouteSettings).toEqual(expected);
  for (const body of [
    { defaultRouteSettings: null },
    {
      defaultRouteSettings: {
        throttlingBurstLimit: null,
        throttlingRateLimit: null,
      },
    },
  ]) {
    const answer = await updateWithBody(ApiId, "limits", body);
    expect(answer.DefaultRouteSettings).toEqual(expected);
  }
  const read = await apigw.getStage({ ApiId, StageName: "limits" });
  expect(read.DefaultRouteSettings).toEqual(expected);
});

test("UpdateStage with DetailedMetricsEnabled false, and on a WebSocket API with DataTraceEnabled false and LoggingLevel OFF, gives DefaultRouteSettings back the values that a new stage has", async () => {
  const created = await apigw.createStage({ ApiId, StageName: "metrics" });
  await apigw.updateStage({
    ApiId,
    StageName: "metrics",
    DefaultRouteSettings: { DetailedMetricsEnabled: true },
  });
  const reset = await apigw.updateStage({
    ApiId,
    StageName: "metrics",
    DefaultRouteSettings: { DetailedMetricsEnabled: false },
  });
  expect(reset.DefaultRouteSettings).toEqual(created.DefaultRouteSettings);

  const webSocket = await apigw.createStage({
    ApiId: webSocketApiId,
    StageName: "trace",
  });
  expect(webSocket.DefaultRouteSettings).toEqual({
    DataTraceEnabled: false,
    DetailedMetricsEnabled: false,
    LoggingLevel: "OFF",
  });
  await apigw.updateStage({
    ApiId: webSocketApiId,
    StageName: "trace",
    DefaultRouteSettings: {
      DataTraceEnabled: true,
      DetailedMetricsEnabled: true,
    },
  });
  const webSocketReset = await apigw.updateStage({
    ApiId: webSocketApiId,
    StageName: "trace",
    DefaultRouteSettings: {
      DataTraceEnabled: false,
      DetailedMetricsEnabled: false,
      LoggingLevel: "OFF",
    },
  });
  expect(webSocketReset.DefaultRouteSettings).toEqual(
    webSocket.DefaultRouteSettings,
  );
  const read = await apigw.getStage({
    ApiId: webSocketApiId,
    StageName: "trace",
  });
  expect(read.DefaultRouteSettings).toEqual(webSocket.DefaultRouteSettings);
});

test("DefaultRouteSettings with one throttling limit reads the other as the account's limit: a burst limit of 5000 or a rate limit of 10000", async () => {
  for (const [id, StageName] of [
    [ApiId, "one"],
    [webSocketApiId, "one"],
  ] as const) {
    const burst = await apigw.createStage({
      ApiId: id,
      StageName: `${StageName}-burst`,
      DefaultRouteSettings: { ThrottlingBurstLimit: 3 },
    });
    expect(burst.DefaultRouteSettings).toMatchObject({
      ThrottlingBurstLimit: 3,
      ThrottlingRateLimit: 10000,
    });
    const rate = await apigw.createStage({
      ApiId: id,
      StageName: `${StageName}-rate`,
      DefaultRouteSettings: { ThrottlingRateLimit: 3 },
    });
    expect(rate.DefaultRouteSettings).toMatchObject({
      ThrottlingBurstLimit: 5000,
      ThrottlingRateLimit: 3,
    });
  }
});
