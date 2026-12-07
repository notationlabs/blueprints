import { randomBytes } from "node:crypto";
import { afterAll, expect, test } from "vitest";
import {
  describe as read,
  destroy,
  failure,
  groupName,
  logs,
} from "./helpers.ts";
import {
  AwsInvalidInputError,
  type CreateLogGroupInput,
} from "../../../../blueprints/aws/cloudwatch-logs/index.ts";
import { expectError } from "../../../helpers.ts";

// Only names that the service could accept go here. `destroy` throws on a name
// that fails validation.
const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

const create = (input: CreateLogGroupInput) => logs.createLogGroup(input);
const createError = async (input: CreateLogGroupInput) =>
  failure(create(input));

// An entry of CreateLogGroup that refuses the name.
function refused(message: string) {
  return {
    kind: "invalid input",
    code: "InvalidParameterException",
    status: 400,
    message,
    callMayHaveApplied: false,
  };
}
const pattern = refused(
  "1 validation error detected: Value at 'logGroupName' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\.\\-_/#A-Za-z0-9]+",
);

test("a name of 512 characters is accepted, and 513 is refused", async () => {
  const base = groupName("name-length");
  const name = `${base}/${"a".repeat(512 - base.length - 1)}`;
  expect(name).toHaveLength(512);
  names.push(name);
  await create({ logGroupName: name });
  expect((await read(name))?.logGroupName).toBe(name);

  expectError(
    await createError({ logGroupName: `${name}b` }),
    AwsInvalidInputError,
    refused(
      "Invalid LogGroup or LogStream, both must have length less than or equal to 512.",
    ),
  );
});

test("a name may contain a-z A-Z 0-9 _ - / . #, and a space, colon or * is refused by the service", async () => {
  const name = `${groupName("name-chars")}/aZ09_-/.#`;
  names.push(name);
  await create({ logGroupName: name });
  expect((await read(name))?.logGroupName).toBe(name);

  for (const character of [" ", ":", "*"]) {
    expectError(
      await createError({
        logGroupName: `${groupName("name-chars")}${character}x`,
      }),
      AwsInvalidInputError,
      pattern,
    );
  }
});

test("a name starting with aws/ is refused in any letter case, while /aws/ and aws without a slash are accepted", async () => {
  const suffix = randomBytes(4).toString("hex");
  for (const prefix of ["aws/", "AWS/", "Aws/"]) {
    expectError(
      await createError({ logGroupName: `${prefix}bp-${suffix}` }),
      AwsInvalidInputError,
      refused("Log groups starting with AWS/ are reserved for AWS."),
    );
  }
  for (const name of [`/aws/bp-${suffix}`, `awsbp-${suffix}`]) {
    names.push(name);
    await create({ logGroupName: name });
    expect((await read(name))?.logGroupName).toBe(name);
  }
});

test("an empty name is refused by the service with a length and a pattern error", async () => {
  const length =
    "Value at 'logGroupName' failed to satisfy constraint: Member must have length greater than or equal to 1";
  const pattern =
    "Value at 'logGroupName' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\.\\-_/#A-Za-z0-9]+";
  // The service lists the two errors in either order, and the blueprint has an
  // entry for each order.
  const orders = [
    `2 validation errors detected: ${length}; ${pattern}`,
    `2 validation errors detected: ${pattern}; ${length}`,
  ];
  for (let attempt = 0; attempt < 10; attempt++) {
    const error = await failure(create({ logGroupName: "" }));
    expect(orders).toContain(error.message);
    expectError(error, AwsInvalidInputError, refused(error.message));
  }
});

test("a create without logGroupName is sent by the SDK and refused by the service", async () => {
  expectError(
    await createError({} as never),
    AwsInvalidInputError,
    refused(
      "1 validation error detected: Value at 'logGroupName' failed to satisfy constraint: Member must not be null",
    ),
  );
});

test("names are case-sensitive: /x/Abc and /x/abc exist as two log groups", async () => {
  const base = groupName("name-case");
  const upper = `${base}/Abc`;
  const lower = `${base}/abc`;
  names.push(upper, lower);
  await create({ logGroupName: upper });
  await create({ logGroupName: lower });
  const upperGroup = await read(upper);
  const lowerGroup = await read(lower);
  expect(upperGroup?.logGroupName).toBe(upper);
  expect(lowerGroup?.logGroupName).toBe(lower);
  expect(upperGroup!.logGroupArn).not.toBe(lowerGroup!.logGroupArn);
});
