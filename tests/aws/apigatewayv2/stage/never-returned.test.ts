import { expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import { apigw, apis } from "../helpers.ts";

const createApi = apis();

test("CreateStage, GetStage, UpdateStage and GetStages answer without the ApiId", async () => {
  const { ApiId } = await createApi("stage-never-returned");
  const key = { ApiId, StageName: "dev" };
  const created = await apigw.createStage(key);
  const listed = await apigw.getStages({ ApiId });
  expect(listed.Items).toHaveLength(1);
  expectLeftOut(
    {
      CreateStage: created,
      GetStage: await apigw.getStage(key),
      UpdateStage: await apigw.updateStage({ ...key, Description: "new" }),
      GetStages: listed,
    },
    { ApiId },
  );
});
