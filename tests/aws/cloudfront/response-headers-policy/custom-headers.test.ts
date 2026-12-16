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

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse a custom header name of 257 characters with InvalidArgument that quotes the name, and accept one of 256", async () => {
  const long = `x-${"a".repeat(255)}`;
  await refused(
    custom(long),
    AwsInvalidInputError,
    invalid(`The parameter CustomHeaders contains ${long} that is too big.`),
  );
  await accepted(custom(`x-${"a".repeat(254)}`));
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse a custom header name with a space with InvalidArgument that quotes the name, and the policy is unchanged", async () => {
  await refused(
    custom("x a"),
    AwsInvalidInputError,
    invalid(
      "The parameter CustomHeaders contains x a that has illegal characters.",
    ),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse a custom header value of 1784 characters with InvalidArgument, and accept one of 1783 and an empty one", async () => {
  const valued = (Value: string) => ({
    CustomHeadersConfig: list([{ Header: "x-a", Value, Override: true }]),
  });
  await refused(
    valued("v".repeat(1784)),
    AwsInvalidInputError,
    invalid(
      "The parameter CustomHeaders contains header value that is too big.",
    ),
  );
  await accepted(valued("v".repeat(1783)));
  await accepted(valued(""));
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept six custom headers named x-0 to x-5 whose names and values have 10229 characters, and refuse 10230 with InvalidArgument", async () => {
  // Five values of 1783 characters, the most for one value, and a sixth of
  // `last` characters. The names have 18 characters.
  const total = (last: number) => ({
    CustomHeadersConfig: list(
      Array.from({ length: 6 }, (_, i) => ({
        Header: `x-${i}`,
        Value: "v".repeat(i < 5 ? 1783 : last),
        Override: true,
      })),
    ),
  });
  await accepted(total(1296));
  await refused(
    total(1297),
    AwsInvalidInputError,
    invalid("The parameter CustomHeaders total size is larger than allowed."),
  );
});
