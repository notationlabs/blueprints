import { afterAll, expect, test } from "vitest";
import {
  account_id,
  address,
  cleanUp,
  domain,
  email,
  failure,
} from "../helpers.ts";

afterAll(cleanUp);

test("a bulk import creates and updates suppressions, drops repeated items and reports invalid ones, and an item without an expiry clears it", async () => {
  const fresh = address("fresh");
  const known = address("known");
  const { id } = await email.createSuppression({
    account_id,
    email: known,
    note: "a",
  });
  const answer = await email.importSuppressions({
    account_id,
    items: [
      { email: fresh, note: "new" },
      { email: fresh },
      { email: "nobody" },
      { email: known, note: "b", expires_at: "2030-01-01T00:00:00Z" },
    ],
  });
  const scope = { type: "account" };
  expect(answer).toEqual({
    total: 4,
    processed: 2,
    deduplicated: 1,
    invalid: 1,
    skipped: 0,
    errors: 0,
    items: [
      {
        index: 0,
        status: "processed",
        email: fresh,
        id: expect.any(String),
        scope,
      },
      {
        index: 2,
        status: "invalid",
        email: "nobody",
        error: "Invalid email",
        scope,
      },
      { index: 3, status: "processed", email: known, id, scope },
    ],
  });
  expect(
    await email.getSuppression({ account_id, suppression_id: id }),
  ).toMatchObject({ note: "b", expires_at: "2030-01-01T00:00:00.000Z" });
  await email.importSuppressions({ account_id, items: [{ email: known }] });
  expect(
    await email.getSuppression({ account_id, suppression_id: id }),
  ).toMatchObject({ note: "b", expires_at: null });
  expect(
    await email.getSuppression({
      account_id,
      suppression_id: answer.items[0]!.id!,
    }),
  ).toMatchObject({ email: fresh, note: "new" });
});

test("a bulk import of which every address is malformed succeeds and reports each as invalid", async () => {
  const answer = await email.importSuppressions({
    account_id,
    items: [{ email: "nobody" }, { email: "none@" }],
  });
  expect(answer).toMatchObject({ total: 2, processed: 0, invalid: 2 });
  expect(answer.items.map(({ status }) => status)).toEqual([
    "invalid",
    "invalid",
  ]);
});

test("a bulk import with a past expiry, a null or long note, or a scope without a type is refused whole", async () => {
  const fresh = address("whole");
  const bad = address("bad");
  for (const [item, code] of [
    [{ expires_at: "2020-01-01T00:00:00Z" }, "custom"],
    [{ note: null }, "invalid_type"],
    [{ note: "x".repeat(1001) }, "too_big"],
    [{ scope: { value: domain("bulk") } }, "invalid_union_discriminator"],
  ] as const)
    expect(
      await failure(
        email.importSuppressions({
          account_id,
          items: [{ email: fresh }, { email: bad, ...item }],
        } as never),
      ),
      code,
    ).toMatchObject({
      status: 400,
      code,
      matched: { kind: "invalid input" },
    });
  expect(await email.listSuppressions({ account_id, email: fresh })).toEqual(
    expect.objectContaining({ result: [] }),
  );
});
