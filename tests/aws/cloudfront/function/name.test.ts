import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  failure,
  functionInput,
  functions,
  malformed,
} from "./helpers.ts";

const fn = functions();

test("a Name of 64 characters of letters, digits, - and _ is accepted", async () => {
  const Name = `${name("fn")}_`.padEnd(64, "x");
  const created = await fn({ Name });
  expect(created.FunctionSummary!.Name).toBe(Name);
});

test("CreateFunction refuses a Name of 65 characters, an empty Name, or a Name with another character, with MalformedXML", async () => {
  const long = name("fn").padEnd(65, "x");
  const dotted = `${name("fn")}.x`;
  for (const [Name, message] of [
    [
      long,
      `2 validation errors detected: Value '${long}' at 'name' failed to satisfy constraint: Member must have length less than or equal to 64; Value '${long}' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: [a-zA-Z0-9-_]{1,64}`,
    ],
    [
      "",
      "2 validation errors detected: Value '' at 'name' failed to satisfy constraint: Member must have length greater than or equal to 1; Value '' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: [a-zA-Z0-9-_]{1,64}",
    ],
    [
      dotted,
      `1 validation error detected: Value '${dotted}' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: [a-zA-Z0-9-_]{1,64}`,
    ],
  ]) {
    fn.track(Name);
    const error = await failure(
      cloudfront.createFunction(functionInput({ Name })),
    );
    expectError(error, AwsInvalidInputError, malformed);
    expect(error.message).toBe(message);
  }
});

test("CreateFunction without Name is refused with MalformedXML that the member must not be null", async () => {
  const { Name: _, ...input } = functionInput();
  const error = await failure(cloudfront.createFunction(input as never));
  expectError(error, AwsInvalidInputError, {
    ...malformed,
    message:
      "1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null",
  });
});
