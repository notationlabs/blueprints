import { afterAll, expect, test } from "vitest";
import {
  create,
  deleteTokens,
  hour,
  invalid,
  kvListStatus,
  kvReadPolicy,
  listAll,
  makeToken,
  pollUntil,
  raw,
  read,
  refusal,
  refusedPut,
  remove,
  time,
  tokenName,
  tokens,
  update,
} from "./helpers.ts";

afterAll(deleteTokens);

test("the POST and the PUT refuse an expires_on or not_before that isn't in the form YYYY-MM-DDTHH:MM:SSZ with 400, code 400, and change nothing", async () => {
  const { id } = await makeToken("form");
  const stored = await read(id);
  const count = (await listAll()).length;
  for (const member of ["expires_on", "not_before"]) {
    for (const value of [
      "2031-01-01",
      "2031-01-01T00:00:00.000Z",
      "2031-01-01T00:00:00+01:00",
    ]) {
      for (const send of [
        () =>
          refusal(
            raw(create, {
              name: tokenName("form"),
              expires_on: time(hour),
              policies: [kvReadPolicy()],
              [member]: value,
            }),
          ),
        () => refusedPut(id, { [member]: value }),
      ]) {
        const error = await send();
        expect(error).toMatchObject({ status: 400, code: "400" });
        expect(error.message).toContain(
          `${member} must be a valid date/time in the format "2005-12-30T01:02:03Z"`,
        );
      }
    }
  }
  expect(await listAll()).toHaveLength(count);
  expect(await read(id)).toEqual(stored);
});

test("the times are returned as sent, also a not_before in the past or after expires_on, and the status is active", async () => {
  const expires_on = time(hour);
  for (const not_before of [time(-hour), expires_on, time(2 * hour)]) {
    const { id } = await makeToken("times", { expires_on, not_before });
    expect(await read(id)).toMatchObject({
      expires_on,
      not_before,
      status: "active",
    });
  }
});

test("a token without the times, or with null, is returned without them, and a PUT with null or an empty string removes them", async () => {
  const times = { expires_on: time(hour), not_before: time(-hour) };
  const none = { expires_on: null, not_before: null };
  const created = await makeToken("none", none as never);
  try {
    for (const member of Object.keys(times)) {
      expect(created).not.toHaveProperty(member);
    }
    for (const empty of [null, ""]) {
      const updated = await raw(update, times, created.id);
      expect(updated).toMatchObject(times);
      const cleared = await raw(
        update,
        { expires_on: empty, not_before: empty },
        created.id,
      );
      expect(await read(created.id)).toEqual(cleared);
      for (const member of Object.keys(times)) {
        expect(cleared).not.toHaveProperty(member);
      }
    }
  } finally {
    await remove(created.id);
  }
});

test("a create with an expires_on in the past gives a token with status expired, which can be read and listed with include_expired when the time is a minute ago, and not when it is 40 days ago, and a PUT refuses such a time with 400, code 1001, and changes nothing", async () => {
  const recent = await makeToken("recent", { expires_on: time(-60_000) });
  expect(recent.status).toBe("expired");
  expect((await read(recent.id)).status).toBe("expired");
  expect((await listAll()).map((t) => t.id)).toContain(recent.id);
  const old = await makeToken("old", { expires_on: time(-40 * 24 * hour) });
  expect(old.status).toBe("expired");
  expect(await refusal(read(old.id))).toMatchObject({
    status: 404,
    code: "1003",
  });
  expect((await listAll()).map((t) => t.id)).not.toContain(old.id);
  const { id } = await makeToken("put");
  const stored = await read(id);
  expect(await refusedPut(id, { expires_on: time(-60_000) })).toEqual(
    invalid('Please set "expires_on" to a time in the future'),
  );
  expect(await read(id)).toEqual(stored);
});

test("after expires_on, the value is refused with 401 within seconds, the GET gives status expired, and the list has the token only with include_expired", async () => {
  const { id, value } = await makeToken("expire", {
    expires_on: time(20_000),
  });
  await pollUntil(async () => (await kvListStatus(value)) === 200, 15_000);
  await pollUntil(async () => (await kvListStatus(value)) === 401);
  await pollUntil(async () => (await read(id)).status === "expired");
  const { result } = await tokens.listUserTokens({ per_page: 1000 });
  expect(result.map((t) => t.id)).not.toContain(id);
  expect((await listAll()).find((t) => t.id === id)!.status).toBe("expired");
});

test("a value is refused with 401 before not_before, while the status is active", async () => {
  const { id, value } = await makeToken("early", { not_before: time(hour) });
  // Cloudflare accepts a newer token, so this one isn't refused for its age.
  const open = await makeToken("open");
  await pollUntil(async () => (await kvListStatus(open.value)) === 200);
  expect(await kvListStatus(value)).toBe(401);
  expect((await read(id)).status).toBe("active");
});
