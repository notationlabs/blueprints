import { beforeAll, expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure } from "../helpers.ts";
import { apiFactory, client } from "./helpers.ts";

const createApi = apiFactory();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await createApi("route-key")).ApiId!;
});

const malformed = {
  code: "BadRequestException",
  status: 400,
  message:
    'The provided route key is not formatted properly for HTTP protocol. Format should be "[HTTP METHOD] /[RESOURCE PATH]" or "$default"',
};

const invalidPart = {
  code: "BadRequestException",
  status: 400,
  message:
    "One or more path parts appear to be invalid. Parts are validated against this regular expression: ^(\\{[\\w.:-]+\\+?\\}|[a-zA-Z0-9.:_-]+)$",
};

test("an HTTP API takes a method and a path, ANY, path variables, a greedy variable last, $default, and a path that differs only in case; a lowercase method is stored in capitals", async () => {
  const keys = [
    "ANY /pets/{id}",
    "$default",
    "GET /{proxy+}",
    "POST /",
    "HEAD /h",
    "OPTIONS /o",
    "GET /Case",
    "GET /case",
  ];
  for (const RouteKey of keys) {
    const route = await client.createRoute({ ApiId, RouteKey });
    expect(route.RouteKey).toBe(RouteKey);
  }
  const lower = await client.createRoute({ ApiId, RouteKey: "get /lower" });
  expect(lower.RouteKey).toBe("GET /lower");
  const read = await client.getRoute({ ApiId, RouteId: lower.RouteId! });
  expect(read.RouteKey).toBe("GET /lower");
});

test("an HTTP API refuses a route key without a method, without a leading slash, with an unknown method or a WebSocket key, and a path with a space, a query, an empty part, a repeated variable or a greedy variable before the end, on CreateRoute and UpdateRoute, which then changes nothing", async () => {
  const { RouteId } = await client.createRoute({
    ApiId,
    RouteKey: "GET /kept",
  });
  // Each key is sent to CreateRoute and as a change of the route above.
  const refused = async (
    RouteKey: string,
    entry: { code: string; status: number; message: string },
  ) => {
    expectError(
      await failure(client.createRoute({ ApiId, RouteKey })),
      AwsInvalidInputError,
      entry,
    );
    expectError(
      await failure(client.updateRoute({ ApiId, RouteId: RouteId!, RouteKey })),
      AwsInvalidInputError,
      entry,
    );
  };
  for (const RouteKey of ["/pets", "GET pets", "FOO /x", "$connect"]) {
    await refused(RouteKey, malformed);
  }
  for (const RouteKey of ["GET /a b", "PATCH /x?y=1"]) {
    await refused(RouteKey, invalidPart);
  }
  await refused("GET /a/", {
    code: "BadRequestException",
    status: 400,
    message: "Part of the given route key path is empty",
  });
  await refused("GET /{a}/{a}", {
    code: "BadRequestException",
    status: 400,
    message: "Route key's path should not reuse the same variable {a}",
  });
  await refused("GET /a/{proxy+}/b", {
    code: "BadRequestException",
    status: 400,
    message: "Greedy variables may only be in last position of route key",
  });
  expect((await client.getRoute({ ApiId, RouteId: RouteId! })).RouteKey).toBe(
    "GET /kept",
  );
});

test("CreateRoute with the route key of another route of the API, with the same input, with other values, or with the method in lowercase, is ConflictException 409 and creates nothing", async () => {
  const first = await client.createRoute({ ApiId, RouteKey: "GET /dup" });
  for (const input of [
    { RouteKey: "GET /dup" },
    { RouteKey: "GET /dup", OperationName: "other" },
    { RouteKey: "get /dup" },
  ]) {
    expectError(
      await failure(client.createRoute({ ApiId, ...input })),
      AwsAlreadyExistsError,
      {
        code: "ConflictException",
        status: 409,
        message: "Route with key GET /dup already exists for this API",
      },
    );
  }
  const { Items } = await client.getRoutes({ ApiId });
  expect(Items!.filter((r) => r.RouteKey === "GET /dup")).toEqual([
    expect.objectContaining({ RouteId: first.RouteId }),
  ]);
});

test("UpdateRoute changes the route key and keeps the RouteId; to the key of another route it is ConflictException 409 and changes nothing, and to the route's own key it succeeds", async () => {
  const a = await client.createRoute({ ApiId, RouteKey: "GET /before" });
  const b = await client.createRoute({ ApiId, RouteKey: "GET /other" });
  const moved = await client.updateRoute({
    ApiId,
    RouteId: a.RouteId!,
    RouteKey: "POST /after",
  });
  expect(moved).toMatchObject({ RouteId: a.RouteId, RouteKey: "POST /after" });
  expectError(
    await failure(
      client.updateRoute({
        ApiId,
        RouteId: b.RouteId!,
        RouteKey: "POST /after",
      }),
    ),
    AwsAlreadyExistsError,
    {
      code: "ConflictException",
      status: 409,
      message: "Route with key POST /after already exists for this API",
    },
  );
  expect((await client.getRoute({ ApiId, RouteId: b.RouteId! })).RouteKey).toBe(
    "GET /other",
  );
  const same = await client.updateRoute({
    ApiId,
    RouteId: b.RouteId!,
    RouteKey: "GET /other",
  });
  expect(same.RouteKey).toBe("GET /other");
});
