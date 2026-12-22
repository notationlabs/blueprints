import { expect, test } from "vitest";
import {
  AwsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/cloudfront-keyvaluestore/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  etagOf,
  failure,
  keys,
  pairs,
  put,
  resources,
  violates,
} from "../helpers.ts";

const { store } = resources();

test.concurrent(
  "Keys and values keep case, spaces, path and escape characters, control characters and Unicode form",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    const names = [
      "k",
      "K",
      " k ",
      "é",
      "e\u0301",
      "a/b",
      "a%2Fb",
      "a+b",
      "a b",
      "a?x=1",
      "a/../b",
      "/x",
      "x/",
      "//",
      "%",
      "😀",
    ];
    const sent = Object.fromEntries(names.map((Key, i) => [Key, String(i)]));
    sent.json = '{"a": [1]}';
    sent.control = "a\u0000b\n";
    let IfMatch = await put(KvsARN, sent);
    expect(await pairs(KvsARN)).toEqual(sent);
    for (const Key of names) {
      const { Value } = await keys.getKey({ KvsARN, Key });
      expect(Value).toBe(sent[Key]);
      const single = await keys.putKey({
        KvsARN,
        Key,
        Value: "s" + Value,
        IfMatch,
      });
      expect(single.ItemCount).toBe(names.length + 2);
      IfMatch = single.ETag;
      sent[Key] = "s" + Value;
    }
    ({ ETag: IfMatch } = await keys.deleteKey({ KvsARN, Key: "a/b", IfMatch }));
    delete sent["a/b"];
    expect(await pairs(KvsARN)).toEqual(sent);
  },
);

test.concurrent(
  "The keys . and .. can be written, listed and deleted only with UpdateKeys and ListKeys",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    const IfMatch = await put(KvsARN, { ".": "1", "..": "2" });
    expect(await pairs(KvsARN)).toEqual({ ".": "1", "..": "2" });
    for (const Key of [".", ".."]) {
      const calls = [
        () => keys.putKey({ KvsARN, Key, Value: "3", IfMatch }),
        () => keys.deleteKey({ KvsARN, Key, IfMatch }),
      ];
      // The answer's body is XML without a code, which the SDK can't parse.
      for (const call of calls)
        expect(await failure(call())).toMatchObject({
          constructor: AwsInvalidInputError,
          status: 404,
          matched: { kind: "invalid input", status: 404 },
        });
      expect(await failure(keys.getKey({ KvsARN, Key }))).toMatchObject({
        code: "InvalidSignatureException",
        status: 403,
      });
    }
    await keys.updateKeys({
      KvsARN,
      IfMatch,
      Deletes: [{ Key: "." }, { Key: ".." }],
    });
    expect(await pairs(KvsARN)).toEqual({});
  },
);

test.concurrent(
  "An empty key is refused by the writes, and GetKey succeeds with an answer that has none of its fields",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    const IfMatch = await put(KvsARN, { a: "1" });
    for (const call of [
      () => keys.putKey({ KvsARN, Key: "", Value: "1", IfMatch }),
      () => keys.deleteKey({ KvsARN, Key: "", IfMatch }),
    ])
      expect(await failure(call())).toMatchObject({
        constructor: AwsInvalidInputError,
        status: 404,
      });
    const empty = (member: string) => ({
      code: "ValidationException",
      status: 400,
      message: violates(
        `Value '' at '${member}.{n}.member.key' failed to satisfy constraint: Member must have length greater than or equal to 1`,
      ),
    });
    const Puts = [
      { Key: "b", Value: "2" },
      { Key: "", Value: "1" },
    ];
    expectError(
      await failure(keys.updateKeys({ KvsARN, IfMatch, Puts })),
      AwsInvalidInputError,
      empty("puts"),
    );
    const Deletes = [{ Key: "a" }, { Key: "" }];
    expectError(
      await failure(keys.updateKeys({ KvsARN, IfMatch, Deletes })),
      AwsInvalidInputError,
      empty("deletes"),
    );
    // The SDK adds the metadata of the call.
    const answer = await keys.getKey({ KvsARN, Key: "" });
    expect(Object.keys(answer)).toEqual(["$metadata"]);
    expect(await pairs(KvsARN)).toEqual({ a: "1" });
  },
);

test.concurrent(
  "Every write answers a key of only whitespace with InternalServerException and applies nothing",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    const IfMatch = await put(KvsARN, { a: "1" });
    for (const Key of [" ", "\n"])
      for (const call of [
        () => keys.putKey({ KvsARN, Key, Value: "1", IfMatch }),
        () => keys.deleteKey({ KvsARN, Key, IfMatch }),
        () =>
          keys.updateKeys({
            KvsARN,
            IfMatch,
            Puts: [
              { Key: "b", Value: "2" },
              { Key, Value: "1" },
            ],
          }),
      ])
        expectError(await failure(call()), AwsError, {
          code: "InternalServerException",
          status: 500,
          message: "Internal Server Error occured",
        });
    expect(await pairs(KvsARN)).toEqual({ a: "1" });
    expect(await etagOf(KvsARN)).toBe(IfMatch);
  },
);
