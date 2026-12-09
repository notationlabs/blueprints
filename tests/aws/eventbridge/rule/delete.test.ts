import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  buses,
  eb,
  failure,
  name,
  queues,
  rules,
  sdk,
  withoutMetadata,
} from "../helpers.ts";

const bus = buses();
const rule = rules();
const queue = queues();

test("DeleteRule of a rule with a target is refused with ValidationException 400 'Rule can't be deleted since it has targets.', on the default bus and on a custom bus, and the rule and its target remain; once the target is removed, DeleteRule deletes the rule", async () => {
  const { arn } = await queue("rule-delete");
  const { Name: EventBusName } = await bus("delete");
  for (const where of [{}, { EventBusName }]) {
    const { Name } = await rule("delete-targets", where);
    await eb.putTargets({
      Rule: Name,
      ...where,
      Targets: [{ Id: "queue", Arn: arn }],
    });
    const error = await failure(eb.deleteRule({ Name, ...where }));
    expectError(error, AwsPreconditionError, {
      kind: "refused",
      code: "ValidationException",
      status: 400,
      message: "Rule can't be deleted since it has targets.",
    });
    expect((await eb.describeRule({ Name, ...where })).Name).toBe(Name);
    const { Targets } = await sdk.listTargetsByRule({ Rule: Name, ...where });
    expect(Targets?.map((t) => t.Id)).toEqual(["queue"]);
    await sdk.removeTargets({ Rule: Name, ...where, Ids: ["queue"] });
    await eb.deleteRule({ Name, ...where });
    expect((await eb.listRules({ NamePrefix: Name, ...where })).Rules).toEqual(
      [],
    );
  }
});

test("PutRule of the name of a rule at once after DeleteRule creates a new rule, with none of the deleted rule's values", async () => {
  const { Name, RuleArn } = await rule("reuse", { Description: "old" });
  await eb.deleteRule({ Name });
  const again = await eb.putRule({
    Name,
    ScheduleExpression: "rate(5 minutes)",
  });
  expect(again.RuleArn).toBe(RuleArn);
  const read = withoutMetadata(await eb.describeRule({ Name }));
  expect("Description" in read).toBe(false);
  expect("EventPattern" in read).toBe(false);
});

test("DeleteRule with Force true deletes a rule that no AWS service manages, as without Force", async () => {
  const { Name } = await rule("delete-force");
  await eb.deleteRule({ Name, Force: true });
  expect((await eb.listRules({ NamePrefix: Name })).Rules).toEqual([]);
});

test("DeleteRule answers nothing, and DeleteRule of a rule that doesn't exist, or no longer exists, succeeds, on the default bus and on a custom bus", async () => {
  const { Name: EventBusName } = await bus("delete-missing");
  for (const where of [{}, { EventBusName }]) {
    const { Name } = await rule("delete", where);
    expect(withoutMetadata(await eb.deleteRule({ Name, ...where }))).toEqual(
      {},
    );
    expect(withoutMetadata(await eb.deleteRule({ Name, ...where }))).toEqual(
      {},
    );
    const never = name("never");
    expect(
      withoutMetadata(await eb.deleteRule({ Name: never, ...where })),
    ).toEqual({});
  }
});
