import { beforeAll, expect, test } from "vitest";
import {
  AwsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apis, failure, withoutMetadata } from "../helpers.ts";
import { apigw, httpProxy, retrying } from "./helpers.ts";

const create = apis();
let ApiId: string;
const created: Record<string, unknown>[] = [];

beforeAll(async () => {
  ApiId = (await retrying(() => create("integ-list"))).ApiId!;
  for (const Description of ["a", "b", "c"]) {
    created.push(withoutMetadata(await httpProxy(ApiId, { Description })));
  }
});

test("GetIntegrations with MaxResults 1 answers one integration a page, each as CreateIntegration answered it, in the order of their IDs, with a NextToken on each page but the last", async () => {
  const pages: Record<string, unknown>[][] = [];
  let NextToken: string | undefined;
  do {
    const page = await apigw.getIntegrations({
      ApiId,
      MaxResults: "1",
      NextToken,
    });
    pages.push(page.Items ?? []);
    NextToken = page.NextToken;
  } while (NextToken);
  expect(pages.map((items) => items.length)).toEqual([1, 1, 1]);
  const byId = [...created].sort((a, b) =>
    String(a.IntegrationId).localeCompare(String(b.IntegrationId)),
  );
  expect(pages.flat()).toEqual(byId);
});

test("GetIntegrations without MaxResults, or with MaxResults 0, answers every integration on one page without a NextToken", async () => {
  for (const MaxResults of [undefined, "0"]) {
    const page = await apigw.getIntegrations({ ApiId, MaxResults });
    expect(page.Items).toHaveLength(3);
    expect(page.NextToken).toBeUndefined();
  }
});

test("GetIntegrations with MaxResults that isn't an integer is BadRequestException 400 'maxResults must be an integer.', and with a NextToken that it didn't answer is InternalServerException 500 'Internal server error'", async () => {
  expectError(
    await failure(apigw.getIntegrations({ ApiId, MaxResults: "abc" })),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "maxResults must be an integer.",
    },
  );
  expectError(
    await failure(apigw.getIntegrations({ ApiId, NextToken: "garbage" })),
    AwsError,
    {
      kind: "unknown",
      code: "InternalServerException",
      status: 500,
      message: "Internal server error",
    },
  );
});
