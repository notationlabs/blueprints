import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import { apigw, apis } from "../helpers.ts";

const create = apis();

test("quick create makes a $default stage with ApiGatewayManaged and AutoDeploy true; UpdateStage changes it, and DeleteStage succeeds but leaves it in place", async () => {
  const { ApiId } = await create("stage-managed", {
    Target: "https://example.com",
  });
  const input = { ApiId: ApiId!, StageName: "$default" };
  const { Items } = await apigw.getStages({ ApiId: ApiId! });
  expect(Items!.map((stage) => stage.StageName)).toEqual(["$default"]);
  expect(Items![0]!.ApiGatewayManaged).toBe(true);
  expect(Items![0]!.AutoDeploy).toBe(true);

  const updated = await apigw.updateStage({ ...input, Description: "changed" });
  expect(updated.Description).toBe("changed");

  await apigw.deleteStage(input);
  await sleep(5000);
  const read = await apigw.getStage(input);
  expect(read.ApiGatewayManaged).toBe(true);
  expect(read.Description).toBe("changed");
});
