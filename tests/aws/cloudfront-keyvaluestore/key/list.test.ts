import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront-keyvaluestore/index.ts";
import { expectError } from "../../../helpers.ts";
import { etagOf, failure, keys, put, resources, violates } from "../helpers.ts";

const { store } = resources();
const invalid = async (call: Promise<unknown>, message: string) =>
  expectError(await failure(call), AwsInvalidInputError, {
    code: "ValidationException",
    status: 400,
    message,
  });

test.concurrent(
  "ListKeys returns pairs in key order, 10 a page by default and up to 50, with a token that reads later changes",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    const names = Array.from({ length: 24 }, (_, i) => "k" + (i + 10));
    await put(
      KvsARN,
      Object.fromEntries(names.toReversed().map((Key) => [Key, "v" + Key])),
    );
    const page = async (input = {}) => {
      const { Items, NextToken } = await keys.listKeys({ KvsARN, ...input });
      for (const { Key, Value } of Items) expect(Value).toBe("v" + Key);
      return { found: Items.map((item) => item.Key), NextToken };
    };
    const first = await page();
    expect(first.found).toEqual(names.slice(0, 10));
    const second = await page({ NextToken: first.NextToken });
    expect(second.found).toEqual(names.slice(10, 20));
    const third = await page({ NextToken: second.NextToken });
    expect(third.found).toEqual(names.slice(20));
    expect(third.NextToken).toBeUndefined();
    const whole = await page({ MaxResults: 50 });
    expect(whole.found).toEqual(names);
    const shorter = { NextToken: first.NextToken, MaxResults: 3 };
    expect((await page(shorter)).found).toEqual(names.slice(10, 13));

    await keys.updateKeys({
      KvsARN,
      IfMatch: await etagOf(KvsARN),
      Puts: [
        { Key: "k00", Value: "vk00" },
        { Key: "k215", Value: "vk215" },
      ],
      Deletes: [{ Key: "k20" }],
    });
    // The page starts after the last key of the previous one, so it leaves
    // out k00.
    const changed = await page({ NextToken: first.NextToken });
    expect(changed.found.slice(0, 3)).toEqual(["k21", "k215", "k22"]);
  },
);

test.concurrent(
  "ListKeys refuses a page size outside 1 to 50, a malformed token and a token of another store",
  { tags: ["cost"] },
  async () => {
    const [{ ARN: KvsARN }, other] = await Promise.all([store(), store()]);
    await put(KvsARN, { a: "1", b: "2" });
    const { NextToken } = await keys.listKeys({ KvsARN, MaxResults: 1 });
    expect(NextToken).toBeTruthy();
    for (const MaxResults of [0, -1])
      await invalid(
        keys.listKeys({ KvsARN, MaxResults }),
        violates(
          "Value '{MaxResults}' at 'maxResults' failed to satisfy constraint: Member must have value greater than or equal to 1",
        ),
      );
    await invalid(
      keys.listKeys({ KvsARN, MaxResults: 51 }),
      violates(
        "Value '{MaxResults}' at 'maxResults' failed to satisfy constraint: Member must have value less than or equal to 50",
      ),
    );
    const token =
      "Pagination token exception in operation 'ListKeys': {reason}";
    await invalid(keys.listKeys({ KvsARN, NextToken: "bogus" }), token);
    await invalid(keys.listKeys({ KvsARN: other.ARN, NextToken }), token);
  },
);
