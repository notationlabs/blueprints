import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  type ListFunctionsInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, failure, functions, malformed } from "./helpers.ts";

const fn = functions();

// The entries for `Name` on every page of ListFunctions with `input`, and the
// number of pages.
async function listed(Name: string, input: ListFunctionsInput) {
  const entries = [];
  let Marker: string | undefined;
  let pages = 0;
  do {
    const { FunctionList } = await cloudfront.listFunctions({
      ...input,
      Marker,
    });
    pages++;
    expect(FunctionList!.Quantity).toBe(FunctionList!.Items?.length ?? 0);
    if (input.MaxItems) {
      expect(FunctionList!.MaxItems).toBe(input.MaxItems);
      expect(FunctionList!.Quantity).toBeLessThanOrEqual(input.MaxItems);
    }
    entries.push(
      ...(FunctionList!.Items ?? []).filter((item) => item.Name === Name),
    );
    Marker = FunctionList!.NextMarker;
  } while (Marker);
  return { entries, pages };
}

test("ListFunctions without Stage lists each copy of a published function, with Stage only that copy, and answers each copy's Name, Runtime, ARN, Stage, CreatedTime and LastModifiedTime without its Comment or Status", async () => {
  const created = await fn({
    FunctionConfig: { Comment: "listed", Runtime: "cloudfront-js-2.0" },
  });
  const { Name } = created.FunctionSummary!;
  await cloudfront.publishFunction({ Name, IfMatch: created.ETag });
  const development = (await cloudfront.describeFunction({ Name }))
    .FunctionSummary!;
  const live = (await cloudfront.describeFunction({ Name, Stage: "LIVE" }))
    .FunctionSummary!;
  const entry = (copy: typeof development) => ({
    Name,
    FunctionConfig: { Runtime: "cloudfront-js-2.0" },
    FunctionMetadata: copy.FunctionMetadata,
  });

  expect((await listed(Name, {})).entries).toEqual([
    entry(development),
    entry(live),
  ]);
  expect((await listed(Name, { Stage: "DEVELOPMENT" })).entries).toEqual([
    entry(development),
  ]);
  expect((await listed(Name, { Stage: "LIVE" })).entries).toEqual([
    entry(live),
  ]);
});

test("ListFunctions pages with MaxItems and NextMarker, and refuses MaxItems 0 with MalformedXML", async () => {
  const a = await fn();
  await fn();
  const { entries, pages } = await listed(a.FunctionSummary!.Name, {
    MaxItems: 1,
    Stage: "DEVELOPMENT",
  });
  expect(entries).toHaveLength(1);
  expect(pages).toBeGreaterThanOrEqual(2);
  expectError(
    await failure(cloudfront.listFunctions({ MaxItems: 0 })),
    AwsInvalidInputError,
    {
      ...malformed,
      message:
        "1 validation error detected: Value '0' at 'maxResults' failed to satisfy constraint: Member must have value greater than or equal to 1",
    },
  );
});
