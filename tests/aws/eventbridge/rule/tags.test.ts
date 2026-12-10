import { expect, test } from "vitest";
import { buses, eb, rules, testPattern, withoutMetadata } from "../helpers.ts";

const bus = buses();
const rule = rules();

test("PutRule of a new rule with Tags sets them, on the default bus and on a custom bus: neither PutRule's answer nor DescribeRule nor ListRules returns them, and ListTagsForResource of the RuleArn reads them", async () => {
  const { Name: EventBusName } = await bus("tags");
  for (const where of [{}, { EventBusName }]) {
    const { Name, ...answer } = await rule("tags", {
      ...where,
      Tags: [
        { Key: "team", Value: "a" },
        { Key: "empty", Value: "" },
      ],
    });
    expect(Object.keys(withoutMetadata(answer))).toEqual(["RuleArn"]);
    expect("Tags" in (await eb.describeRule({ Name, ...where }))).toBe(false);
    const { Rules } = await eb.listRules({ NamePrefix: Name, ...where });
    expect(Rules.every((r) => !("Tags" in r))).toBe(true);
    const { Tags } = await eb.listTagsForResource({
      ResourceARN: answer.RuleArn,
    });
    expect(Tags?.map(({ Key, Value }) => `${Key}=${Value}`).sort()).toEqual([
      "empty=",
      "team=a",
    ]);
  }
});

test("PutRule of an existing rule ignores its Tags: it doesn't add, change or remove a tag, with other Tags or with none, while it changes the rule's other fields", async () => {
  const { Name, RuleArn } = await rule("tags-update", {
    Tags: [{ Key: "team", Value: "a" }],
  });
  const tags = async () =>
    (await eb.listTagsForResource({ ResourceARN: RuleArn })).Tags;
  await eb.putRule({
    Name,
    EventPattern: testPattern,
    Description: "changed",
    Tags: [
      { Key: "team", Value: "b" },
      { Key: "added", Value: "c" },
    ],
  });
  expect((await eb.describeRule({ Name })).Description).toBe("changed");
  expect(await tags()).toEqual([{ Key: "team", Value: "a" }]);
  await eb.putRule({ Name, EventPattern: testPattern });
  expect(await tags()).toEqual([{ Key: "team", Value: "a" }]);
});
