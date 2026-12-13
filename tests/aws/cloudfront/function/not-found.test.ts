import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  code,
  event,
  failure,
  functions,
  malformed,
  noSuchFunction,
} from "./helpers.ts";

const fn = functions();

// Each call that takes a function's name, made for `Name` with `IfMatch`.
const calls = (Name: string, IfMatch: string) => [
  () => cloudfront.describeFunction({ Name }),
  () => cloudfront.describeFunction({ Name, Stage: "LIVE" }),
  () => cloudfront.getFunction({ Name }),
  () => cloudfront.getFunction({ Name, Stage: "LIVE" }),
  () =>
    cloudfront.updateFunction({
      Name,
      IfMatch,
      FunctionConfig: { Comment: "", Runtime: "cloudfront-js-2.0" },
      FunctionCode: code(),
    }),
  () => cloudfront.publishFunction({ Name, IfMatch }),
  () => cloudfront.testFunction({ Name, IfMatch, EventObject: event }),
  () => cloudfront.deleteFunction({ Name, IfMatch }),
];

test("DeleteFunction removes both copies of a published function at once, and then each call on its name is refused with NoSuchFunctionExists 404", async () => {
  const created = await fn();
  const { Name } = created.FunctionSummary!;
  await cloudfront.publishFunction({ Name, IfMatch: created.ETag });
  await cloudfront.deleteFunction({ Name, IfMatch: created.ETag });
  for (const call of calls(Name, created.ETag)) {
    expectError(await failure(call()), AwsNotFoundError, noSuchFunction);
  }
  const { FunctionList } = await cloudfront.listFunctions({});
  expect(FunctionList!.Items?.map((item) => item.Name)).not.toContain(Name);
});

test("each call on a name that isn't a function's name pattern is refused with MalformedXML before CloudFront looks for the function", async () => {
  for (const call of calls("bad.name", "E3UN6WX5RRO2AG")) {
    expectError(await failure(call()), AwsInvalidInputError, {
      ...malformed,
      message:
        "1 validation error detected: Value 'bad.name' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: [a-zA-Z0-9-_]{1,64}",
    });
  }
});
