import { test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { cors } from "./helpers.ts";
import { list, subject } from "./refusals.ts";

const { refused, accepted } = subject();

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message,
});

const with_ = (overrides: Parameters<typeof cors>[0]) => ({
  CorsConfig: cors(overrides),
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse an AccessControlAllowOrigins entry with a wildcard inside a term, as the top-level domain or right of a subdomain, with InvalidArgument that quotes the entry, and the policy is unchanged", async () => {
  for (const origin of ["exa*mple.org", "example.*", "test.*.example.org"]) {
    await refused(
      with_({ AccessControlAllowOrigins: list([origin]) }),
      AwsInvalidInputError,
      invalid(
        `The parameter Access-Control-Allow-Origin contains ${origin} which is not a valid URL.`,
      ),
    );
  }
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse AccessControlAllowMethods with ALL and another method with InvalidArgument, and the policy is unchanged", async () => {
  await refused(
    with_({ AccessControlAllowMethods: list(["ALL", "GET"]) }),
    AwsInvalidInputError,
    invalid(
      "The parameter Access-Control-Allow-Methods cannot have more than one method if ALL is used.",
    ),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse an empty AccessControlAllowOrigins, AccessControlAllowHeaders or AccessControlAllowMethods sent with Items [] with InvalidArgument, and the policy is unchanged", async () => {
  const empty = { Quantity: 0, Items: [] };
  // The messages have two spaces before "needs".
  await refused(
    with_({ AccessControlAllowOrigins: empty }),
    AwsInvalidInputError,
    invalid("The parameter Allow Origin  needs to have at least one item."),
  );
  await refused(
    with_({ AccessControlAllowHeaders: empty }),
    AwsInvalidInputError,
    invalid("The parameter Allow Headers  needs to have at least one item."),
  );
  await refused(
    with_({ AccessControlAllowMethods: empty }),
    AwsInvalidInputError,
    invalid("The parameter Allow Methods  needs to have at least one item."),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse an empty AccessControlAllowOrigins, AccessControlAllowHeaders or AccessControlAllowMethods sent without Items with MalformedXML, and the policy is unchanged", async () => {
  for (const [member, path] of [
    ["AccessControlAllowOrigins", "accessControlAllowOrigins"],
    ["AccessControlAllowHeaders", "accessControlAllowHeaders"],
    ["AccessControlAllowMethods", "accessControlAllowMethods"],
  ] as const) {
    await refused(with_({ [member]: { Quantity: 0 } }), AwsInvalidInputError, {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message: `1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.${path}.items' failed to satisfy constraint: Member must not be null`,
    });
  }
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse a duplicate entry in AccessControlAllowOrigins, AccessControlAllowHeaders or AccessControlExposeHeaders with InvalidArgument, and the policy is unchanged", async () => {
  await refused(
    with_({
      AccessControlAllowOrigins: list([
        "https://a.example.com",
        "https://a.example.com",
      ]),
    }),
    AwsInvalidInputError,
    invalid(
      "The parameter Access-Control-Allow-Origin cannot contain duplicates.",
    ),
  );
  await refused(
    with_({ AccessControlAllowHeaders: list(["x-a", "x-a"]) }),
    AwsInvalidInputError,
    invalid(
      "The parameter Access-Control-Allow-Headers cannot contain duplicates.",
    ),
  );
  await refused(
    with_({ AccessControlExposeHeaders: list(["x-e", "x-e"]) }),
    AwsInvalidInputError,
    invalid(
      "The parameter Access-Control-Expose-Headers cannot contain duplicates.",
    ),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept a duplicate method in AccessControlAllowMethods, and keep both", async () => {
  await accepted(with_({ AccessControlAllowMethods: list(["GET", "GET"]) }));
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse AccessControlAllowHeaders * with AccessControlAllowCredentials true with InvalidArgument, and the policy is unchanged", async () => {
  await refused(
    with_({
      AccessControlAllowHeaders: list(["*"]),
      AccessControlAllowCredentials: true,
    }),
    AwsInvalidInputError,
    invalid(
      "The parameter Access-Control-Allow-Headers cannot contain * when allowCredentials is true.",
    ),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept AccessControlAllowOrigins * with AccessControlAllowCredentials true", async () => {
  await accepted(
    with_({
      AccessControlAllowOrigins: list(["*"]),
      AccessControlAllowCredentials: true,
    }),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept AccessControlAllowHeaders Authorization with AccessControlAllowCredentials true", async () => {
  await accepted(
    with_({
      AccessControlAllowHeaders: list(["Authorization"]),
      AccessControlAllowCredentials: true,
    }),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse an AccessControlMaxAgeSec of -2 or 2147483647 with InvalidArgument, and the policy is unchanged", async () => {
  const entry = invalid(
    "The parameter AccessControlMaxAge is not within allowed range.",
  );
  await refused(
    with_({ AccessControlMaxAgeSec: -2 }),
    AwsInvalidInputError,
    entry,
  );
  await refused(
    with_({ AccessControlMaxAgeSec: 2147483647 }),
    AwsInvalidInputError,
    entry,
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept an AccessControlMaxAgeSec of -1, 0 and 2147483646, and the reads return it", async () => {
  for (const AccessControlMaxAgeSec of [-1, 0, 2147483646]) {
    await accepted(with_({ AccessControlMaxAgeSec }));
  }
});
