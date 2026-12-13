import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  connectionGroups,
  failure,
  name,
  retrying,
} from "./helpers.ts";

const group = connectionGroups();

const invalidName = {
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message: "Name format is invalid",
};

test("CreateConnectionGroup accepts a Name of 3 and of 128 characters of letters, digits, - and ., beginning and ending with a letter or digit", async () => {
  const suffix = name("n").slice(3).replace(/-/g, "");
  for (const Name of [
    `a${suffix.slice(-1)}9`,
    `A.b-${suffix}`,
    `9${suffix}${"x".repeat(127 - suffix.length)}`,
  ]) {
    const created = await retrying(() =>
      group("name", { Name, Enabled: false }),
    );
    expect(created.ConnectionGroup!.Name).toBe(Name);
    await sleep(1_000);
  }
});

test("CreateConnectionGroup refuses a Name of fewer than 3 or more than 128 characters, one with a character other than letters, digits, - and ., or one that begins or ends with - or ., with InvalidArgument 'Name format is invalid'", async () => {
  const base = name("bad");
  for (const Name of [
    "",
    "ab",
    "y".repeat(129),
    `${base}_x`,
    `${base} x`,
    `${base}é`,
    `-${base}`,
    `${base}-`,
    `.${base}`,
    `${base}.`,
  ]) {
    const error = await failure(
      retrying(() =>
        cloudfront.createConnectionGroup({ Name, Enabled: false }),
      ),
    );
    expectError(error, AwsInvalidInputError, invalidName);
    await sleep(1_000);
  }
});

test("CreateConnectionGroup refuses a Name that another group of the account has with EntityAlreadyExists, and takes one that differs only in case", async () => {
  const created = await group("dup", { Enabled: false });
  const Name = created.ConnectionGroup!.Name;
  expectError(
    await failure(cloudfront.createConnectionGroup({ Name, Enabled: false })),
    AwsAlreadyExistsError,
    {
      kind: "already exists",
      code: "EntityAlreadyExists",
      status: 409,
      message:
        "A connection group with the same name already exists in this AWS account.",
    },
  );
  const upper = await group("dup", {
    Name: Name.toUpperCase(),
    Enabled: false,
  });
  expect(upper.ConnectionGroup!.Name).toBe(Name.toUpperCase());
  expect(upper.ConnectionGroup!.Id).not.toBe(created.ConnectionGroup!.Id);
});

test("CreateConnectionGroup without Name is sent by the SDK and refused with InvalidArgument", async () => {
  const error = await failure(
    cloudfront.createConnectionGroup({ Enabled: false } as never),
  );
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidArgument",
    status: 400,
  });
  console.log(error.message);
});
