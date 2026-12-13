import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { configs, failure, invalidArgument } from "./helpers.ts";
import { randomBytes } from "node:crypto";

const create = configs();

test("a Name of 64 characters of a-z, A-Z, 0-9 and + = , . @ _ - is accepted, and returned as sent", async () => {
  const Name = `bp+=,.@_-Az${randomBytes(32).toString("hex")}`.slice(0, 64);
  expect(Name).toHaveLength(64);
  const created = await create({ Name });
  expect(created.RealtimeLogConfig!.Name).toBe(Name);
  expect(created.RealtimeLogConfig!.ARN).toMatch(
    new RegExp(`:realtime-log-config/${Name.replace(/[+.]/g, "\\$&")}$`),
  );
});

test("a Name of 65 characters is refused with InvalidArgument 'The parameter Name cannot be longer than 64 characters.'", async () => {
  expectError(
    await failure(create({ Name: `bp-${randomBytes(31).toString("hex")}` })),
    AwsInvalidInputError,
    invalidArgument("The parameter Name cannot be longer than 64 characters."),
  );
});

test("a Name with a space, / or * is refused with InvalidArgument that names the allowed characters", async () => {
  for (const Name of ["bp rlc", "bp/rlc", "bp*rlc"]) {
    expectError(
      await failure(create({ Name })),
      AwsInvalidInputError,
      invalidArgument(
        "The parameter Name must contain only alphanumeric characters and/or the following: +=,.@_-.",
      ),
    );
  }
});

test("an empty Name is refused with InvalidArgument 'The parameter Name must be provided.'", async () => {
  expectError(
    await failure(create({ Name: "" })),
    AwsInvalidInputError,
    invalidArgument("The parameter Name must be provided."),
  );
});
