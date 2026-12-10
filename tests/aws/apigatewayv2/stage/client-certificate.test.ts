import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure } from "../helpers.ts";
import { badRequest } from "./helpers.ts";

const create = apis();

test("ClientCertificateId on a stage of an HTTP API is BadRequestException 400 'Client Certificates are currently not supported for APIs with a protocol type of HTTP'", async () => {
  const { ApiId } = await create("stage-cert");
  expectError(
    await failure(
      apigw.createStage({
        ApiId: ApiId!,
        StageName: "cert",
        ClientCertificateId: "abc123",
      }),
    ),
    AwsInvalidInputError,
    badRequest(
      "Client Certificates are currently not supported for APIs with a protocol type of HTTP",
    ),
  );
});

test("on a WebSocket API, a ClientCertificateId that no client certificate has is BadRequestException 400 'Invalid client certificate id specified'", async () => {
  const { ApiId } = await create("stage-cert-ws", {
    ProtocolType: "WEBSOCKET",
    RouteSelectionExpression: "$request.body.action",
  });
  const error = await failure(
    apigw.createStage({
      ApiId: ApiId!,
      StageName: "cert",
      ClientCertificateId: "abc123",
    }),
  );
  expectError(
    error,
    AwsInvalidInputError,
    badRequest("Invalid client certificate id specified"),
  );
  const { Items } = await apigw.getStages({ ApiId: ApiId! });
  expect(Items).toEqual([]);
});
