import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  code,
  event,
  failure,
  functions,
  invalidIfMatch,
  malformed,
  preconditionFailed,
  text,
  withoutMetadata,
} from "./helpers.ts";

const fn = functions();

// The stage of the copy that TestFunction ran.
const stage = (answer: { TestResult?: { FunctionSummary?: object } }) =>
  (
    answer.TestResult!.FunctionSummary as {
      FunctionMetadata: { Stage: string };
    }
  ).FunctionMetadata.Stage;
const config = { Comment: "changed", Runtime: "cloudfront-js-2.0" } as const;

// What a reader sees of both copies, to show that a refused call changed
// nothing.
async function snapshot(Name: string) {
  const development = withoutMetadata(
    await cloudfront.describeFunction({ Name }),
  );
  const live = await cloudfront
    .describeFunction({ Name, Stage: "LIVE" })
    .then(withoutMetadata, () => undefined);
  const developmentCode = text(
    (await cloudfront.getFunction({ Name })).FunctionCode,
  );
  return { development, live, developmentCode };
}

test("UpdateFunction, PublishFunction, TestFunction and DeleteFunction without IfMatch are refused with MalformedXML, with a value that isn't an ETag with InvalidIfMatchVersion, and with an earlier ETag of the DEVELOPMENT copy with PreconditionFailed, and the function is unchanged", async () => {
  const created = await fn();
  const { Name } = created.FunctionSummary!;
  const updated = await cloudfront.updateFunction({
    Name,
    IfMatch: created.ETag,
    FunctionConfig: { Comment: "second", Runtime: "cloudfront-js-2.0" },
    FunctionCode: code("second"),
  });
  const before = await snapshot(Name);
  const calls = (IfMatch: string | undefined) =>
    [
      () =>
        cloudfront.updateFunction({
          Name,
          IfMatch: IfMatch as string,
          FunctionConfig: config,
          FunctionCode: code("third"),
        }),
      () => cloudfront.publishFunction({ Name, IfMatch: IfMatch as string }),
      () =>
        cloudfront.testFunction({
          Name,
          IfMatch: IfMatch as string,
          EventObject: event,
        }),
      () => cloudfront.deleteFunction({ Name, IfMatch: IfMatch as string }),
    ] as const;

  for (const call of calls(undefined)) {
    expectError(await failure(call()), AwsInvalidInputError, {
      ...malformed,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    });
  }
  for (const call of calls("not-an-etag")) {
    expectError(await failure(call()), AwsInvalidInputError, invalidIfMatch);
  }
  for (const call of calls(created.ETag)) {
    expectError(
      await failure(call()),
      AwsPreconditionError,
      preconditionFailed,
    );
  }
  expect(await snapshot(Name)).toEqual(before);
  await cloudfront.deleteFunction({ Name, IfMatch: updated.ETag });
});

test("once the copies have different ETags, UpdateFunction, PublishFunction and DeleteFunction refuse the LIVE copy's ETag with PreconditionFailed, and TestFunction takes the ETag of the copy that its Stage names", async () => {
  const created = await fn();
  const { Name } = created.FunctionSummary!;
  await cloudfront.publishFunction({ Name, IfMatch: created.ETag });
  const updated = await cloudfront.updateFunction({
    Name,
    IfMatch: created.ETag,
    FunctionConfig: config,
    FunctionCode: code("second"),
  });
  const { ETag: liveETag } = await cloudfront.describeFunction({
    Name,
    Stage: "LIVE",
  });
  expect(liveETag).not.toBe(updated.ETag);
  const before = await snapshot(Name);

  for (const call of [
    () =>
      cloudfront.updateFunction({
        Name,
        IfMatch: liveETag!,
        FunctionConfig: config,
        FunctionCode: code("third"),
      }),
    () => cloudfront.publishFunction({ Name, IfMatch: liveETag! }),
    () => cloudfront.deleteFunction({ Name, IfMatch: liveETag! }),
    () =>
      cloudfront.testFunction({ Name, IfMatch: liveETag!, EventObject: event }),
    () =>
      cloudfront.testFunction({
        Name,
        IfMatch: updated.ETag,
        Stage: "LIVE",
        EventObject: event,
      }),
  ]) {
    expectError(
      await failure(call()),
      AwsPreconditionError,
      preconditionFailed,
    );
  }
  expect(await snapshot(Name)).toEqual(before);

  const live = await cloudfront.testFunction({
    Name,
    IfMatch: liveETag!,
    Stage: "LIVE",
    EventObject: event,
  });
  expect(stage(live)).toBe("LIVE");
  const development = await cloudfront.testFunction({
    Name,
    IfMatch: updated.ETag,
    EventObject: event,
  });
  expect(stage(development)).toBe("DEVELOPMENT");
});

test("an ETag names a version of a copy, not its content: each new function's DEVELOPMENT copy and its first LIVE copy have the same first ETag, each UpdateFunction gives the next ETag even when it changes nothing, and so the DEVELOPMENT copy's ETag is the LIVE copy's when they have had as many versions", async () => {
  const a = await fn();
  const b = await fn({
    FunctionConfig: { Comment: "other", Runtime: "cloudfront-js-1.0" },
    FunctionCode: code("other"),
  });
  expect(b.ETag).toBe(a.ETag);
  const { Name } = a.FunctionSummary!;

  // The DEVELOPMENT copy's ETags.
  const seen = [a.ETag];
  for (const _ of [1, 2]) {
    const answer = await cloudfront.updateFunction({
      Name,
      IfMatch: seen.at(-1)!,
      FunctionConfig: a.FunctionSummary!.FunctionConfig,
      FunctionCode: code(),
    });
    expect(seen).not.toContain(answer.ETag);
    seen.push(answer.ETag);
  }
  // The other function's second version has the same ETag.
  const b2 = await cloudfront.updateFunction({
    Name: b.FunctionSummary!.Name,
    IfMatch: b.ETag,
    FunctionConfig: { Comment: "changed", Runtime: "cloudfront-js-2.0" },
    FunctionCode: code("changed"),
  });
  expect(b2.ETag).toBe(seen[1]);

  // The LIVE copy's versions count from the first ETag too.
  const liveETags = [];
  for (const _ of [1, 2]) {
    await cloudfront.publishFunction({ Name, IfMatch: seen.at(-1)! });
    liveETags.push(
      (await cloudfront.describeFunction({ Name, Stage: "LIVE" })).ETag,
    );
  }
  expect(liveETags).toEqual(seen.slice(0, 2));
});
