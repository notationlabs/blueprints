import { randomBytes } from "node:crypto";
import { STS } from "@aws-sdk/client-sts";
import { expect } from "vitest";
import { region } from "../helpers.ts";
import {
  AwsInvalidInputError,
  type AwsError,
} from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";

// The account of the credentials, which a role's ARN names.
export async function accountId(): Promise<string> {
  const { Account } = await new STS({ region }).getCallerIdentity({});
  return Account!;
}

// A path that no other run uses, such as `/bp-list-1a2b3c4d/`.
export function uniquePath(label: string): string {
  return `/bp-${label}-${randomBytes(4).toString("hex")}/`;
}

// The keys of an object, sorted, to compare which members a response has.
export function keys(value: object): string[] {
  return Object.keys(value).sort();
}

// The entry of every call on a role that the role doesn't exist.
export function notFound(name: string) {
  return {
    kind: "not found",
    code: "NoSuchEntityException",
    status: 404,
    message: `The role with name ${name} cannot be found.`,
  };
}

// An entry of the request validation that refuses an input before the call
// runs.
export function validation(message: string) {
  return {
    kind: "invalid input",
    code: "ValidationError",
    status: 400,
    message,
  };
}

// Asserts that each of `errors` is the ValidationError with `message`.
export function expectValidation(
  errors: AwsError | AwsError[],
  message: string,
) {
  const all = Array.isArray(errors) ? errors : [errors];
  for (const error of all) {
    expect(error.code).toBe("ValidationError");
    expect(error.status).toBe(400);
    expect(error.message).toBe(message);
  }
  for (const error of all) {
    expectError(error, AwsInvalidInputError, validation(message));
  }
}
