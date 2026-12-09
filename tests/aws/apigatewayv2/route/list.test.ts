import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, withoutMetadata } from "../helpers.ts";
import { apiFactory, client } from "./helpers.ts";

const createApi = apiFactory();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await createApi("route-list")).ApiId!;
});

test("GetRoutes with MaxResults 1 answers one route a page, with a NextToken until the last page, and the pages hold each route of the API once, as GetRoute reads it", async () => {
  const keys = ["GET /a", "GET /b", "GET /c"];
  for (const RouteKey of keys) {
    await client.createRoute({ ApiId, RouteKey, OperationName: RouteKey });
  }
  const items = [];
  let NextToken: string | undefined;
  let pages = 0;
  do {
    const page = await client.getRoutes({ ApiId, MaxResults: "1", NextToken });
    expect(page.Items!.length).toBeLessThanOrEqual(1);
    items.push(...page.Items!);
    NextToken = page.NextToken;
    pages++;
  } while (NextToken);
  expect(pages).toBeGreaterThanOrEqual(3);
  expect(items.map((r) => r.RouteKey).sort()).toEqual(keys);
  for (const item of items) {
    expect(
      withoutMetadata(await client.getRoute({ ApiId, RouteId: item.RouteId! })),
    ).toEqual(item);
  }
});
