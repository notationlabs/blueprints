import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, failure } from "../helpers.ts";
import { apiFactory } from "./helpers.ts";

const { createApi } = apiFactory();

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

test("GetApis with MaxResults '1' answers one API a page, with a NextToken while there are more, and the pages list each API once", async () => {
  const ids = [
    (await createApi("list-a")).ApiId!,
    (await createApi("list-b")).ApiId!,
  ];
  const seen: string[] = [];
  let NextToken: string | undefined;
  do {
    const page = await apigw.getApis({ MaxResults: "1", NextToken });
    expect(page.Items!.length).toBeLessThanOrEqual(1);
    seen.push(...page.Items!.map((item) => item.ApiId!));
    NextToken = page.NextToken;
  } while (NextToken);
  for (const id of ids) expect(seen.filter((s) => s === id)).toHaveLength(1);
});

test("GetApis takes MaxResults '0'; one that isn't a whole number of 0 or more is BadRequestException 'maxResults must be an integer.', and a made-up NextToken 'Invalid position parameter'", async () => {
  expect(Array.isArray((await apigw.getApis({ MaxResults: "0" })).Items)).toBe(
    true,
  );
  for (const MaxResults of ["abc", "-1"]) {
    expectError(
      await failure(apigw.getApis({ MaxResults })),
      AwsInvalidInputError,
      invalid("maxResults must be an integer."),
    );
  }
  expectError(
    await failure(apigw.getApis({ NextToken: "nope" })),
    AwsInvalidInputError,
    invalid("Invalid position parameter"),
  );
});
