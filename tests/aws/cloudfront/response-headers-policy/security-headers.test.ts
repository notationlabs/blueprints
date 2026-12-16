import { test } from "vitest";
import {
  AwsInvalidInputError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { subject } from "./refusals.ts";

const { refused, accepted } = subject();

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "InvalidArgument",
  status: 400,
  message,
});

/** A Content-Security-Policy value of `length` characters. */
const csp = (length: number) => ({
  SecurityHeadersConfig: {
    ContentSecurityPolicy: {
      Override: true,
      ContentSecurityPolicy: "default-src ".padEnd(length, "a"),
    },
  },
});

const hsts = (AccessControlMaxAgeSec: number) => ({
  SecurityHeadersConfig: {
    StrictTransportSecurity: { Override: true, AccessControlMaxAgeSec },
  },
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse a Content-Security-Policy of 1784 characters with TooLongCSPInResponseHeadersPolicy, and the policy is unchanged", async () => {
  await refused(csp(1784), AwsQuotaExceededError, {
    kind: "quota",
    code: "TooLongCSPInResponseHeadersPolicy",
    status: 400,
    message:
      "Your request contains longer Content Security Policy value in the Response Headers Policy than is allowed.",
  });
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept a Content-Security-Policy of 1783 characters", async () => {
  await accepted(csp(1783));
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse an XSSProtection with both ModeBlock true and ReportUri with InvalidArgument, and the policy is unchanged", async () => {
  await refused(
    {
      SecurityHeadersConfig: {
        XSSProtection: {
          Override: true,
          Protection: true,
          ModeBlock: true,
          ReportUri: "https://r.example.com/report",
        },
      },
    },
    AwsInvalidInputError,
    invalid(
      "The parameter X-XSS-Protection cannot contain both Report URI and Mode block.",
    ),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse an XSSProtection with Protection false and ModeBlock true, or Protection false and ReportUri, with InvalidArgument, and the policy is unchanged", async () => {
  const message =
    "The parameter X-XSS-Protection cannot contain Report URI or Mode block when protection is 0.";
  await refused(
    {
      SecurityHeadersConfig: {
        XSSProtection: { Override: true, Protection: false, ModeBlock: true },
      },
    },
    AwsInvalidInputError,
    invalid(message),
  );
  await refused(
    {
      SecurityHeadersConfig: {
        XSSProtection: {
          Override: true,
          Protection: false,
          ReportUri: "https://r.example.com/report",
        },
      },
    },
    AwsInvalidInputError,
    invalid(message),
  );
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse a StrictTransportSecurity AccessControlMaxAgeSec of -1 or 2147483647 with InvalidArgument, and the policy is unchanged", async () => {
  // The message says Static-Transport-Security, not Strict-Transport-Security.
  const entry = invalid(
    "The parameter Static-Transport-Security Max-Age is not within allowed range.",
  );
  await refused(hsts(-1), AwsInvalidInputError, entry);
  await refused(hsts(2147483647), AwsInvalidInputError, entry);
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept a StrictTransportSecurity AccessControlMaxAgeSec of 0 and of 2147483646", async () => {
  await accepted(hsts(0));
  await accepted(hsts(2147483646));
});
