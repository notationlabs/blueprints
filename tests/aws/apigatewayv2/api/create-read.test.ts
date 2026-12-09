import { expect, test } from "vitest";
import { apigw, region, withoutMetadata } from "../helpers.ts";
import { apiFactory, listed } from "./helpers.ts";

const { createApi } = apiFactory();

test("CreateApi of an HTTP API with only Name and ProtocolType answers the defaults, a CreatedDate of whole seconds, and no Tags; GetApi and GetApis read the same at once, with Tags {}", async () => {
  const created = withoutMetadata(await createApi("defaults"));
  const ApiId = created.ApiId!;
  expect(ApiId).toMatch(/^[a-z0-9]{10}$/);
  expect(created.CreatedDate).toBeInstanceOf(Date);
  expect(created.CreatedDate.getMilliseconds()).toBe(0);
  const defaults = {
    ApiEndpoint: `https://${ApiId}.execute-api.${region}.amazonaws.com`,
    ApiId,
    ApiKeySelectionExpression: "$request.header.x-api-key",
    CreatedDate: created.CreatedDate,
    DisableExecuteApiEndpoint: false,
    IpAddressType: "ipv4",
    Name: created.Name,
    ProtocolType: "HTTP",
    RouteSelectionExpression: "$request.method $request.path",
  };
  expect(created).toEqual(defaults);
  const read = withoutMetadata(await apigw.getApi({ ApiId }));
  expect(read).toEqual({ ...defaults, Tags: {} });
  expect(await listed(ApiId)).toEqual({ ...defaults, Tags: {} });
});

test("CreateApi of a WebSocket API answers a wss:// endpoint and the defaults, with the RouteSelectionExpression as given", async () => {
  const created = withoutMetadata(
    await createApi("ws", {
      ProtocolType: "WEBSOCKET",
      RouteSelectionExpression: "$request.body.action",
    }),
  );
  const ApiId = created.ApiId!;
  expect(created).toEqual({
    ApiEndpoint: `wss://${ApiId}.execute-api.${region}.amazonaws.com`,
    ApiId,
    ApiKeySelectionExpression: "$request.header.x-api-key",
    CreatedDate: created.CreatedDate,
    DisableExecuteApiEndpoint: false,
    IpAddressType: "ipv4",
    Name: created.Name,
    ProtocolType: "WEBSOCKET",
    RouteSelectionExpression: "$request.body.action",
  });
});

test("CreateApi stores Description, Version, DisableExecuteApiEndpoint, IpAddressType, Tags and CorsConfiguration, and answers and reads them as given, with the ApiEndpoint also when DisableExecuteApiEndpoint is true", async () => {
  const input = {
    Description: "d",
    Version: "1",
    DisableExecuteApiEndpoint: true,
    IpAddressType: "dualstack" as const,
    Tags: { k: "v" },
    CorsConfiguration: {
      AllowOrigins: ["https://a.example", "https://b.example"],
      MaxAge: 300,
    },
  };
  const created = withoutMetadata(await createApi("full", input));
  expect(created).toMatchObject(input);
  expect(created.ApiEndpoint).toBe(
    `https://${created.ApiId}.execute-api.${region}.amazonaws.com`,
  );
  const read = withoutMetadata(await apigw.getApi({ ApiId: created.ApiId! }));
  expect(read).toEqual(created);
});
