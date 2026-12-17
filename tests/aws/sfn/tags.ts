import { expect } from "vitest";
import { matchError } from "@notation/blueprints-core";
import {
  AwsPermissionError,
  AwsQuotaExceededError,
} from "../../../blueprints/aws/sfn/index.ts";
import { expectError } from "../../helpers.ts";
import { client, failure, invalid, tags } from "./helpers.ts";

export const initialTags = [
  { key: "owner", value: "first" },
  { key: "Owner", value: "aws:keep" },
  { key: "owner", value: "last" },
  { key: "path/sub", value: "" },
];

export async function verifyTagWrites(resourceArn: string) {
  const retained = [initialTags[1], initialTags[3]];
  const check = async (entries: typeof initialTags) => {
    const actual = await tags(resourceArn);
    expect(actual).toHaveLength(entries.length);
    expect(actual).toEqual(expect.arrayContaining(entries));
  };
  await check([initialTags[2], ...retained]);
  const added = [
    { key: "owner", value: "aws:changed" },
    { key: "new", value: "" },
  ];
  await client.tagResource({ resourceArn, tags: [initialTags[0], ...added] });
  await check([...added, ...retained]);
  await client.tagResource({ resourceArn, tags: [] });
  await client.untagResource({ resourceArn, tagKeys: [] });
  await check([...added, ...retained]);
  await client.untagResource({
    resourceArn,
    tagKeys: ["owner", "absent", "new"],
  });
  await check(retained);
  await client.untagResource({ resourceArn, tagKeys: ["Owner", "path/sub"] });
  await check([]);
}

export async function verifyTagErrors(
  send: (entries: typeof initialTags) => Promise<unknown>,
) {
  const missingKey = await invalid(
    send([{ value: "v" } as never]),
    "AccessDeniedException",
    "TagKey cannot be null",
  );
  expect(matchError(missingKey)).toMatchObject({
    kind: "invalid input",
    message: "TagKey cannot be null",
  });
  expectError(
    await failure(send([{ key: "aws:x", value: "v" }])),
    AwsPermissionError,
    {
      code: "AccessDeniedException",
      status: 400,
      message: "Caller is an end user and not allowed to mutate system tags",
    },
  );
  await invalid(
    send([{ key: "missing" } as never]),
    "InvalidParameterValueException",
    "Illegal tag, missing tag key or value. To tag successfully, you must specify both key and value.",
  );
  for (const entry of [
    { key: "!", value: "v" },
    { key: "key", value: "!" },
  ]) {
    await invalid(
      send([entry]),
      "InvalidParameterValueException",
      "Tag values and keys may only contain unicode letters, digits, whitespace, or one of these symbols: _ . : = + - @",
    );
  }
  for (const entry of [
    { key: "", value: "v" },
    { key: "k".repeat(129), value: "v" },
    { key: "k", value: "v".repeat(257) },
  ]) {
    await invalid(send([entry]), "ValidationException");
  }
  const tooMany = Array.from({ length: 51 }, (_, i) => ({
    key: "k" + i,
    value: "v",
  }));
  expectError(await failure(send(tooMany)), AwsQuotaExceededError, {
    code: "TooManyTags",
    status: 400,
  });
}
