import { afterAll, beforeAll, expect, test } from "vitest";
import { matchError } from "@notation/blueprints-core";
import type { R2 } from "../../../../blueprints/cloudflare/r2.ts";
import { accountId, bucketName, failure, r2, removeBucket } from "./helpers";

type PutBucketLifecycleInput = Parameters<R2["putBucketLifecycle"]>[0];

const name = bucketName("lc-rule-id");
const bucket = { account_id: accountId, bucket_name: name };

beforeAll(async () => {
  await r2.createBucket({ account_id: accountId, name });
});

afterAll(async () => {
  await removeBucket(name);
});

function rule(
  id: string,
  prefix = "p/",
): PutBucketLifecycleInput["rules"][number] {
  return {
    id,
    enabled: true,
    conditions: { prefix },
    deleteObjectsTransition: { condition: { type: "Age", maxAge: 86400 } },
  };
}

async function ids() {
  return (await r2.getBucketLifecycle(bucket)).result.rules.map((r) => r.id);
}

async function accepted(...sent: string[]) {
  const put = await r2.putBucketLifecycle({
    ...bucket,
    rules: sent.map((id, i) => rule(id, `p${i}/`)),
  });
  expect(put).toMatchObject({ success: true });
}

// The error of PUT's blueprint that the call failed with.
const putError = async (promise: Promise<unknown>) =>
  matchError(await failure(promise), r2.putBucketLifecycle);

const tooLong = {
  kind: "invalid input",
  code: "10061",
  status: 400,
  message:
    "Invalid Lifecycle Configuration: Rule IDs must be at most 255 characters.",
};

test("an empty id is refused with 10061 and the rules are left unchanged", async () => {
  await accepted("keep");
  const put = await putError(
    r2.putBucketLifecycle({ ...bucket, rules: [rule("")] }),
  );
  expect(put).toEqual({
    kind: "invalid input",
    code: "10061",
    status: 400,
    message:
      "Invalid Bucket Lifecycle Rule Configuration: Rule IDs must not be empty.",
  });
  expect(await ids()).toEqual(["keep"]);
});

test.each([
  ["leading and trailing spaces", "  pad  "],
  ["only spaces", "   "],
  ["unicode", "régle-✓"],
  ["punctuation and slashes", "a/b:c.d_e"],
  ["a tab and a newline", "a\tb\nc"],
])("an id with %s is accepted and returned as sent", async (_, id) => {
  await accepted(id);
  expect(await ids()).toEqual([id]);
});

test("ids that differ only in case are distinct, not duplicates", async () => {
  await accepted("Logs", "logs");
  expect(await ids()).toEqual(["Logs", "logs"]);
});

test("ids that differ only by a trailing space are distinct", async () => {
  await accepted("a", "a ");
  expect(await ids()).toEqual(["a", "a "]);
});

test("composed and decomposed forms of the same character are distinct ids", async () => {
  await accepted("é", "é");
  expect((await ids()).sort()).toEqual(["é", "é"].sort());
});

test("an id of 255 characters is accepted and one of 256 is refused", async () => {
  const max = "x".repeat(255);
  await accepted(max);
  expect(await ids()).toEqual([max]);

  for (const n of [256, 1000, 1024, 1025]) {
    const put = await putError(
      r2.putBucketLifecycle({ ...bucket, rules: [rule("x".repeat(n))] }),
    );
    expect(put).toEqual(tooLong);
  }
  expect(await ids()).toEqual([max]);
});

// "é" is 2 bytes in UTF-8 and 1 UTF-16 code unit. "😀" is 1 code point and
// 2 UTF-16 code units. So the limit counts UTF-16 code units.
test("the length limit counts UTF-16 code units, not bytes or code points", async () => {
  const twoByte = "é".repeat(255);
  await accepted(twoByte);
  expect(await ids()).toEqual([twoByte]);

  const surrogates = "😀".repeat(127);
  await accepted(surrogates);
  expect(await ids()).toEqual([surrogates]);

  for (const id of ["é".repeat(256), "😀".repeat(128)]) {
    const put = await putError(
      r2.putBucketLifecycle({ ...bucket, rules: [rule(id)] }),
    );
    expect(put).toEqual(tooLong);
  }
  expect(await ids()).toEqual([surrogates]);
});
