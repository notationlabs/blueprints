import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure } from "../helpers.ts";
import {
  apiFactory,
  client,
  jwtAuthorizer,
  requestAuthorizer,
} from "./helpers.ts";

const createApi = apiFactory();
let ApiId: string;
let jwt: string;
let request: string;

beforeAll(async () => {
  ApiId = (await createApi("route-auth")).ApiId!;
  jwt = await jwtAuthorizer(ApiId);
  request = await requestAuthorizer(ApiId);
});

const badRequest = (message: string) => ({
  code: "BadRequestException",
  status: 400,
  message,
});

const needsJwt = badRequest(
  "Invalid authorizer ID specified. Setting the authorization type to JWT requires a valid JWT authorizer.",
);
const needsCustom = badRequest(
  "Invalid authorizer ID specified. Setting the authorization type to CUSTOM or COGNITO_USER_POOLS requires a valid authorizer.",
);
const scopesNeedJwt = badRequest(
  "Invalid Route authorization type specified. Authorization Scopes are only valid for COGNITO_USER_POOLS and JWT authorization types",
);

test("JWT takes a JWT authorizer, with or without scopes, CUSTOM takes a REQUEST authorizer, and AWS_IAM needs no authorizer", async () => {
  const withScopes = await client.createRoute({
    ApiId,
    RouteKey: "GET /jwt",
    AuthorizationType: "JWT",
    AuthorizerId: jwt,
    AuthorizationScopes: ["read", "write"],
  });
  expect(
    await client.getRoute({ ApiId, RouteId: withScopes.RouteId! }),
  ).toMatchObject({
    AuthorizationType: "JWT",
    AuthorizerId: jwt,
    AuthorizationScopes: ["read", "write"],
  });
  const noScopes = await client.createRoute({
    ApiId,
    RouteKey: "GET /jwt-only",
    AuthorizationType: "JWT",
    AuthorizerId: jwt,
  });
  expect(noScopes).not.toHaveProperty("AuthorizationScopes");
  const custom = await client.createRoute({
    ApiId,
    RouteKey: "GET /custom",
    AuthorizationType: "CUSTOM",
    AuthorizerId: request,
  });
  expect(custom).toMatchObject({
    AuthorizationType: "CUSTOM",
    AuthorizerId: request,
  });
  const iam = await client.createRoute({
    ApiId,
    RouteKey: "GET /iam",
    AuthorizationType: "AWS_IAM",
  });
  expect(iam.AuthorizationType).toBe("AWS_IAM");
});

test("JWT and CUSTOM without an authorizer, with an authorizer the API doesn't have, or with an authorizer of the other type, are BadRequestException 400", async () => {
  const cases = [
    [{ AuthorizationType: "JWT" }, needsJwt],
    [{ AuthorizationType: "JWT", AuthorizerId: "abcdef" }, needsJwt],
    [{ AuthorizationType: "JWT", AuthorizerId: request }, needsJwt],
    [{ AuthorizationType: "CUSTOM" }, needsCustom],
    [{ AuthorizationType: "CUSTOM", AuthorizerId: "abcdef" }, needsCustom],
    [{ AuthorizationType: "CUSTOM", AuthorizerId: jwt }, needsCustom],
  ] as const;
  for (const [input, entry] of cases) {
    expectError(
      await failure(
        client.createRoute({ ApiId, RouteKey: "GET /x", ...input }),
      ),
      AwsInvalidInputError,
      entry,
    );
  }
});

test("AuthorizationScopes with NONE or CUSTOM are BadRequestException 400", async () => {
  expectError(
    await failure(
      client.createRoute({
        ApiId,
        RouteKey: "GET /s",
        AuthorizationScopes: ["a"],
      }),
    ),
    AwsInvalidInputError,
    scopesNeedJwt,
  );
  expectError(
    await failure(
      client.createRoute({
        ApiId,
        RouteKey: "GET /s",
        AuthorizationType: "CUSTOM",
        AuthorizerId: request,
        AuthorizationScopes: ["a"],
      }),
    ),
    AwsInvalidInputError,
    scopesNeedJwt,
  );
});

test("an AuthorizerId with NONE or with no AuthorizationType is taken and not stored", async () => {
  for (const input of [{ AuthorizationType: "NONE" as const }, {}]) {
    const route = await client.createRoute({
      ApiId,
      RouteKey: `GET /ignored-${Object.keys(input).length}`,
      AuthorizerId: jwt,
      ...input,
    });
    expect(route.AuthorizationType).toBe("NONE");
    expect(
      await client.getRoute({ ApiId, RouteId: route.RouteId! }),
    ).not.toHaveProperty("AuthorizerId");
  }
});

test("10 scopes are taken; 11 are ConflictException 429 'Maximum number of Scopes for this route has been reached.' on CreateRoute and UpdateRoute, which change nothing", async () => {
  const scopes = (n: number) => Array.from({ length: n }, (_, i) => `s${i}`);
  const route = await client.createRoute({
    ApiId,
    RouteKey: "GET /ten",
    AuthorizationType: "JWT",
    AuthorizerId: jwt,
    AuthorizationScopes: scopes(10),
  });
  expect(route.AuthorizationScopes).toHaveLength(10);
  const quota = {
    code: "ConflictException",
    status: 429,
    message: "Maximum number of Scopes for this route has been reached.",
  };
  expectError(
    await failure(
      client.createRoute({
        ApiId,
        RouteKey: "GET /eleven",
        AuthorizationType: "JWT",
        AuthorizerId: jwt,
        AuthorizationScopes: scopes(11),
      }),
    ),
    AwsQuotaExceededError,
    quota,
  );
  expectError(
    await failure(
      client.updateRoute({
        ApiId,
        RouteId: route.RouteId!,
        AuthorizationScopes: scopes(11),
      }),
    ),
    AwsQuotaExceededError,
    quota,
  );
  expect(
    (await client.getRoute({ ApiId, RouteId: route.RouteId! }))
      .AuthorizationScopes,
  ).toEqual(scopes(10));
  const { Items } = await client.getRoutes({ ApiId });
  expect(Items!.map((item) => item.RouteKey)).not.toContain("GET /eleven");
});

test("UpdateRoute with only an AuthorizationType that needs an authorizer, or only an AuthorizerId, on a route without one, is BadRequestException 400; with both it sets them", async () => {
  const { RouteId } = await client.createRoute({ ApiId, RouteKey: "GET /upd" });
  expectError(
    await failure(
      client.updateRoute({
        ApiId,
        RouteId: RouteId!,
        AuthorizationType: "CUSTOM",
      }),
    ),
    AwsInvalidInputError,
    needsCustom,
  );
  expectError(
    await failure(
      client.updateRoute({ ApiId, RouteId: RouteId!, AuthorizerId: request }),
    ),
    AwsInvalidInputError,
    badRequest("Unable to update route. Authorizer type is invalid or null."),
  );
  const set = await client.updateRoute({
    ApiId,
    RouteId: RouteId!,
    AuthorizationType: "CUSTOM",
    AuthorizerId: request,
  });
  expect(set).toMatchObject({
    AuthorizationType: "CUSTOM",
    AuthorizerId: request,
  });
});

test("UpdateRoute to NONE or AWS_IAM of a route with scopes is BadRequestException 400 unless it also sends an empty list of scopes; then it removes the AuthorizerId and the scopes", async () => {
  for (const AuthorizationType of ["NONE", "AWS_IAM"] as const) {
    const { RouteId } = await client.createRoute({
      ApiId,
      RouteKey: `GET /to-${AuthorizationType}`,
      AuthorizationType: "JWT",
      AuthorizerId: jwt,
      AuthorizationScopes: ["read"],
    });
    expectError(
      await failure(
        client.updateRoute({ ApiId, RouteId: RouteId!, AuthorizationType }),
      ),
      AwsInvalidInputError,
      scopesNeedJwt,
    );
    await client.updateRoute({
      ApiId,
      RouteId: RouteId!,
      AuthorizationType,
      AuthorizationScopes: [],
    });
    const read = await client.getRoute({ ApiId, RouteId: RouteId! });
    expect(read.AuthorizationType).toBe(AuthorizationType);
    expect(read).not.toHaveProperty("AuthorizerId");
    expect(read).not.toHaveProperty("AuthorizationScopes");
  }
});

test("UpdateRoute with an empty list of scopes removes the scopes and keeps the authorizer", async () => {
  const { RouteId } = await client.createRoute({
    ApiId,
    RouteKey: "GET /no-scopes",
    AuthorizationType: "JWT",
    AuthorizerId: jwt,
    AuthorizationScopes: ["read"],
  });
  await client.updateRoute({
    ApiId,
    RouteId: RouteId!,
    AuthorizationScopes: [],
  });
  const read = await client.getRoute({ ApiId, RouteId: RouteId! });
  expect(read).toMatchObject({ AuthorizationType: "JWT", AuthorizerId: jwt });
  expect(read).not.toHaveProperty("AuthorizationScopes");
});

test("DeleteAuthorizer of an authorizer that a route uses is ConflictException 409, which names the authorizer and a route; once no route uses it, it can be deleted", async () => {
  const AuthorizerId = await jwtAuthorizer(ApiId, "in-use");
  const { RouteId } = await client.createRoute({
    ApiId,
    RouteKey: "GET /uses",
    AuthorizationType: "JWT",
    AuthorizerId,
  });
  const refused = await failure(
    client.deleteAuthorizer({ ApiId, AuthorizerId }),
  );
  // The error is DeleteAuthorizer's, which the authorizer's blueprint
  // classifies, so only its code, status and message are checked here.
  expect(refused).toMatchObject({ code: "ConflictException", status: 409 });
  expect(refused.message).toBe(
    "Cannot delete authorizer 'in-use', is referenced in route: GET /uses",
  );
  await client.updateRoute({
    ApiId,
    RouteId: RouteId!,
    AuthorizationType: "NONE",
  });
  await client.deleteAuthorizer({ ApiId, AuthorizerId });
});
