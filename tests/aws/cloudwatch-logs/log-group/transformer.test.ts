import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import type { LogGroupClass } from "../../../../blueprints/aws/cloudwatch-logs/log-group.ts";
import {
  describe as read,
  destroy,
  failure,
  groupName,
  logs,
  missingGroup,
  standardOnly,
  withoutMetadata,
} from "./helpers.ts";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPreconditionError,
  type PutTransformerInput,
} from "../../../../blueprints/aws/cloudwatch-logs/index.ts";
import { expectError } from "../../../helpers.ts";

type Processor = PutTransformerInput["transformerConfig"][number];

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

async function newGroup(
  label: string,
  logGroupClass?: LogGroupClass,
): Promise<string> {
  const name = groupName(label);
  names.push(name);
  await logs.createLogGroup({ logGroupName: name, logGroupClass });
  return name;
}

function put(name: string, transformerConfig: Processor[]) {
  return logs
    .putTransformer({ logGroupIdentifier: name, transformerConfig })
    .then(withoutMetadata);
}

function get(name: string) {
  return logs
    .getTransformer({ logGroupIdentifier: name })
    .then(withoutMetadata);
}

async function remove(name: string) {
  await logs.deleteTransformer({ logGroupIdentifier: name });
}

const putError = async (name: string, transformerConfig: Processor[]) =>
  failure(put(name, transformerConfig));
// Asserts that a put is refused with `refusal.entry`, an entry of kind
// `invalid input`, and with `refusal.message`, which shows the values that the
// entry's template has placeholders for.
async function expectRefusal(
  name: string,
  transformerConfig: Processor[],
  refusal: { entry: ReturnType<typeof invalid>; message: string },
) {
  const error = await failure(put(name, transformerConfig));
  expectError(error, AwsInvalidInputError, refusal.entry);
  expect(error.message).toBe(refusal.message);
}
const getError = async (name: string) => failure(get(name));
const removeError = async (name: string) => failure(remove(name));

// An entry of PutTransformer that refuses the processors.
function invalid(message: string) {
  return {
    kind: "invalid input",
    code: "InvalidParameterException",
    status: 400,
    message,
    callMayHaveApplied: false,
  };
}

const addKeys: Processor = {
  addKeys: { entries: [{ key: "team", value: "core" }] },
};
const copyValue: Processor = {
  copyValue: { entries: [{ source: "a", target: "b" }] },
};

test("a transformer reads back at once by name or ARN, with its processors in order, overwriteIfExists filled in, and the group name as logGroupIdentifier", async () => {
  const name = await newGroup("transformer-put");
  const arn = (await read(name))!.logGroupArn;
  expect(await put(name, [{ parseJSON: {} }, addKeys])).toEqual({});
  const expected = {
    logGroupIdentifier: name,
    creationTime: expect.any(Number),
    lastModifiedTime: expect.any(Number),
    transformerConfig: [
      { parseJSON: {} },
      {
        addKeys: {
          entries: [{ key: "team", value: "core", overwriteIfExists: false }],
        },
      },
    ],
  };
  const byName = await get(name);
  expect(byName).toEqual(expected);
  expect(byName.lastModifiedTime).toBe(byName.creationTime);
  expect(await get(arn)).toEqual(byName);
});

test("GetTransformer returns overwriteIfExists and flatten as false when the put leaves them out", async () => {
  const name = await newGroup("transformer-defaults");
  const entry = { source: "a", target: "b" };
  await put(name, [
    { parseKeyValue: {} },
    { copyValue: { entries: [entry] } },
    { moveKeys: { entries: [entry] } },
    { renameKeys: { entries: [{ key: "c", renameTo: "d" }] } },
    { listToMap: { source: "e", key: "f" } },
  ]);
  expect((await get(name)).transformerConfig).toEqual([
    { parseKeyValue: { overwriteIfExists: false } },
    { copyValue: { entries: [{ ...entry, overwriteIfExists: false }] } },
    { moveKeys: { entries: [{ ...entry, overwriteIfExists: false }] } },
    {
      renameKeys: {
        entries: [{ key: "c", renameTo: "d", overwriteIfExists: false }],
      },
    },
    { listToMap: { source: "e", key: "f", flatten: false } },
  ]);
});

test("a second put, by ARN, replaces the whole processor list, keeps creationTime and changes lastModifiedTime", async () => {
  const name = await newGroup("transformer-replace");
  const arn = (await read(name))!.logGroupArn;
  await put(name, [{ parseJSON: {} }, addKeys]);
  const first = await get(name);
  await sleep(50);
  await put(arn, [{ parseJSON: { source: "@message" } }]);
  const second = await get(name);
  expect(second.transformerConfig).toEqual([
    { parseJSON: { source: "@message" } },
  ]);
  expect(second.creationTime).toBe(first.creationTime);
  expect(second.lastModifiedTime).toBeGreaterThan(first.lastModifiedTime!);
});

test("get on a log group with no transformer returns an empty transformerConfig and no other members", async () => {
  const name = await newGroup("transformer-none");
  expect(await get(name)).toEqual({ transformerConfig: [] });
});

test("delete removes the transformer, and delete on a log group without one is refused with ResourceNotFoundException", async () => {
  const name = await newGroup("transformer-delete");
  const arn = (await read(name))!.logGroupArn;
  // The entry has a placeholder for the name, so this checks the message too.
  const absent = async (identifier: string) => {
    const error = await failure(remove(identifier));
    expectError(error, AwsPreconditionError, {
      kind: "refused",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Transformer does not exist on log group '{log_group_name}'",
    });
    expect(error.message).toBe(
      `Transformer does not exist on log group '${name}'`,
    );
  };
  await absent(name);
  await put(name, [{ parseJSON: {} }]);
  await remove(arn);
  expect(await get(name)).toEqual({ transformerConfig: [] });
  await absent(name);
  await absent(arn);
});

test("a put after a delete sets a new creationTime", async () => {
  const name = await newGroup("transformer-recreate");
  await put(name, [{ parseJSON: {} }]);
  const first = await get(name);
  await remove(name);
  await sleep(50);
  await put(name, [{ parseJSON: {} }]);
  const second = await get(name);
  expect(second.creationTime).toBeGreaterThan(first.creationTime!);
});

test("INFREQUENT_ACCESS, ESSENTIALS and DELIVERY groups refuse PutTransformer, GetTransformer and DeleteTransformer with ValidationException", async () => {
  for (const logGroupClass of [
    "INFREQUENT_ACCESS",
    "ESSENTIALS",
    "DELIVERY",
  ] as const) {
    const name = await newGroup(
      `transformer-${logGroupClass.toLowerCase()}`,
      logGroupClass,
    );
    expectError(
      await putError(name, [{ parseJSON: {} }]),
      AwsPreconditionError,
      standardOnly,
    );
    expectError(await getError(name), AwsPreconditionError, standardOnly);
    expectError(await removeError(name), AwsPreconditionError, standardOnly);
  }
});

test("put, get and delete of a transformer on a missing log group are refused with ResourceNotFoundException", async () => {
  const name = groupName("transformer-missing");
  expectError(
    await putError(name, [{ parseJSON: {} }]),
    AwsNotFoundError,
    missingGroup,
  );
  expectError(await getError(name), AwsNotFoundError, missingGroup);
  expectError(await removeError(name), AwsNotFoundError, missingGroup);
});

test("put accepts 20 processors, refuses 0 and 21 with InvalidParameterException, and a refused put leaves the transformer unchanged", async () => {
  const name = await newGroup("transformer-count");
  const lower = (i: number): Processor => ({
    lowerCaseString: { withKeys: [`k${i}`] },
  });
  const twenty = [
    { parseJSON: {} },
    ...Array.from({ length: 19 }, (_, i) => lower(i)),
  ];
  await put(name, twenty);
  const before = await get(name);
  expect(before.transformerConfig).toHaveLength(20);
  expectError(
    await putError(name, []),
    AwsInvalidInputError,
    invalid(
      "1 validation error detected: Value at 'transformerConfig' failed to satisfy constraint: Member must have length greater than or equal to 1",
    ),
  );
  expectError(
    await putError(name, [...twenty, lower(19)]),
    AwsInvalidInputError,
    invalid(
      "1 validation error detected: Value at 'transformerConfig' failed to satisfy constraint: Member must have length less than or equal to 20",
    ),
  );
  expect(await get(name)).toEqual(before);
});

test("put refuses a config that doesn't begin with a parser, a vended-log parser that isn't first, and two vended-log parsers", async () => {
  const name = await newGroup("transformer-parser");
  const noParser = {
    entry: invalid(
      "Transformer config should begin with parser. Allowed parsers are {parser_names}",
    ),
    message:
      "Transformer config should begin with parser. Allowed parsers are parsePostgres, parseWAF, parseCloudfront, parseCloudfrontOCSF, parseRoute53, parseLambda, parseVPC, parseSyslog, parseRDS, parseCiscoFTD, parseF5BigIP, parseCiscoISE, parseForescoutNac, parseInfobloxDDI, parseToOCSF, parseJSON, grok, csv, parseKeyValue",
  };
  await expectRefusal(name, [addKeys], noParser);
  await expectRefusal(name, [addKeys, { parseJSON: {} }], noParser);
  await expectRefusal(name, [{ parseJSON: {} }, { parseVPC: {} }], {
    entry: invalid(
      "Log processor {processor_type} must be in the first position of the processor list",
    ),
    message:
      "Log processor parseVPC must be in the first position of the processor list",
  });
  expectError(
    await putError(name, [{ parseVPC: {} }, { parseVPC: {} }]),
    AwsInvalidInputError,
    invalid("Transformer config should have a maximum of 1 built in parser"),
  );
  expect(await get(name)).toEqual({ transformerConfig: [] });
});

test("put refuses a second addKeys or copyValue processor, and accepts six parsers and two grok processors", async () => {
  const name = await newGroup("transformer-repeat");
  const repeated = invalid(
    "Transformer config should have a maximum of 1 {processor_type} processors",
  );
  await expectRefusal(name, [{ parseJSON: {} }, addKeys, addKeys], {
    entry: repeated,
    message: "Transformer config should have a maximum of 1 addKeys processors",
  });
  await expectRefusal(name, [{ parseJSON: {} }, copyValue, copyValue], {
    entry: repeated,
    message:
      "Transformer config should have a maximum of 1 copyValue processors",
  });
  const sixParsers = Array.from({ length: 6 }, () => ({ parseJSON: {} }));
  await put(name, sixParsers);
  expect((await get(name)).transformerConfig).toEqual(sixParsers);
  const twoGrok = [
    { grok: { match: "%{WORD:a}" } },
    { grok: { match: "%{WORD:b}" } },
  ];
  await put(name, twoGrok);
  expect((await get(name)).transformerConfig).toEqual(twoGrok);
});

test("put refuses a processor with no type, a processor with two types, and a grok pattern that isn't defined", async () => {
  const name = await newGroup("transformer-processor");
  expectError(
    await putError(name, [{}]),
    AwsInvalidInputError,
    invalid("Processor cannot be null"),
  );
  expectError(
    await putError(name, [{ parseJSON: {}, ...addKeys }]),
    AwsInvalidInputError,
    invalid("Processor can only be of a single type"),
  );
  await expectRefusal(name, [{ grok: { match: "%{NOTAPATTERN:x}" } }], {
    entry: invalid("No definition for key '{pattern}' found"),
    message: "No definition for key 'NOTAPATTERN' found",
  });
  expect(await get(name)).toEqual({ transformerConfig: [] });
});

test("DeleteLogGroup deletes a group that has a transformer, and a re-created group of the same name has none", async () => {
  const name = await newGroup("transformer-group-delete");
  await put(name, [{ parseJSON: {} }]);
  await logs.deleteLogGroup({ logGroupName: name });
  expect(await read(name)).toBeUndefined();
  await logs.createLogGroup({ logGroupName: name });
  expect(await get(name)).toEqual({ transformerConfig: [] });
});
