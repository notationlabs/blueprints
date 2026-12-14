import { expect, test } from "vitest";
import { AwsAlreadyExistsError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  code,
  failure,
  functions,
  text,
  withoutMetadata,
} from "./helpers.ts";

const fn = functions();

test("CreateFunction with the name of an existing function is refused with FunctionAlreadyExists 409, whether or not the request matches the function, and the function is unchanged", async () => {
  const created = await fn();
  const { Name, FunctionConfig } = created.FunctionSummary!;
  const before = withoutMetadata(await cloudfront.describeFunction({ Name }));
  for (const request of [
    { Name, FunctionConfig, FunctionCode: code() },
    {
      Name,
      FunctionConfig: {
        Comment: "other",
        Runtime: "cloudfront-js-1.0" as const,
      },
      FunctionCode: code("other"),
    },
  ]) {
    expectError(
      await failure(cloudfront.createFunction(request)),
      AwsAlreadyExistsError,
      {
        kind: "already exists",
        code: "FunctionAlreadyExists",
        status: 409,
        message: "UnknownError",
      },
    );
  }
  expect(withoutMetadata(await cloudfront.describeFunction({ Name }))).toEqual(
    before,
  );
  expect(text((await cloudfront.getFunction({ Name })).FunctionCode)).toBe(
    text(code()),
  );
});

test("CreateFunction accepts the Name of a deleted function at once", async () => {
  const created = await fn();
  const { Name } = created.FunctionSummary!;
  await cloudfront.deleteFunction({ Name, IfMatch: created.ETag });
  const again = await fn({ Name });
  expect(again.FunctionSummary!.Name).toBe(Name);
  expect(again.FunctionSummary!.Status).toBe("UNPUBLISHED");
});
