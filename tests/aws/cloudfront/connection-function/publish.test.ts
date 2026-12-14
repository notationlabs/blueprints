import { retryThrottled } from "../function/helpers.ts";
import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { sdk } from "../helpers.ts";
import {
  ALLOW,
  CONNECTION,
  DENY,
  bytes,
  cloudfront,
  config,
  connectionFunctions,
  failure,
  text,
  withoutMetadata,
} from "./helpers.ts";

const fn = connectionFunctions();

const describe = async (Identifier: string, Stage?: "DEVELOPMENT" | "LIVE") =>
  withoutMetadata(
    await cloudfront.describeConnectionFunction({ Identifier, Stage }),
  );

test("PublishConnectionFunction answers the LIVE copy with Status PUBLISHING, copies the DEVELOPMENT copy's config, code and ETag to LIVE, and sets the Status of both copies to UNASSOCIATED, leaving the DEVELOPMENT copy's ETag, CreatedTime and LastModifiedTime unchanged", async () => {
  const created = await fn({ ConnectionFunctionConfig: config("published") });
  const { Id } = created.ConnectionFunctionSummary;
  const before = await describe(Id);
  const start = Date.now();
  const published = withoutMetadata(
    await cloudfront.publishConnectionFunction({ Id, IfMatch: before.ETag }),
  );
  const { Name, ConnectionFunctionArn, ConnectionFunctionConfig } =
    before.ConnectionFunctionSummary;
  // The answer has no ETag, and describes the LIVE copy, which was made by
  // the publish.
  expect(published).toEqual({
    ConnectionFunctionSummary: {
      Name,
      Id,
      ConnectionFunctionConfig,
      ConnectionFunctionArn,
      Status: "PUBLISHING",
      Stage: "LIVE",
      CreatedTime: expect.any(Date),
      LastModifiedTime: expect.any(Date),
    },
  });
  expect(
    published.ConnectionFunctionSummary.CreatedTime.getTime(),
  ).toBeGreaterThan(before.ConnectionFunctionSummary.CreatedTime.getTime());

  let live = await describe(Id, "LIVE");
  while (live.ConnectionFunctionSummary.Status === "PUBLISHING") {
    expect(Date.now() - start).toBeLessThan(60_000);
    await sleep(500);
    live = await describe(Id, "LIVE");
  }
  console.log(`LIVE copy published after ${Date.now() - start}ms`);
  expect(live).toEqual({
    ConnectionFunctionSummary: {
      ...published.ConnectionFunctionSummary,
      Status: "UNASSOCIATED",
      LastModifiedTime: expect.any(Date),
    },
    ETag: before.ETag,
  });
  const development = await describe(Id);
  expect(Date.now() - start).toBeLessThan(2_000);
  expect(development).toEqual({
    ConnectionFunctionSummary: {
      ...before.ConnectionFunctionSummary,
      Status: "UNASSOCIATED",
    },
    ETag: before.ETag,
  });
  const code = await cloudfront.getConnectionFunction({
    Identifier: Id,
    Stage: "LIVE",
  });
  expect(text(code.ConnectionFunctionCode)).toBe(ALLOW);
  expect(code.ETag).toBe(before.ETag);
});

test("UpdateConnectionFunction of a published function changes only the DEVELOPMENT copy and keeps its Status UNASSOCIATED, TestConnectionFunction of the LIVE copy takes the LIVE copy's ETag and refuses the DEVELOPMENT copy's with PreconditionFailed, and PublishConnectionFunction copies the change to LIVE", async () => {
  const created = await fn({ ConnectionFunctionConfig: config("first") });
  const { Id } = created.ConnectionFunctionSummary;
  await cloudfront.publishConnectionFunction({ Id, IfMatch: created.ETag });
  const live = await describe(Id, "LIVE");

  const updated = await cloudfront.updateConnectionFunction({
    Id,
    IfMatch: created.ETag,
    ConnectionFunctionConfig: config("second"),
    ConnectionFunctionCode: bytes(DENY),
  });
  expect(updated.ConnectionFunctionSummary.Status).toBe("UNASSOCIATED");
  const development = await describe(Id);
  expect(development.ConnectionFunctionSummary).toMatchObject({
    Status: "UNASSOCIATED",
    ConnectionFunctionConfig: { Comment: "second" },
  });
  // The LIVE copy keeps the published config, code and ETag.
  expect(await describe(Id, "LIVE")).toEqual(live);
  expect(
    text(
      (
        await cloudfront.getConnectionFunction({
          Identifier: Id,
          Stage: "LIVE",
        })
      ).ConnectionFunctionCode,
    ),
  ).toBe(ALLOW);
  // TestConnectionFunction of the LIVE copy takes the LIVE copy's ETag, and
  // refuses the DEVELOPMENT copy's.
  expectError(
    await failure(
      cloudfront.testConnectionFunction({
        Id,
        IfMatch: updated.ETag,
        Stage: "LIVE",
        ConnectionObject: CONNECTION,
      }),
    ),
    AwsPreconditionError,
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "Your request is missing requirements for this operation. Update your request and try again.",
    },
  );
  const tested = await cloudfront.testConnectionFunction({
    Id,
    IfMatch: live.ETag,
    Stage: "LIVE",
    ConnectionObject: CONNECTION,
  });
  expect(
    JSON.parse(tested.ConnectionFunctionTestResult!.ConnectionFunctionOutput!),
  ).toMatchObject({ connectionStatus: "ALLOWED" });

  await cloudfront.publishConnectionFunction({ Id, IfMatch: updated.ETag });
  const republished = await describe(Id, "LIVE");
  expect(republished.ETag).toBe(updated.ETag);
  expect(
    republished.ConnectionFunctionSummary.ConnectionFunctionConfig,
  ).toEqual(config("second"));
  expect(
    text(
      (
        await cloudfront.getConnectionFunction({
          Identifier: Id,
          Stage: "LIVE",
        })
      ).ConnectionFunctionCode,
    ),
  ).toBe(DENY);
});

test("PublishConnectionFunction refuses code that doesn't compile with InvalidArgument, although CreateConnectionFunction accepted it, and TestConnectionFunction answers the failure in ConnectionFunctionErrorMessage", async () => {
  const created = await fn({ ConnectionFunctionCode: bytes("function (((") });
  const { Id } = created.ConnectionFunctionSummary;
  const updated = await cloudfront.updateConnectionFunction({
    Id,
    IfMatch: created.ETag,
    ConnectionFunctionConfig: config(),
    ConnectionFunctionCode: bytes("function )"),
  });
  const tested = await cloudfront.testConnectionFunction({
    Id,
    IfMatch: updated.ETag,
    ConnectionObject: CONNECTION,
  });
  expect(
    tested.ConnectionFunctionTestResult!.ConnectionFunctionErrorMessage,
  ).toBeTruthy();
  expect(
    JSON.parse(tested.ConnectionFunctionTestResult!.ConnectionFunctionOutput!),
  ).toEqual({ customLogData: "" });
  expectError(
    await failure(
      cloudfront.publishConnectionFunction({ Id, IfMatch: updated.ETag }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The connection function can't be published because compilation failed. Fix the errors in your code and try again.",
    },
  );
  expectError(
    await failure(
      cloudfront.describeConnectionFunction({ Identifier: Id, Stage: "LIVE" }),
    ),
    AwsNotFoundError,
    { kind: "not found", code: "EntityNotFound", status: 404 },
  );
});

test("ListConnectionFunctions without Stage lists both copies of a published function, and with Stage only that stage's copy", async () => {
  const created = await fn();
  const { Id } = created.ConnectionFunctionSummary;
  await cloudfront.publishConnectionFunction({ Id, IfMatch: created.ETag });
  const stages = async (Stage?: "DEVELOPMENT" | "LIVE") => {
    const found: string[] = [];
    let Marker: string | undefined;
    do {
      // The generated client always sends Stage DEVELOPMENT, so the test
      // lists with the SDK.
      const page = await retryThrottled(() =>
        sdk.listConnectionFunctions({ Marker, Stage }),
      );
      for (const f of page.ConnectionFunctions ?? []) {
        if (f.Id === Id) found.push(f.Stage!);
      }
      Marker = page.NextMarker;
    } while (Marker);
    return found.sort();
  };
  expect(await stages()).toEqual(["DEVELOPMENT", "LIVE"]);
  expect(await stages("DEVELOPMENT")).toEqual(["DEVELOPMENT"]);
  expect(await stages("LIVE")).toEqual(["LIVE"]);
});

test("DeleteConnectionFunction of a published function deletes both copies", async () => {
  const created = await fn();
  const { Id } = created.ConnectionFunctionSummary;
  await cloudfront.publishConnectionFunction({ Id, IfMatch: created.ETag });
  await describe(Id, "LIVE");
  expect(
    withoutMetadata(
      await cloudfront.deleteConnectionFunction({ Id, IfMatch: created.ETag }),
    ),
  ).toEqual({});
  for (const Stage of ["DEVELOPMENT", "LIVE"] as const) {
    expectError(
      await failure(
        cloudfront.describeConnectionFunction({ Identifier: Id, Stage }),
      ),
      AwsNotFoundError,
      { kind: "not found", code: "EntityNotFound", status: 404 },
    );
  }
});
