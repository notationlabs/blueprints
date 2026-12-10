import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { buses, eb, failure, name, queues, rules } from "../helpers.ts";

const rule = rules();
const bus = buses();
const queue = queues();

test("PutTargets, RemoveTargets and ListTargetsByRule on a rule that doesn't exist are ResourceNotFoundException 400 'Rule {rule} does not exist on EventBus {bus}.', on the default bus and on a custom bus, and also for a rule of another bus", async () => {
  const { arn } = await queue("tgt-norule");
  const { Name: Bus } = await bus("tgt-norule");
  const { Name: OtherBusRule } = await rule("tgt-norule", {
    EventBusName: Bus,
  });
  const cases = [
    { Rule: name("tgt-missing"), EventBusName: undefined, shown: "default" },
    { Rule: name("tgt-missing"), EventBusName: Bus, shown: Bus },
    // The rule exists, but on the custom bus, not on the default bus.
    { Rule: OtherBusRule, EventBusName: undefined, shown: "default" },
  ];
  for (const { Rule, EventBusName, shown } of cases) {
    const entry = {
      code: "ResourceNotFoundException",
      status: 400,
      message: "Rule {Rule} does not exist on EventBus {EventBusName}.",
    };
    const calls = [
      [
        () =>
          eb.putTargets({
            Rule,
            EventBusName,
            Targets: [{ Id: "t", Arn: arn }],
          }),
        AwsInvalidInputError,
        "invalid input",
      ],
      [
        () => eb.removeTargets({ Rule, EventBusName, Ids: ["t"] }),
        AwsNotFoundError,
        "not found",
      ],
      [
        () => eb.listTargetsByRule({ Rule, EventBusName }),
        AwsNotFoundError,
        "not found",
      ],
    ] as const;
    for (const [call, Class, kind] of calls) {
      const error = await failure(call());
      expectError(error, Class, { ...entry, kind });
      expect(error.message).toBe(
        `Rule ${Rule} does not exist on EventBus ${shown}.`,
      );
    }
  }
  expect(
    (await eb.listTargetsByRule({ Rule: OtherBusRule, EventBusName: Bus }))
      .Targets,
  ).toEqual([]);
});

test("PutTargets, RemoveTargets and ListTargetsByRule with an event bus that doesn't exist are ResourceNotFoundException 400 'Event bus {bus} does not exist.', also when the rule exists on the default bus", async () => {
  const { arn } = await queue("tgt-nobus");
  const { Name: Rule } = await rule("tgt-nobus");
  const EventBusName = name("tgt-nobus");
  const calls = [
    [
      () =>
        eb.putTargets({ Rule, EventBusName, Targets: [{ Id: "t", Arn: arn }] }),
      AwsInvalidInputError,
      "invalid input",
    ],
    [
      () => eb.removeTargets({ Rule, EventBusName, Ids: ["t"] }),
      AwsNotFoundError,
      "not found",
    ],
    [
      () => eb.listTargetsByRule({ Rule, EventBusName }),
      AwsNotFoundError,
      "not found",
    ],
  ] as const;
  for (const [call, Class, kind] of calls) {
    expectError(await failure(call()), Class, {
      kind,
      code: "ResourceNotFoundException",
      status: 400,
      message: "Event bus {EventBusName} does not exist.",
    });
  }
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([]);
});

test("EventBusName takes the bus's ARN as well as its name: PutTargets with the ARN puts the target that ListTargetsByRule with the name lists, and RemoveTargets with the ARN removes it", async () => {
  const { arn } = await queue("tgt-busarn");
  const { Name: Bus, EventBusArn } = await bus("tgt-busarn");
  const { Name: Rule } = await rule("tgt-busarn", { EventBusName: Bus });

  await eb.putTargets({
    Rule,
    EventBusName: EventBusArn,
    Targets: [{ Id: "t", Arn: arn }],
  });
  expect(
    (await eb.listTargetsByRule({ Rule, EventBusName: Bus })).Targets,
  ).toEqual([{ Id: "t", Arn: arn }]);
  expect(
    (await eb.listTargetsByRule({ Rule, EventBusName: EventBusArn })).Targets,
  ).toEqual([{ Id: "t", Arn: arn }]);
  await eb.removeTargets({ Rule, EventBusName: EventBusArn, Ids: ["t"] });
  expect(
    (await eb.listTargetsByRule({ Rule, EventBusName: Bus })).Targets,
  ).toEqual([]);
});
