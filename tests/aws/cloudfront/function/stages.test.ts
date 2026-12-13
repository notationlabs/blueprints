import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  code,
  failure,
  functions,
  noSuchFunction,
  text,
  withoutMetadata,
} from "./helpers.ts";

const fn = functions();

test("CreateFunction answers the DEVELOPMENT copy with Status UNPUBLISHED, an ETag and a Location; DescribeFunction and GetFunction answer that copy without a Stage, and refuse Stage LIVE with NoSuchFunctionExists until the function is published", async () => {
  const created = withoutMetadata(
    await fn({
      FunctionConfig: { Comment: "first", Runtime: "cloudfront-js-2.0" },
      FunctionCode: code("first"),
    }),
  );
  const { Name } = created.FunctionSummary!;
  const arn = created.FunctionSummary!.FunctionMetadata!.FunctionARN;
  expect(arn).toMatch(
    new RegExp(`^arn:aws:cloudfront::\\d{12}:function/${Name}$`),
  );
  expect(created.FunctionSummary!.Status).toBe("UNPUBLISHED");
  expect(created.FunctionSummary!.FunctionMetadata!.Stage).toBe("DEVELOPMENT");
  expect(created.FunctionSummary!.FunctionConfig).toEqual({
    Comment: "first",
    Runtime: "cloudfront-js-2.0",
  });
  expect(created.Location).toBe(
    `https://cloudfront.amazonaws.com/2020-05-31/function/${arn}`,
  );
  expect(created.ETag).toBeTruthy();

  for (const Stage of [undefined, "DEVELOPMENT"] as const) {
    const described = await cloudfront.describeFunction({ Name, Stage });
    expect(described.ETag).toBe(created.ETag);
    expect(described.FunctionSummary!.FunctionMetadata!.Stage).toBe(
      "DEVELOPMENT",
    );
    expect(described.FunctionSummary!.Status).toBe("UNPUBLISHED");
    expect(described.FunctionSummary!.FunctionConfig).toEqual(
      created.FunctionSummary!.FunctionConfig,
    );
    const got = await cloudfront.getFunction({ Name, Stage });
    expect(got.ETag).toBe(created.ETag);
    expect(text(got.FunctionCode)).toBe(text(code("first")));
    expect(got.ContentType).toBe("application/octet-stream");
  }
  expectError(
    await failure(cloudfront.describeFunction({ Name, Stage: "LIVE" })),
    AwsNotFoundError,
    noSuchFunction,
  );
  expectError(
    await failure(cloudfront.getFunction({ Name, Stage: "LIVE" })),
    AwsNotFoundError,
    noSuchFunction,
  );
});

test("PublishFunction copies the DEVELOPMENT copy's config and code to the LIVE copy and answers the LIVE copy without an ETag; both copies then have Status UNASSOCIATED, and the DEVELOPMENT copy keeps its ETag", async () => {
  const created = await fn({ FunctionCode: code("first") });
  const { Name } = created.FunctionSummary!;
  const before = await cloudfront.describeFunction({ Name });

  const published = withoutMetadata(
    await cloudfront.publishFunction({ Name, IfMatch: created.ETag }),
  );
  expect(Object.keys(published)).toEqual(["FunctionSummary"]);
  expect(published.FunctionSummary!.FunctionMetadata!.Stage).toBe("LIVE");
  expect(published.FunctionSummary!.Status).toBe("UNASSOCIATED");
  expect(published.FunctionSummary!.FunctionConfig).toEqual(
    created.FunctionSummary!.FunctionConfig,
  );

  const development = await cloudfront.describeFunction({ Name });
  expect(development.ETag).toBe(created.ETag);
  expect(development.FunctionSummary!.Status).toBe("UNASSOCIATED");
  expect(development.FunctionSummary!.FunctionMetadata).toEqual(
    before.FunctionSummary!.FunctionMetadata,
  );

  const live = await cloudfront.describeFunction({ Name, Stage: "LIVE" });
  expect(live.FunctionSummary!.Status).toBe("UNASSOCIATED");
  expect(live.FunctionSummary!.FunctionMetadata!.Stage).toBe("LIVE");
  expect(live.FunctionSummary!.FunctionMetadata!.FunctionARN).toBe(
    created.FunctionSummary!.FunctionMetadata!.FunctionARN,
  );
  expect(live.FunctionSummary!.FunctionConfig).toEqual(
    created.FunctionSummary!.FunctionConfig,
  );
  // The LIVE copy's CreatedTime is when it was first published.
  expect(
    live.FunctionSummary!.FunctionMetadata!.CreatedTime!.getTime(),
  ).toBeGreaterThan(
    created.FunctionSummary!.FunctionMetadata!.CreatedTime!.getTime(),
  );
  expect(live.FunctionSummary!.FunctionMetadata!.CreatedTime).toEqual(
    published.FunctionSummary!.FunctionMetadata!.CreatedTime,
  );
  const liveCode = await cloudfront.getFunction({ Name, Stage: "LIVE" });
  expect(text(liveCode.FunctionCode)).toBe(text(code("first")));
  expect(liveCode.ETag).toBe(live.ETag);
});

test("UpdateFunction changes only the DEVELOPMENT copy: the LIVE copy keeps the published config, code and ETag, and Status stays UNASSOCIATED, until PublishFunction copies the change and gives the LIVE copy a new ETag and LastModifiedTime but the same CreatedTime", async () => {
  const created = await fn({
    FunctionConfig: { Comment: "first", Runtime: "cloudfront-js-2.0" },
    FunctionCode: code("first"),
  });
  const { Name } = created.FunctionSummary!;
  await cloudfront.publishFunction({ Name, IfMatch: created.ETag });
  const live = await cloudfront.describeFunction({ Name, Stage: "LIVE" });

  const updated = await cloudfront.updateFunction({
    Name,
    IfMatch: created.ETag,
    FunctionConfig: { Comment: "second", Runtime: "cloudfront-js-1.0" },
    FunctionCode: code("second"),
  });
  expect(updated.FunctionSummary!.FunctionMetadata!.Stage).toBe("DEVELOPMENT");
  expect(updated.FunctionSummary!.Status).toBe("UNASSOCIATED");
  expect(updated.ETag).not.toBe(created.ETag);

  const development = await cloudfront.describeFunction({ Name });
  expect(development.ETag).toBe(updated.ETag);
  expect(development.FunctionSummary!.FunctionConfig).toEqual({
    Comment: "second",
    Runtime: "cloudfront-js-1.0",
  });
  expect(text((await cloudfront.getFunction({ Name })).FunctionCode)).toBe(
    text(code("second")),
  );
  expect(
    withoutMetadata(await cloudfront.describeFunction({ Name, Stage: "LIVE" })),
  ).toEqual(withoutMetadata(live));
  expect(
    text((await cloudfront.getFunction({ Name, Stage: "LIVE" })).FunctionCode),
  ).toBe(text(code("first")));

  const republished = await cloudfront.publishFunction({
    Name,
    IfMatch: updated.ETag,
  });
  expect(republished.FunctionSummary!.FunctionConfig).toEqual({
    Comment: "second",
    Runtime: "cloudfront-js-1.0",
  });
  const after = await cloudfront.describeFunction({ Name, Stage: "LIVE" });
  expect(after.ETag).not.toBe(live.ETag);
  expect(after.FunctionSummary!.FunctionConfig).toEqual({
    Comment: "second",
    Runtime: "cloudfront-js-1.0",
  });
  expect(after.FunctionSummary!.FunctionMetadata!.CreatedTime).toEqual(
    live.FunctionSummary!.FunctionMetadata!.CreatedTime,
  );
  expect(
    after.FunctionSummary!.FunctionMetadata!.LastModifiedTime!.getTime(),
  ).toBeGreaterThan(
    live.FunctionSummary!.FunctionMetadata!.LastModifiedTime!.getTime(),
  );
  expect(
    text((await cloudfront.getFunction({ Name, Stage: "LIVE" })).FunctionCode),
  ).toBe(text(code("second")));
  // Publishing doesn't change the DEVELOPMENT copy.
  expect((await cloudfront.describeFunction({ Name })).ETag).toBe(updated.ETag);
});

test("the DEVELOPMENT copy's Arn and CreatedTime stay the same through UpdateFunction and PublishFunction, and its LastModifiedTime in a read is a few milliseconds later than in the answer of the call that changed it", async () => {
  const created = await fn();
  const { Name } = created.FunctionSummary!;
  const { FunctionARN, CreatedTime } =
    created.FunctionSummary!.FunctionMetadata!;
  const read = await cloudfront.describeFunction({ Name });
  const lag = (answer: Date, later: Date) => later.getTime() - answer.getTime();
  const lags = [
    lag(
      created.FunctionSummary!.FunctionMetadata!.LastModifiedTime,
      read.FunctionSummary!.FunctionMetadata!.LastModifiedTime,
    ),
  ];
  const updated = await cloudfront.updateFunction({
    Name,
    IfMatch: created.ETag,
    FunctionConfig: { Comment: "changed", Runtime: "cloudfront-js-2.0" },
    FunctionCode: code("changed"),
  });
  const afterUpdate = await cloudfront.describeFunction({ Name });
  lags.push(
    lag(
      updated.FunctionSummary!.FunctionMetadata!.LastModifiedTime,
      afterUpdate.FunctionSummary!.FunctionMetadata!.LastModifiedTime,
    ),
  );
  await cloudfront.publishFunction({ Name, IfMatch: updated.ETag });
  const afterPublish = await cloudfront.describeFunction({ Name });
  for (const answer of [updated, afterUpdate, afterPublish]) {
    expect(answer.FunctionSummary!.FunctionMetadata!.FunctionARN).toBe(
      FunctionARN,
    );
    expect(answer.FunctionSummary!.FunctionMetadata!.CreatedTime).toEqual(
      CreatedTime,
    );
  }
  expect(
    afterPublish.FunctionSummary!.FunctionMetadata!.LastModifiedTime,
  ).toEqual(afterUpdate.FunctionSummary!.FunctionMetadata!.LastModifiedTime);
  console.log("LastModifiedTime lags (ms)", lags);
  for (const ms of lags) {
    expect(ms).toBeGreaterThan(0);
    expect(ms).toBeLessThan(1000);
  }
});
