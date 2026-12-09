import { beforeAll, expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure } from "../helpers.ts";
import {
  accountId,
  jwtInput,
  missingFunctionUri,
  unthrottled,
} from "./helpers.ts";

const create = apis();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await unthrottled(() => create("auth-in-use"))).ApiId!;
});

test("DeleteAuthorizer of an authorizer that a route uses is ConflictException 409 'Cannot delete authorizer '{Name}', is referenced in route: {RouteKey}' and deletes nothing; after the route stops using it, the delete succeeds", async () => {
  const { AuthorizerId } = await apigw.createAuthorizer(
    jwtInput(ApiId, "used"),
  );
  const route = await apigw.createRoute({
    ApiId,
    RouteKey: "GET /used",
    AuthorizationType: "JWT",
    AuthorizerId,
  });
  const error = await failure(
    apigw.deleteAuthorizer({ ApiId, AuthorizerId: AuthorizerId! }),
  );
  expectError(error, AwsPreconditionError, {
    kind: "refused",
    code: "ConflictException",
    status: 409,
    message:
      "Cannot delete authorizer '{Name}', is referenced in route: {RouteKey}",
  });
  expect(error.message).toBe(
    "Cannot delete authorizer 'used', is referenced in route: GET /used",
  );
  await apigw.getAuthorizer({ ApiId, AuthorizerId: AuthorizerId! });
  await apigw.updateRoute({
    ApiId,
    RouteId: route.RouteId!,
    AuthorizationType: "NONE",
  });
  await apigw.deleteAuthorizer({ ApiId, AuthorizerId: AuthorizerId! });
});

test("UpdateAuthorizer changes a JWT authorizer that a JWT route uses to REQUEST, and the route keeps AuthorizationType JWT", async () => {
  const { AuthorizerId } = await apigw.createAuthorizer(
    jwtInput(ApiId, "retyped"),
  );
  const route = await apigw.createRoute({
    ApiId,
    RouteKey: "GET /retyped",
    AuthorizationType: "JWT",
    AuthorizerId,
  });
  const updated = await apigw.updateAuthorizer({
    ApiId,
    AuthorizerId: AuthorizerId!,
    AuthorizerType: "REQUEST",
    AuthorizerUri: missingFunctionUri(await accountId()),
    AuthorizerPayloadFormatVersion: "2.0",
  });
  expect(updated.AuthorizerType).toBe("REQUEST");
  const read = await apigw.getRoute({ ApiId, RouteId: route.RouteId! });
  expect(read.AuthorizationType).toBe("JWT");
  expect(read.AuthorizerId).toBe(AuthorizerId);
});
