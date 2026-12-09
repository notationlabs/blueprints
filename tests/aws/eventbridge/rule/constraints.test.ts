import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  eb,
  failure,
  name,
  rules,
  ruleValidation,
  testPattern,
} from "../helpers.ts";

const rule = rules();

test("PutRule accepts a Name of 64 characters of A-Z, a-z, 0-9 and . - _", async () => {
  const base = name("Name.ok_");
  const Name = base + "x".repeat(64 - base.length);
  await rule("long", { Name });
  expect((await eb.describeRule({ Name })).Name).toBe(Name);
});

test("PutRule refuses a Name of 65 characters with ValidationException 400 '1 validation error detected: Value '{name}' at 'name' failed to satisfy constraint: Member must have length less than or equal to 64'", async () => {
  const base = name("long");
  // No rule can have the name, so there is nothing to clean up.
  const Name = base + "x".repeat(65 - base.length);
  expectError(
    await failure(eb.putRule({ Name, EventPattern: testPattern })),
    AwsInvalidInputError,
    {
      ...ruleValidation,
      message: `1 validation error detected: Value '${Name}' at 'name' failed to satisfy constraint: Member must have length less than or equal to 64`,
    },
  );
});

test("PutRule, DescribeRule, EnableRule, DisableRule and DeleteRule refuse a Name with a character other than A-Z, a-z, 0-9 and . - _, such as a space or a /, with ValidationException 400 '... at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\.\\-_A-Za-z0-9]+'", async () => {
  for (const Name of ["bp rule", "bp/rule"]) {
    const refused = {
      ...ruleValidation,
      message: `1 validation error detected: Value '${Name}' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\.\\-_A-Za-z0-9]+`,
    };
    for (const call of [
      () => eb.putRule({ Name, EventPattern: testPattern }),
      () => eb.describeRule({ Name }),
      () => eb.enableRule({ Name }),
      () => eb.disableRule({ Name }),
      () => eb.deleteRule({ Name }),
    ]) {
      expectError(await failure(call()), AwsInvalidInputError, refused);
    }
  }
});

test("PutRule, DescribeRule, EnableRule, DisableRule and DeleteRule without a Name are ValidationException 400 '1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null'", async () => {
  const refused = {
    ...ruleValidation,
    message:
      "1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null",
  };
  for (const call of [
    () => eb.putRule({ EventPattern: testPattern } as never),
    () => eb.describeRule({} as never),
    () => eb.enableRule({} as never),
    () => eb.disableRule({} as never),
    () => eb.deleteRule({} as never),
  ]) {
    expectError(await failure(call()), AwsInvalidInputError, refused);
  }
});

test("PutRule refuses a Description of 513 characters with ValidationException 400 of the length, and accepts one of 512", async () => {
  const { Name } = await rule("description", {
    Description: "d".repeat(512),
  });
  expect((await eb.describeRule({ Name })).Description).toHaveLength(512);
  expectError(
    await failure(
      eb.putRule({
        Name,
        EventPattern: testPattern,
        Description: "d".repeat(513),
      }),
    ),
    AwsInvalidInputError,
    {
      ...ruleValidation,
      message:
        "1 validation error detected: Value '{value}' at 'description' failed to satisfy constraint: Member must have length less than or equal to 512",
    },
  );
  expect((await eb.describeRule({ Name })).Description).toHaveLength(512);
});
