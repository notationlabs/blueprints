import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import { matchError } from "@notation/blueprints-core";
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
import type { PutTransformerInput } from "../../../../blueprints/aws/cloudwatch-logs/index.ts";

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
  matchError(await failure(put(name, transformerConfig)), logs.putTransformer);
// The entry that a refused put matched, and the error's message, which shows
// the values that the entry's template has placeholders for.
const putRefusal = async (name: string, transformerConfig: Processor[]) => {
  const error = await failure(put(name, transformerConfig));
  return {
    entry: matchError(error, logs.putTransformer),
    message: error.message,
  };
};
const getError = async (name: string) =>
  matchError(await failure(get(name)), logs.getTransformer);
const removeError = async (name: string) =>
  matchError(await failure(remove(name)), logs.deleteTransformer);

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
    expect(matchError(error, logs.deleteTransformer)).toEqual({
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
    expect(await putError(name, [{ parseJSON: {} }])).toEqual(standardOnly);
    expect(await getError(name)).toEqual(standardOnly);
    expect(await removeError(name)).toEqual(standardOnly);
  }
});

test("put, get and delete of a transformer on a missing log group are refused with ResourceNotFoundException", async () => {
  const name = groupName("transformer-missing");
  expect(await putError(name, [{ parseJSON: {} }])).toEqual(missingGroup);
  expect(await getError(name)).toEqual(missingGroup);
  expect(await removeError(name)).toEqual(missingGroup);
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
  expect(await putError(name, [])).toEqual(
    invalid(
      "1 validation error detected: Value at 'transformerConfig' failed to satisfy constraint: Member must have length greater than or equal to 1",
    ),
  );
  expect(await putError(name, [...twenty, lower(19)])).toEqual(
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
  expect(await putRefusal(name, [addKeys])).toEqual(noParser);
  expect(await putRefusal(name, [addKeys, { parseJSON: {} }])).toEqual(
    noParser,
  );
  expect(await putRefusal(name, [{ parseJSON: {} }, { parseVPC: {} }])).toEqual(
    {
      entry: invalid(
        "Log processor {processor_type} must be in the first position of the processor list",
      ),
      message:
        "Log processor parseVPC must be in the first position of the processor list",
    },
  );
  expect(await putError(name, [{ parseVPC: {} }, { parseVPC: {} }])).toEqual(
    invalid("Transformer config should have a maximum of 1 built in parser"),
  );
  expect(await get(name)).toEqual({ transformerConfig: [] });
});

test("put refuses a second addKeys or copyValue processor, and accepts six parsers and two grok processors", async () => {
  const name = await newGroup("transformer-repeat");
  const repeated = invalid(
    "Transformer config should have a maximum of 1 {processor_type} processors",
  );
  expect(await putRefusal(name, [{ parseJSON: {} }, addKeys, addKeys])).toEqual(
    {
      entry: repeated,
      message:
        "Transformer config should have a maximum of 1 addKeys processors",
    },
  );
  expect(
    await putRefusal(name, [{ parseJSON: {} }, copyValue, copyValue]),
  ).toEqual({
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
  expect(await putError(name, [{}])).toEqual(
    invalid("Processor cannot be null"),
  );
  expect(await putError(name, [{ parseJSON: {}, ...addKeys }])).toEqual(
    invalid("Processor can only be of a single type"),
  );
  expect(
    await putRefusal(name, [{ grok: { match: "%{NOTAPATTERN:x}" } }]),
  ).toEqual({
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
