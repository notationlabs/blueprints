import { test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { name } from "../helpers.ts";
import { subject } from "./refusals.ts";

const { refused, accepted } = subject();

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message,
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse an empty Name with InvalidArgument, and the policy is unchanged", async () => {
  await refused(
    { Name: "" },
    AwsInvalidInputError,
    invalid("The parameter Name is too small or empty."),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse a Name with a space or a dot with InvalidArgument, whose message quotes the name, and the policy is unchanged", async () => {
  await refused(
    { Name: "a b" },
    AwsInvalidInputError,
    invalid(
      "The parameter a b contains characters other than alphanumericals, dashes, and underscores.",
    ),
  );
  await refused(
    { Name: "a.b" },
    AwsInvalidInputError,
    invalid(
      "The parameter a.b contains characters other than alphanumericals, dashes, and underscores.",
    ),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse a Name of 129 characters with InvalidArgument, and the policy is unchanged", async () => {
  await refused(
    { Name: "a".repeat(129) },
    AwsInvalidInputError,
    invalid("The parameter Name is too big."),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse a Name that starts with managed, in any letter case, with InvalidArgument, and the policy is unchanged", async () => {
  for (const prefix of ["Managed-", "managed-", "MANAGED-", "mAnAgEd"]) {
    await refused(
      { Name: `${prefix}${name("rhp")}` },
      AwsInvalidInputError,
      invalid(
        "The parameter Policy name starts with prefix reserved for managed policies.",
      ),
    );
  }
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept a Name of 128 alphanumerics, dashes and underscores", async () => {
  const Name = `${name("rhp")}-_`.padEnd(128, "a");
  await accepted({ Name });
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse a Comment of 129 characters with InvalidArgument, and the policy is unchanged", async () => {
  await refused(
    { Comment: "c".repeat(129) },
    AwsInvalidInputError,
    invalid("The parameter Comment is too big."),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept a Comment of 128 characters", async () => {
  await accepted({ Comment: "c".repeat(128) });
});
