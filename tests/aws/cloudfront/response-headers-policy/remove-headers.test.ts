import { test } from "vitest";
import {
  AwsInvalidInputError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { list, subject } from "./refusals.ts";

const { refused, accepted } = subject();

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message,
});

const remove = (...headers: string[]) => ({
  RemoveHeadersConfig: list(headers.map((Header) => ({ Header }))),
});

const numbered = (count: number) =>
  Array.from({ length: count }, (_, i) => `x-h${i}`);

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse 11 remove headers with TooManyRemoveHeadersInResponseHeadersPolicy, and the policy is unchanged", async () => {
  await refused(remove(...numbered(11)), AwsQuotaExceededError, {
    kind: "quota",
    code: "TooManyRemoveHeadersInResponseHeadersPolicy",
    status: 400,
    message:
      "Your request contains more remove headers in the Response Headers Policy than are allowed.",
  });
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept 10 remove headers", async () => {
  await accepted(remove(...numbered(10)));
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse two remove headers with the same name, or names that differ only in case, with InvalidArgument that quotes the second name, and the policy is unchanged", async () => {
  await refused(
    remove("Server", "Server"),
    AwsInvalidInputError,
    invalid(
      "The parameter HeaderName : Server is invalid as it is a duplicate.",
    ),
  );
  await refused(
    remove("Server", "server"),
    AwsInvalidInputError,
    invalid(
      "The parameter HeaderName : server is invalid as it is a duplicate.",
    ),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse removing a header that the docs list as one that can't be removed, such as Via in any case, Content-Length, an X-Amz-Cf- header or an X-Edge- header, with InvalidArgument that quotes the header, and the policy is unchanged", async () => {
  for (const header of [
    "Via",
    "via",
    "Content-Length",
    "X-Amz-Cf-Id",
    "X-Edge-Foo",
  ]) {
    await refused(
      remove(header),
      AwsInvalidInputError,
      invalid(
        `The parameter RemoveHeaders contains ${header} that is not allowed.`,
      ),
    );
  }
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept removing Content-Type and Set-Cookie, which the docs don't list", async () => {
  await accepted(remove("Content-Type", "Set-Cookie"));
});
