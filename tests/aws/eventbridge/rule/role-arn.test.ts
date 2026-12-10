import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/eventbridge/index.ts";
import {
  destroyRole,
  roleName,
  sdk as iam,
  trustPolicy,
} from "../../iam/helpers.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  eb,
  failure,
  name,
  rules,
  testPattern,
  withoutMetadata,
  ruleValidation,
} from "../helpers.ts";

const rule = rules();
const roles: string[] = [];
// A role that EventBridge can assume, and one that only Lambda can.
let eventsRole: string;
let lambdaRole: string;

beforeAll(async () => {
  for (const service of ["events.amazonaws.com", "lambda.amazonaws.com"]) {
    const RoleName = roleName("eb-rule");
    roles.push(RoleName);
    const { Role } = await iam.createRole({
      RoleName,
      AssumeRolePolicyDocument: trustPolicy(service),
    });
    if (service.startsWith("events")) eventsRole = Role!.Arn!;
    else lambdaRole = Role!.Arn!;
  }
  // A new role takes a few seconds before EventBridge accepts it.
  const Name = name("role-wait");
  rule.track(Name);
  const started = Date.now();
  for (;;) {
    try {
      await eb.putRule({
        Name,
        EventPattern: testPattern,
        RoleArn: eventsRole,
      });
      // The other role, created at the same time, has had as long.
      await sleep(10_000);
      return;
    } catch (error) {
      if (Date.now() - started > 120_000) throw error;
      await sleep(3000);
    }
  }
}, 180_000);

afterAll(async () => {
  for (const RoleName of roles) await destroyRole(RoleName);
});

test("PutRule with the ARN of a role that events.amazonaws.com can assume sets RoleArn, which DescribeRule and ListRules read; PutRule of the rule without RoleArn removes it", async () => {
  const { Name } = await rule("role", { RoleArn: eventsRole });
  expect((await eb.describeRule({ Name })).RoleArn).toBe(eventsRole);
  const { Rules } = await eb.listRules({ NamePrefix: Name });
  expect(Rules.map((r) => r.RoleArn)).toEqual([eventsRole]);
  await eb.putRule({ Name, EventPattern: testPattern });
  expect("RoleArn" in withoutMetadata(await eb.describeRule({ Name }))).toBe(
    false,
  );
});

test("PutRule with the ARN of a role that doesn't exist, or of a role that events.amazonaws.com can't assume, is ValidationException 400 'Provided role '{arn}' cannot be assumed by principal 'events.amazonaws.com'.', and creates no rule", async () => {
  const missing = `arn:aws:iam::${await accountId()}:role/${roleName("missing")}`;
  for (const RoleArn of [missing, lambdaRole]) {
    const Name = name("role-refused");
    rule.track(Name);
    expectError(
      await failure(eb.putRule({ Name, EventPattern: testPattern, RoleArn })),
      AwsInvalidInputError,
      {
        ...ruleValidation,
        message: `Provided role '${RoleArn}' cannot be assumed by principal 'events.amazonaws.com'.`,
      },
    );
    expect((await eb.listRules({ NamePrefix: Name })).Rules).toEqual([]);
  }
});

test("PutRule with a RoleArn that isn't an ARN is ValidationException 400 'Parameter {value} is not valid. Reason: Provided Arn is not in correct format.'", async () => {
  const Name = name("role-not-arn");
  rule.track(Name);
  expectError(
    await failure(
      eb.putRule({ Name, EventPattern: testPattern, RoleArn: "not-an-arn" }),
    ),
    AwsInvalidInputError,
    {
      ...ruleValidation,
      message:
        "Parameter not-an-arn is not valid. Reason: Provided Arn is not in correct format.",
    },
  );
});
