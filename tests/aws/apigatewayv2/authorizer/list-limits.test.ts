import { beforeAll, expect, test } from "vitest";
import {
  AwsError,
  AwsInvalidInputError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure } from "../helpers.ts";
import { ISSUER, jwtInput, unthrottled } from "./helpers.ts";

const create = apis();
let ApiId: string;
const ids: string[] = [];

// Each test reads the API's 10 authorizers, so that it can run alone.
beforeAll(async () => {
  ApiId = (await unthrottled(() => create("auth-list"))).ApiId!;
  for (let i = 0; i < 10; i++) {
    const { AuthorizerId } = await unthrottled(() =>
      apigw.createAuthorizer(jwtInput(ApiId, `a${i}`)),
    );
    ids.push(AuthorizerId!);
  }
});

test("an API takes 10 authorizers; the 11th is ConflictException 429 'Maximum number of Authorizers for this API has been reached. ...'", async () => {
  expectError(
    await failure(apigw.createAuthorizer(jwtInput(ApiId, "a10"))),
    AwsQuotaExceededError,
    {
      kind: "quota",
      code: "ConflictException",
      status: 429,
      message:
        "Maximum number of Authorizers for this API has been reached. Please contact AWS if you need additional Authorizers.",
    },
  );
});

test("GetAuthorizers with MaxResults '3' answers pages of 3 with a NextToken, and the last page without one; the pages hold each authorizer once", async () => {
  const seen: string[] = [];
  let NextToken: string | undefined;
  let pages = 0;
  do {
    const page = await apigw.getAuthorizers({
      ApiId,
      MaxResults: "3",
      NextToken,
    });
    pages++;
    expect(page.Items!.length).toBeLessThanOrEqual(3);
    if (page.NextToken) expect(page.Items).toHaveLength(3);
    seen.push(...page.Items!.map((a) => a.AuthorizerId!));
    NextToken = page.NextToken;
  } while (NextToken);
  expect(pages).toBe(4);
  expect(seen.sort()).toEqual([...ids].sort());
});

test("GetAuthorizers refuses a MaxResults that isn't a whole number of 0 or more, and answers a NextToken that it didn't give with InternalServerException 500", async () => {
  for (const MaxResults of ["x", "-1"]) {
    expectError(
      await failure(apigw.getAuthorizers({ ApiId, MaxResults })),
      AwsInvalidInputError,
      {
        kind: "invalid input",
        code: "BadRequestException",
        status: 400,
        message: "maxResults must be an integer.",
      },
    );
  }
  expectError(
    await failure(apigw.getAuthorizers({ ApiId, NextToken: "garbage" })),
    AwsError,
    {
      kind: "unknown",
      code: "InternalServerException",
      status: 500,
      message: "Internal server error",
    },
  );
});

test("a JWT authorizer takes 50 audiences; 51 are BadRequestException 'Maximum number of audiences has been reached. ...'", async () => {
  const audiences = (n: number) =>
    Array.from({ length: n }, (_, i) => `audience-${i}`);
  // The API is full, so the audiences are set on one of its authorizers.
  const updated = await apigw.updateAuthorizer({
    ApiId,
    AuthorizerId: ids[0]!,
    JwtConfiguration: { Issuer: ISSUER, Audience: audiences(50) },
  });
  expect(updated.JwtConfiguration!.Audience).toHaveLength(50);
  expectError(
    await failure(
      apigw.updateAuthorizer({
        ApiId,
        AuthorizerId: ids[0]!,
        JwtConfiguration: { Audience: audiences(51) },
      }),
    ),
    AwsQuotaExceededError,
    {
      kind: "quota",
      code: "BadRequestException",
      status: 400,
      message:
        "Maximum number of audiences has been reached. Please contact AWS support if you need additional audiences.",
    },
  );
});
