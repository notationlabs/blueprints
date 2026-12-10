import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import {
  accountId,
  deleteTokens,
  errorsOf,
  failure,
  kvListStatus,
  makeToken,
  pollUntil,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

// An ISO 8601 time `ms` from now, in whole seconds as Cloudflare writes it.
const fromNow = (ms: number) =>
  new Date(Date.now() + ms).toISOString().replace(/\.\d+Z$/, "Z");

// The status and errors of a KV list with `value` as the bearer token.
async function kvList(value: string) {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/storage/kv/namespaces`,
    { headers: { Authorization: `Bearer ${value}` } },
  );
  return {
    status: response.status,
    errors: errorsOf(await response.json()),
  };
}

const refused = {
  status: 401,
  errors: [{ code: 10000, message: "Authentication error" }],
};

// Every new value is refused for some seconds, so a token that the condition
// refuses is told apart from a new one by a control token, created with it,
// whose value is accepted first. The value is checked again 10 s later.
async function expectRefusedOnceControlAccepted(value: string) {
  const control = await makeToken("ctl");
  await pollUntil(async () => (await kvListStatus(control.value)) === 200);
  await sleep(10_000);
  expect(await kvList(value)).toEqual(refused);
}

test("a token whose not_before is in the future is reported as active, and its value is refused with 401, code 10000, `Authentication error`", async () => {
  const token = await makeToken("nb", { not_before: fromNow(86_400_000) });
  expect(token.status).toBe("active");

  await expectRefusedOnceControlAccepted(token.value);
  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: token.id,
  });
  expect(read.status).toBe("active");
});

test("a token's value is refused with 401, code 10000, `Authentication error` within seconds after its expires_on, when GET reports it as expired", async () => {
  const expiresOn = fromNow(60_000);
  const token = await makeToken("exp", { expires_on: expiresOn });
  expect(token.status).toBe("active");
  await pollUntil(async () => (await kvListStatus(token.value)) === 200);
  // A new value was once refused again after it was first accepted, so the
  // value is checked to be accepted 5 s before expires_on, before the wait
  // for its refusal starts.
  await sleep(Date.parse(expiresOn) - 5000 - Date.now());
  expect(await kvListStatus(token.value)).toBe(200);

  await pollUntil(async () => (await kvListStatus(token.value)) === 401);
  const late = Date.now() - Date.parse(expiresOn);
  console.log(`value refused ${late} ms after expires_on`);
  expect(late).toBeGreaterThan(-2000);
  expect(await kvList(token.value)).toEqual(refused);

  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: token.id,
  });
  expect(read.status).toBe("expired");
}, 180_000);

// The address that Cloudflare's API sees the test machine call from.
async function ownAddress() {
  const trace = await (
    await fetch("https://api.cloudflare.com/cdn-cgi/trace")
  ).text();
  const ip = /^ip=(.+)$/m.exec(trace)![1]!;
  return ip.includes(":") ? `${ip}/128` : `${ip}/32`;
}

test("a token whose request_ip.not_in holds the caller's address is refused with 401, code 10000, `Authentication error`", async () => {
  const token = await makeToken("notin", {
    condition: { request_ip: { not_in: [await ownAddress()] } },
  });
  await expectRefusedOnceControlAccepted(token.value);
});

test("a token whose request_ip.in holds only 192.0.2.0/24 is refused with 401, code 10000, `Authentication error`", async () => {
  const token = await makeToken("in", {
    condition: { request_ip: { in: ["192.0.2.0/24"] } },
  });
  await expectRefusedOnceControlAccepted(token.value);
});

test("a request_ip range with a prefix shorter than 8 bits, such as 0.0.0.0/0 or ::/0, is refused with 400, code 1001, `invalid CIDR`", async () => {
  for (const range of ["0.0.0.0/0", "8.0.0.0/7", "::/0", "2000::/4"]) {
    for (const condition of [
      { request_ip: { in: [range] } },
      { request_ip: { not_in: [range] } },
    ]) {
      const error = await failure(makeToken("cidr", { condition }));
      expect(error.status).toBe(400);
      expect(errorsOf(error.body)).toEqual([
        { code: 1001, message: `invalid CIDR: "${range}"` },
      ]);
    }
  }
  // An 8 bit prefix is accepted.
  for (const range of ["8.0.0.0/8", "2000::/8"]) {
    const token = await makeToken("cidr", {
      condition: { request_ip: { in: [range], not_in: [range] } },
    });
    expect(token.condition).toEqual({
      request_ip: { in: [range], not_in: [range] },
    });
  }
});

test("a token whose request_ip has an empty in, an empty not_in, or both, is accepted from the caller's address, as a token without a condition is", async () => {
  const control = await makeToken("ctl");
  const empty = [
    await makeToken("in0", { condition: { request_ip: { in: [] } } }),
    await makeToken("notin0", { condition: { request_ip: { not_in: [] } } }),
    await makeToken("both0", {
      condition: { request_ip: { in: [], not_in: [] } },
    }),
  ];
  // Every new value is refused for some seconds, so each value is waited on
  // until it is accepted, and checked again 10 s later.
  for (const token of [control, ...empty]) {
    await pollUntil(async () => (await kvListStatus(token.value)) === 200);
  }
  await sleep(10_000);
  for (const token of [control, ...empty]) {
    expect(await kvListStatus(token.value)).toBe(200);
  }
});
