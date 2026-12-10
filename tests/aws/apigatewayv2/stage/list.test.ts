import { beforeAll, expect, test } from "vitest";
import { AwsQuotaExceededError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure } from "../helpers.ts";

const create = apis();
let ApiId: string;
const names = ["s0", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "S9"];

beforeAll(async () => {
  ApiId = (await create("stage-list")).ApiId!;
  for (const StageName of names) {
    await apigw.createStage({ ApiId, StageName });
  }
});

test("an API has at most 10 stages: the 11th CreateStage is ConflictException with status 429 'Maximum number of Stages for this API has been reached.  Please contact AWS if you need additional Stages.'", async () => {
  expectError(
    await failure(apigw.createStage({ ApiId, StageName: "s10" })),
    AwsQuotaExceededError,
    {
      kind: "quota",
      code: "ConflictException",
      status: 429,
      message:
        "Maximum number of Stages for this API has been reached.  Please contact AWS if you need additional Stages.",
    },
  );
});

test("GetStages with MaxResults gives that many stages a page, in the order of their names by character code, with a NextToken until the last page, which has none", async () => {
  const seen: string[] = [];
  let NextToken: string | undefined;
  let pages = 0;
  do {
    const page = await apigw.getStages({ ApiId, MaxResults: "3", NextToken });
    pages++;
    expect(page.Items!.length).toBeLessThanOrEqual(3);
    seen.push(...page.Items!.map((stage) => stage.StageName!));
    NextToken = page.NextToken;
  } while (NextToken);
  expect(pages).toBe(4);
  expect(seen).toEqual([
    "S9",
    "s0",
    "s1",
    "s2",
    "s3",
    "s4",
    "s5",
    "s6",
    "s7",
    "s8",
  ]);
});
