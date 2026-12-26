import { expect, test } from "vitest";
import type { ErrorEntry } from "@notation/blueprints-core";
import { findErrorEntry } from "@notation/blueprints-core/internal";
import { AwsError } from "../blueprints/aws/cloudwatch-logs/index.ts";
import { CloudflareError } from "../blueprints/cloudflare/transport.ts";
import type { Blueprint } from "../schema/index.d.ts";
import { callErrors } from "../cli/lib/queries/errors.ts";
import { readJson } from "../cli/utils/json.ts";

// The errors that a blueprint's client matches for each call, by the call's
// function name, or by its name when it has no function.
function errorsOf(filePath: string): Record<string, ErrorEntry[]> {
  const blueprint: Blueprint = readJson(filePath);
  return Object.fromEntries(
    blueprint.calls.map((call) => [
      call.clientFunction ?? call.name,
      callErrors(blueprint, call),
    ]),
  );
}

const lifecycle = errorsOf("blueprints/cloudflare/r2/lifecycle.json");
const logGroup = errorsOf("blueprints/aws/cloudwatch-logs/log-group.json");
const store = errorsOf("blueprints/cloudflare/secrets-store/store.json");

const cloudflare = (status: number, code: number, message: string) =>
  new CloudflareError({
    call: "PUT /",
    path: "/",
    status,
    code: String(code),
    message,
  });

// An answer that isn't JSON, which has no code.
const text = (status: number, message: string) =>
  new CloudflareError({ call: "GET /", path: "/", status, message });

const aws = (code: string, status: number, message: string) =>
  new AwsError({
    service: "cloudwatch-logs",
    call: "PutRetentionPolicy",
    status,
    code,
    message,
  });

const CONFLICT =
  "A conflicting operation is currently in progress against this resource. Please try again.";

test("the template with the most literal text wins", () => {
  const tooMany = cloudflare(
    400,
    10061,
    "Invalid Lifecycle Configuration: Cannot have more than 1000 rules.",
  );
  expect(findErrorEntry(lifecycle.putBucketLifecycle, tooMany)?.kind).toBe(
    "quota",
  );

  const other = cloudflare(
    400,
    10061,
    "Invalid Lifecycle Configuration: rule ids must be unique",
  );
  expect(findErrorEntry(lifecycle.putBucketLifecycle, other)?.kind).toBe(
    "invalid input",
  );
});

test("a call's own entry wins over the general entry for the same error", () => {
  const error = aws("OperationAbortedException", 400, CONFLICT);
  expect(findErrorEntry(logGroup.PutResourcePolicy, error)?.kind).toBe(
    "refused",
  );
  expect(findErrorEntry(logGroup.PutRetentionPolicy, error)?.kind).toBe(
    "retry",
  );
});

test("an entry with a status matches only errors with that status", () => {
  const message =
    "Invalid Lifecycle Configuration: Cannot have more than 1000 rules.";
  expect(
    findErrorEntry(
      lifecycle.putBucketLifecycle,
      cloudflare(400, 10061, message),
    ),
  ).toBeDefined();
  expect(
    findErrorEntry(
      lifecycle.putBucketLifecycle,
      cloudflare(500, 10061, message),
    ),
  ).toBeUndefined();
});

test("an entry without a status matches any status", () => {
  for (const status of [401, 403]) {
    const error = cloudflare(status, 10000, "Authentication error");
    expect(findErrorEntry(lifecycle.putBucketLifecycle, error)?.kind).toBe(
      "permission",
    );
  }
});

test("an entry without a message matches its code when no template does", () => {
  const entries: ErrorEntry[] = [
    { kind: "retry", code: "Busy", message: "Try again in {seconds} seconds" },
    { kind: "refused", code: "Busy" },
  ];
  expect(
    findErrorEntry(entries, aws("Busy", 400, "Try again in 5 seconds"))?.kind,
  ).toBe("retry");
  expect(
    findErrorEntry(entries, aws("Busy", 400, "Something else"))?.kind,
  ).toBe("refused");
});

test("an entry without a code matches errors without a code by message", () => {
  const entries: ErrorEntry[] = [
    { kind: "not found", message: "No bucket named {name}" },
  ];
  const error = text(404, "No bucket named b");
  expect(findErrorEntry(entries, error)?.kind).toBe("not found");
  expect(
    findErrorEntry(entries, cloudflare(404, 1, "No bucket named b")),
  ).toBeUndefined();
});

test("an entry without a code matches only an error that has a status", () => {
  const entries: ErrorEntry[] = [
    { kind: "retry", message: "{reason}" },
    { kind: "not found", status: 404, message: "No bucket named {name}" },
  ];
  expect(
    findErrorEntry(entries, new TypeError("fetch failed")),
  ).toBeUndefined();
  expect(
    findErrorEntry(
      entries,
      Object.assign(new Error("No bucket named b"), { code: undefined }),
    ),
  ).toBeUndefined();
  expect(findErrorEntry(entries, text(404, "No bucket named b"))?.kind).toBe(
    "not found",
  );
  expect(findErrorEntry(entries, text(500, "No bucket named b"))?.kind).toBe(
    "retry",
  );
});

test("an entry with only a status matches any error with that status, whatever its code", () => {
  const entries: ErrorEntry[] = [{ kind: "retry", status: 503 }];
  expect(findErrorEntry(entries, cloudflare(503, 1001, "Busy"))?.kind).toBe(
    "retry",
  );
  expect(findErrorEntry(entries, text(503, "<html>"))?.kind).toBe("retry");
  expect(
    findErrorEntry(entries, cloudflare(500, 1001, "Busy")),
  ).toBeUndefined();
});

test("an entry with a code or a message wins over an entry with only a status", () => {
  const entries: ErrorEntry[] = [
    { kind: "retry", status: 503 },
    { kind: "quota", code: "1003", status: 503 },
    { kind: "not found", status: 503, message: "No store {id}" },
  ];
  expect(findErrorEntry(entries, cloudflare(503, 1003, "Full"))?.kind).toBe(
    "quota",
  );
  expect(findErrorEntry(entries, text(503, "No store s"))?.kind).toBe(
    "not found",
  );
  expect(findErrorEntry(entries, cloudflare(503, 1001, "Other"))?.kind).toBe(
    "retry",
  );
});

test("an entry with a status and withoutCode matches only an error without a code", () => {
  const entries: ErrorEntry[] = [
    { kind: "refused", status: 403, withoutCode: true },
  ];
  expect(findErrorEntry(entries, text(403, "<html>"))?.kind).toBe("refused");
  expect(
    findErrorEntry(entries, cloudflare(403, 10000, "Forbidden")),
  ).toBeUndefined();
  expect(findErrorEntry(entries, text(404, "<html>"))).toBeUndefined();

  const both: ErrorEntry[] = [{ kind: "permission", status: 403 }, ...entries];
  expect(findErrorEntry(both, text(403, "<html>"))?.kind).toBe("refused");
  expect(findErrorEntry(both, cloudflare(403, 10000, "Forbidden"))?.kind).toBe(
    "permission",
  );
});

test("a coded 403 on an Artifacts repository isn't taken for a blocked name", () => {
  const { getRepository } = errorsOf(
    "blueprints/cloudflare/artifacts/repository.json",
  );
  expect(findErrorEntry(getRepository!, text(403, "<html>"))?.kind).toBe(
    "refused",
  );
  expect(
    findErrorEntry(getRepository!, cloudflare(403, 10003, "Denied"))?.kind,
  ).toBe("permission");
  expect(
    findErrorEntry(getRepository!, cloudflare(403, 10999, "Other")),
  ).toBeUndefined();
});

test("an entry with only a status doesn't match an error without a status", () => {
  const entries: ErrorEntry[] = [{ kind: "retry", status: 503 }];
  expect(
    findErrorEntry(entries, new TypeError("fetch failed")),
  ).toBeUndefined();
  expect(
    findErrorEntry(entries, Object.assign(new Error("x"), { code: "1001" })),
  ).toBeUndefined();
});

test("the 503 of listing Secrets Store stores is a retry, whatever its code", () => {
  for (const error of [
    cloudflare(503, 10000, "Service unavailable"),
    text(503, "Service unavailable"),
  ]) {
    expect(findErrorEntry(store.listStores, error)?.kind).toBe("retry");
  }
});

test("an AwsError matches by its code and status", () => {
  const error = aws("ServiceUnavailableException", 503, "Unavailable");
  expect(findErrorEntry(logGroup.PutRetentionPolicy, error)?.kind).toBe(
    "retry",
  );
  // The SDK's error gives its code in `name` and its status in `$metadata`,
  // which match doesn't read.
  expect(
    findErrorEntry(
      logGroup.PutRetentionPolicy,
      Object.assign(new Error("Unavailable"), {
        name: "ServiceUnavailableException",
        $metadata: { httpStatusCode: 503 },
      }),
    ),
  ).toBeUndefined();
});

test("a value that isn't an error object matches nothing", () => {
  expect(
    findErrorEntry(logGroup.PutRetentionPolicy, "ServiceUnavailableException"),
  ).toBeUndefined();
  expect(findErrorEntry(logGroup.PutRetentionPolicy, null)).toBeUndefined();
});

test("an error that a field's refusal describes matches the refusal's entry", () => {
  const unique = cloudflare(
    400,
    10061,
    "Invalid Lifecycle Configuration: Rule IDs must be unique.",
  );
  expect(findErrorEntry(lifecycle.putBucketLifecycle, unique)).toEqual({
    kind: "invalid input",
    code: "10061",
    status: 400,
    message: "Invalid Lifecycle Configuration: Rule IDs must be unique.",
  });

  const retention = aws(
    "InvalidParameterException",
    400,
    "Invalid retention value. Valid values are: [1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1096, 1827, 2192, 2557, 2922, 3288, 3653]",
  );
  expect(findErrorEntry(logGroup.PutRetentionPolicy, retention)).toMatchObject({
    kind: "invalid input",
    message: retention.message,
  });
  // The entry in errors has no message, so it still matches the error on a
  // call that the refusal doesn't name.
  expect(findErrorEntry(logGroup.CreateLogGroup, retention)).toEqual({
    kind: "invalid input",
    code: "InvalidParameterException",
    status: 400,
    callMayHaveApplied: false,
  });
});
