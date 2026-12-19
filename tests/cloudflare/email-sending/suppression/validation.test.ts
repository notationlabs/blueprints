import { afterAll, expect, test } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  account_id,
  address,
  cleanUp,
  domain,
  email,
  failure,
} from "../helpers.ts";

afterAll(cleanUp);

const kind = { matched: { kind: "invalid input" } };

test("a PATCH with a scope, or with neither an expiry nor a note, is refused", async () => {
  const { id } = await email.createSuppression({
    account_id,
    email: address("immutable"),
  });
  const at = { account_id, suppression_id: id };
  const before = await email.getSuppression(at);
  // The client drops members that the PATCH doesn't take, so this sends them
  // itself.
  const patch = (body: object) =>
    failure(
      call(
        "PATCH /accounts/{account_id}/email/sending/suppressions/{suppression_id}",
        { path: at, body },
        {},
      ),
    );
  expect(await patch({ scope: { type: "account" }, note: "x" })).toMatchObject({
    status: 400,
    code: "scope_immutable",
  });
  for (const body of [{}, { email: address("other") }])
    expect(await patch(body)).toMatchObject({
      status: 400,
      body: {
        errors: [{ message: "Supply at least one of expires_at or note" }],
      },
    });
  expect(await email.getSuppression(at)).toEqual(before);
});

test("a create without a valid address, with a past expiry, a long note or an incomplete scope is refused", async () => {
  const to = address("invalid");
  const value = domain("invalid");
  for (const [body, code] of [
    [{}, "invalid_type"],
    [{ email: "nobody" }, "invalid_string"],
    [{ email: to, expires_at: "2020-01-01T00:00:00Z" }, "custom"],
    [{ email: to, note: "x".repeat(1001) }, "too_big"],
    [
      { email: to, scope: { type: "zone", value } },
      "invalid_union_discriminator",
    ],
    [{ email: to, scope: { value } }, "invalid_union_discriminator"],
    [{ email: to, scope: { type: "sending_domain" } }, "invalid_type"],
  ] as const)
    expect(
      await failure(email.createSuppression({ account_id, ...body } as never)),
      JSON.stringify(body).slice(0, 80),
    ).toMatchObject({ status: 400, code, ...kind });
  const made = await email.createSuppression({
    account_id,
    email: to,
    note: "x".repeat(1000),
  });
  expect(made.id).toEqual(expect.any(String));
});

test("every call on an unknown id is refused", async () => {
  const at = {
    account_id,
    suppression_id: "00000000-0000-4000-8000-000000000000",
  };
  for (const send of [
    () => email.getSuppression(at),
    () => email.updateSuppression({ ...at, note: "x" }),
    () => email.deleteSuppression(at),
  ])
    expect(await failure(send())).toMatchObject({
      status: 404,
      code: undefined,
      matched: { kind: "not found" },
    });
});
