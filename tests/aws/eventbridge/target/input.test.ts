import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  type PutTargetsInput,
} from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { eb, failure, queues, rules } from "../helpers.ts";

const rule = rules();
const queue = queues();

type Target = Omit<PutTargetsInput["Targets"][number], "Id" | "Arn">;

// The aws/eventbridge/target entry of a value that PutTargets refuses.
const invalid = (message: string) => ({
  kind: "invalid input",
  code: "ValidationException",
  status: 400,
  message,
});

// Puts the target `t` with the queue's ARN and the other values of `target`
// on a new rule, after a target `t` without them, and returns the rule's
// name.
async function setup(label: string) {
  const { Name: Rule } = await rule(label);
  const { arn } = await queue(label);
  await eb.putTargets({ Rule, Targets: [{ Id: "t", Arn: arn }] });
  const put = (target: Target) =>
    eb.putTargets({ Rule, Targets: [{ Id: "t", Arn: arn, ...target }] });
  // The target as it was put first, which a refused call leaves.
  const unchanged = async () =>
    expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
      { Id: "t", Arn: arn },
    ]);
  return { Rule, arn, put, unchanged };
}

test("PutTargets with two of Input, InputPath and InputTransformer is ValidationException 400 'Only one of Input, InputPath, or InputTransformer must be provided for target {id}.', for each pair, and changes nothing", async () => {
  const { put, unchanged } = await setup("tgt-input-excl");
  const transformer = { InputTemplate: '"x"' };
  for (const target of [
    { Input: "{}", InputPath: "$.detail" },
    { Input: "{}", InputTransformer: transformer },
    { InputPath: "$.detail", InputTransformer: transformer },
  ]) {
    expectError(
      await failure(put(target)),
      AwsInvalidInputError,
      invalid(
        "Only one of Input, InputPath, or InputTransformer must be provided for target {Id}.",
      ),
    );
  }
  await unchanged();
});

test("PutTargets with an Input that isn't JSON is ValidationException 400 'JSON syntax error in input for target {id}: ...'; an Input of any JSON value, such as 5, and an empty Input are accepted and read back as sent", async () => {
  const { Rule, arn, put, unchanged } = await setup("tgt-input-json");
  expectError(
    await failure(put({ Input: "{not json" })),
    AwsInvalidInputError,
    invalid("JSON syntax error in input for target {Id}: {detail}"),
  );
  await unchanged();

  for (const Input of ["5", ""]) {
    await put({ Input });
    expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
      { Id: "t", Arn: arn, Input },
    ]);
  }
});

test("an Input of 8,192 characters is accepted, and of 8,193 is ValidationException 400 'Member must have length less than or equal to 8192'", async () => {
  const { put } = await setup("tgt-input-len");
  await put({ Input: JSON.stringify("a".repeat(8190)) });
  expectError(
    await failure(put({ Input: JSON.stringify("a".repeat(8191)) })),
    AwsInvalidInputError,
    invalid(
      "1 validation error detected: Value '{value}' at 'targets.1.member.input' failed to satisfy constraint: Member must have length less than or equal to 8192",
    ),
  );
});

test("an InputPath that isn't a JSONPath, such as `detail`, is ValidationException 400 'InputPath for target {id} is invalid.', and one of 257 characters is refused for the length 256; `$.detail` is accepted and read back", async () => {
  const { Rule, arn, put, unchanged } = await setup("tgt-input-path");
  expectError(
    await failure(put({ InputPath: "detail" })),
    AwsInvalidInputError,
    invalid("InputPath for target {Id} is invalid."),
  );
  expectError(
    await failure(put({ InputPath: "$." + "a".repeat(255) })),
    AwsInvalidInputError,
    invalid(
      "1 validation error detected: Value '{value}' at 'targets.1.member.inputPath' failed to satisfy constraint: Member must have length less than or equal to 256",
    ),
  );
  await unchanged();

  await put({ InputPath: "$.detail" });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    { Id: "t", Arn: arn, InputPath: "$.detail" },
  ]);
});

test("an InputTransformer is read back as sent, and one with only an InputTemplate is accepted and read back without InputPathsMap", async () => {
  const { Rule, arn, put } = await setup("tgt-transformer");
  const InputTransformer = {
    InputPathsMap: { a: "$.detail" },
    InputTemplate: '{"x": <a>}',
  };
  await put({ InputTransformer });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    { Id: "t", Arn: arn, InputTransformer },
  ]);

  await put({ InputTransformer: { InputTemplate: '"plain"' } });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    { Id: "t", Arn: arn, InputTransformer: { InputTemplate: '"plain"' } },
  ]);
});

test("PutTargets refuses an InputTransformer whose path isn't a JSONPath, whose template isn't JSON once its placeholders are filled, whose template has a placeholder that InputPathsMap doesn't have, or whose template is empty, each with ValidationException 400, and changes nothing", async () => {
  const { put, unchanged } = await setup("tgt-transformer-bad");
  const cases: Array<[Target["InputTransformer"], string]> = [
    [
      { InputPathsMap: { a: "detail" }, InputTemplate: '"<a>"' },
      "InputPath for target {Id} is invalid.",
    ],
    [
      { InputPathsMap: { a: "$.detail" }, InputTemplate: "{not json <a>" },
      "Invalid InputTemplate for target {Id} : {detail}.",
    ],
    [
      { InputPathsMap: { a: "$.detail" }, InputTemplate: "plain <a>" },
      "Invalid InputTemplate for target {Id} : {detail}.",
    ],
    [
      { InputPathsMap: { a: "$.detail" }, InputTemplate: '{"x": <b>}' },
      "InputTemplate for target {Id} contains invalid placeholder {name}.",
    ],
    [
      { InputTemplate: "" },
      "1 validation error detected: Value '' at 'targets.1.member.inputTransformer.inputTemplate' failed to satisfy constraint: Member must have length greater than or equal to 1",
    ],
  ];
  for (const [InputTransformer, message] of cases) {
    expectError(
      await failure(put({ InputTransformer })),
      AwsInvalidInputError,
      invalid(message),
    );
  }
  await unchanged();
});

test("PutTargets refuses an InputPathsMap key with a character other than A-Z, a-z, 0-9, _ and -, such as a space or a dot, and an InputPathsMap of 101 entries, each with ValidationException 400", async () => {
  const { put, unchanged } = await setup("tgt-paths-map");
  for (const key of ["a b", "aws.events.event"]) {
    expectError(
      await failure(
        put({
          InputTransformer: {
            InputPathsMap: { [key]: "$.detail" },
            InputTemplate: '"x"',
          },
        }),
      ),
      AwsInvalidInputError,
      invalid(
        "1 validation error detected: Value '{value}' at 'targets.1.member.inputTransformer.inputPathsMap' failed to satisfy constraint: Map keys must satisfy constraint: [Member must have length less than or equal to 256, Member must have length greater than or equal to 1, Member must satisfy regular expression pattern: [A-Za-z0-9\\_\\-]+]",
      ),
    );
  }
  const many = Object.fromEntries(
    Array.from({ length: 101 }, (_, i) => [`k${i}`, "$.detail"]),
  );
  expectError(
    await failure(
      put({ InputTransformer: { InputPathsMap: many, InputTemplate: '"x"' } }),
    ),
    AwsInvalidInputError,
    invalid(
      "1 validation error detected: Value '{value}' at 'targets.1.member.inputTransformer.inputPathsMap' failed to satisfy constraint: Member must have length less than or equal to 100",
    ),
  );
  await unchanged();
});
