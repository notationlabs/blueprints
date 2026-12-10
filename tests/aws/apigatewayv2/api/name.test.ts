import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, name } from "../helpers.ts";
import { apiFactory } from "./helpers.ts";

const { createApi, refusedCreate } = apiFactory();

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

test("two APIs can have the same Name: each CreateApi makes a new API with its own ApiId", async () => {
  const Name = name("same");
  const first = await createApi("same", { Name });
  const second = await createApi("same", { Name });
  expect(second.ApiId).not.toBe(first.ApiId);
  expect((await apigw.getApi({ ApiId: first.ApiId! })).Name).toBe(Name);
  expect((await apigw.getApi({ ApiId: second.ApiId! })).Name).toBe(Name);
});

test("a Name of 700 bytes is accepted and one of 701 is BadRequestException 'API name must be under 700 bytes.', counting a 2-byte character twice", async () => {
  await createApi("700", { Name: "é".repeat(350) });
  const entry = invalid("API name must be under 700 bytes.");
  expectError(
    await refusedCreate({ Name: "a".repeat(701), ProtocolType: "HTTP" }),
    AwsInvalidInputError,
    entry,
  );
  expectError(
    await refusedCreate({ Name: "é".repeat(351), ProtocolType: "HTTP" }),
    AwsInvalidInputError,
    entry,
  );
});

test("CreateApi without Name is BadRequestException 'Invalid API name specified'", async () => {
  expectError(
    await refusedCreate({ ProtocolType: "HTTP" }),
    AwsInvalidInputError,
    invalid("Invalid API name specified"),
  );
});

test("a Description of 10000 characters and a Version of 1000 are stored, though the API model gives at most 1024 and 64", async () => {
  const { ApiId } = await createApi("lengths");
  const updated = await apigw.updateApi({
    ApiId: ApiId!,
    Description: "d".repeat(10000),
    Version: "v".repeat(1000),
  });
  expect(updated.Description).toHaveLength(10000);
  expect(updated.Version).toHaveLength(1000);
});
