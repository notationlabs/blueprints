import fs from "node:fs";
import path from "node:path";
import { ApiGatewayV2Client } from "@aws-sdk/client-apigatewayv2";
import { expect, test, vi } from "vitest";
import { matchError } from "@notation/blueprints-core";
import {
  GuardError,
  check,
  guardedClient,
  guardedSdk,
  missingApiId,
  record,
} from "./guard.ts";

// These tests don't reach AWS: each call that the guard refuses throws before
// it is signed, and the others aren't made.

const region = "eu-north-1";
// An ID that no call of this file created.
const other = "abcdefghij";

test("a call that changes or deletes something in an API that the file didn't create throws a GuardError, from the client and from the SDK, without sending a request", async () => {
  const client = guardedClient({
    region,
    credentials: { accessKeyId: "x", secretAccessKey: "x" },
  });
  await expect(client.deleteApi({ ApiId: other })).rejects.toThrow(GuardError);
  await expect(
    client.tagResource({
      ResourceArn: `arn:aws:apigateway:${region}::/apis/${other}/stages/s`,
      Tags: { a: "b" },
    }),
  ).rejects.toThrow(GuardError);
  const sdk = guardedSdk({ region });
  await expect(sdk.createDeployment({ ApiId: other })).rejects.toThrow(
    GuardError,
  );
});

test("a guarded method throws errors that matchError reads as its own call's", async () => {
  const client = guardedClient({
    region,
    credentials: { accessKeyId: "x", secretAccessKey: "x" },
  });
  const send = vi.spyOn(ApiGatewayV2Client.prototype, "send").mockRejectedValue(
    Object.assign(new Error("Invalid API identifier specified"), {
      name: "NotFoundException",
      $fault: "client",
      $metadata: { httpStatusCode: 404 },
    }),
  );
  try {
    const error = await client
      .getApi({ ApiId: other })
      .catch((e: unknown) => e);
    expect(matchError(error, client.getApi)).toBeDefined();
    expect(matchError(error, client.getStage)).toBeUndefined();
  } finally {
    send.mockRestore();
  }
});

test("reads, creates, the missing API's ID and an API that a create answered with are let through", () => {
  expect(() => check("GetApi", { ApiId: other })).not.toThrow();
  expect(() => check("GetTags", { ResourceArn: "x" })).not.toThrow();
  expect(() => check("CreateApi", {})).not.toThrow();
  expect(() => check("DeleteApi", { ApiId: missingApiId })).not.toThrow();
  expect(() => check("DeleteRoute", { ApiId: "made123456" })).toThrow(
    GuardError,
  );
  record("CreateApi", { ApiId: "made123456" });
  expect(() =>
    check("DeleteRoute", { ApiId: "made123456", RouteId: "r" }),
  ).not.toThrow();
  expect(() => check("UpdateStage", {})).toThrow(GuardError);
});

// The guard checks only the calls that go through it.
test("no other file of the API Gateway tests makes a client of API Gateway", () => {
  const dir = import.meta.dirname;
  const files = fs
    .readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".ts"))
    .filter((file) => !["guard.ts", "guard.test.ts"].includes(file));
  const offending = files.filter((file) => {
    const text = fs.readFileSync(path.join(dir, file), "utf8");
    return /new (APIGatewayV2|ApiGatewayV2|ApiGatewayV2Client)\(/.test(text);
  });
  expect(files.length).toBeGreaterThan(0);
  expect(offending).toEqual([]);
});
