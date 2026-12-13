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

const custom = (...headers: string[]) => ({
  CustomHeadersConfig: list(
    headers.map((Header) => ({ Header, Value: "v", Override: true })),
  ),
});

const numbered = (count: number) =>
  Array.from({ length: count }, (_, i) => `x-h${i}`);

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse 11 custom headers with TooManyCustomHeadersInResponseHeadersPolicy, and the policy is unchanged", async () => {
  await refused(custom(...numbered(11)), AwsQuotaExceededError, {
    kind: "quota",
    code: "TooManyCustomHeadersInResponseHeadersPolicy",
    status: 400,
    message:
      "Your request contains more headers in the Response Headers Policy than are allowed.",
  });
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept 10 custom headers", async () => {
  await accepted(custom(...numbered(10)));
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse two custom headers with the same name, or names that differ only in case, with InvalidArgument that quotes the second name, and the policy is unchanged", async () => {
  await refused(
    custom("x-a", "x-a"),
    AwsInvalidInputError,
    invalid("The parameter HeaderName : x-a is invalid as it is a duplicate."),
  );
  await refused(
    custom("x-a", "X-A"),
    AwsInvalidInputError,
    invalid("The parameter HeaderName : X-A is invalid as it is a duplicate."),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse a custom header that CloudFront doesn't let a policy set, such as Content-Length, Connection, Via or X-Amz-Cf-Id, with InvalidArgument, and the policy is unchanged", async () => {
  for (const header of ["Content-Length", "Connection", "Via", "X-Amz-Cf-Id"]) {
    await refused(
      custom(header),
      AwsInvalidInputError,
      invalid(
        `The parameter CustomHeaders contains ${header} that is not allowed.`,
      ),
    );
  }
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse a custom header that is a security header, in any case, with InvalidArgument, and the policy is unchanged", async () => {
  for (const header of ["X-Frame-Options", "x-frame-options"]) {
    await refused(
      custom(header),
      AwsInvalidInputError,
      invalid(
        `The parameter CustomHeaders contains ${header} that is a security header and cannot be set as custom header.`,
      ),
    );
  }
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse a custom header that is a CORS header with InvalidArgument, and the policy is unchanged", async () => {
  await refused(
    custom("Access-Control-Allow-Origin"),
    AwsInvalidInputError,
    invalid(
      "The parameter CustomHeaders contains Access-Control-Allow-Origin that is a CORS header and cannot be set as custom header.",
    ),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept a custom Server-Timing header", async () => {
  await accepted(custom("Server-Timing"));
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept a header that is both a custom header and a removed header", async () => {
  await accepted({
    ...custom("x-a"),
    RemoveHeadersConfig: list([{ Header: "x-a" }]),
  });
});
