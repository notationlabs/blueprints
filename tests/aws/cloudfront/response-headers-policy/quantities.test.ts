import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  config,
  cors,
  failure,
  policies,
  readConfig,
} from "./helpers.ts";

const create = policies();

const inconsistent = {
  kind: "invalid input",
  code: "InconsistentQuantities",
  status: 400,
  message:
    "The specified quantity of {list} ({quantity}) does not match the actual quantity supplied ({count}).",
};

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse a list whose Quantity isn't the number of its Items with InconsistentQuantities, naming the list, and change nothing", async () => {
  const created = await create({ Comment: "before" });
  const { Id } = created.ResponseHeadersPolicy;
  const before = await readConfig(Id);
  const mismatched: Partial<ReturnType<typeof config>>[] = [
    {
      CustomHeadersConfig: {
        Quantity: 2,
        Items: [{ Header: "x-a", Value: "a", Override: false }],
      },
    },
    { RemoveHeadersConfig: { Quantity: 0, Items: [{ Header: "x-a" }] } },
    {
      CorsConfig: cors({
        AccessControlAllowOrigins: {
          Quantity: 2,
          Items: ["https://a.example.com"],
        },
      }),
    },
  ];
  const messages: string[] = [];
  for (const overrides of mismatched) {
    const sent = config(overrides);
    const refused = await failure(
      cloudfront.createResponseHeadersPolicy({
        ResponseHeadersPolicyConfig: sent,
      }),
    );
    expectError(refused, AwsInvalidInputError, inconsistent);
    const listed = await cloudfront.listResponseHeadersPolicies({
      Type: "custom",
    });
    expect(
      listed.ResponseHeadersPolicyList.Items?.map(
        (item) => item.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name,
      ) ?? [],
    ).not.toContain(sent.Name);
    const updated = await failure(
      cloudfront.updateResponseHeadersPolicy({
        Id,
        IfMatch: created.ETag,
        ResponseHeadersPolicyConfig: config({
          ...overrides,
          Name: before.Name,
        }),
      }),
    );
    expectError(updated, AwsInvalidInputError, inconsistent);
    messages.push(refused.message, updated.message);
  }
  expect(messages).toEqual(
    [
      "The specified quantity of Custom Headers (2) does not match the actual quantity supplied (1).",
      "The specified quantity of Remove Headers (0) does not match the actual quantity supplied (1).",
      "The specified quantity of Allow Origin (2) does not match the actual quantity supplied (1).",
    ].flatMap((message) => [message, message]),
  );
  const after = await cloudfront.getResponseHeadersPolicyConfig({ Id });
  expect(after.ResponseHeadersPolicyConfig).toEqual(before);
  expect(after.ETag).toBe(created.ETag);
});
