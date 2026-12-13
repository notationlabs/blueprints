import { expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import { buses, eb, name, queues, rules } from "../helpers.ts";

const bus = buses();
const rule = rules();
const queue = queues();

test("PutTargets, ListTargetsByRule and RemoveTargets answer without the Rule and the EventBusName", async () => {
  const { Name: EventBusName } = await bus("tgt-never-returned");
  const { Name: Rule } = await rule("tgt-never-returned", { EventBusName });
  const { arn } = await queue(name("tgt-nr"));
  const key = { Rule, EventBusName };
  const put = await eb.putTargets({ ...key, Targets: [{ Id: "t", Arn: arn }] });
  const listed = await eb.listTargetsByRule(key);
  expect(listed.Targets).toHaveLength(1);
  expectLeftOut(
    {
      PutTargets: put,
      ListTargetsByRule: listed,
      RemoveTargets: await eb.removeTargets({ ...key, Ids: ["t"] }),
    },
    key,
  );
});
