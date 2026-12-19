import { afterAll, beforeAll, expect, test } from "vitest";
import { Tokens } from "../../../../blueprints/cloudflare/tokens.ts";
import {
  deleteTokens,
  kvListStatus,
  kvReadPolicy,
  makeToken,
  pollUntil,
  read,
  refusal,
  settle,
  time,
  tokenName,
  tokens,
  hour,
  track,
} from "./helpers.ts";

afterAll(deleteTokens);

let target: Awaited<ReturnType<typeof read>>;
beforeAll(async () => {
  target = await read((await makeToken("target")).id);
});

const reads = (client: Tokens) => ({
  get: () => client.getUserToken({ token_id: target.id }),
  list: () => client.listUserTokens({}),
  groups: () => client.listUserPermissionGroups({}),
});
const writes = (client: Tokens) => ({
  create: async () =>
    track(
      (
        await client.createUserToken({
          name: tokenName("refused"),
          expires_on: time(hour),
          policies: [kvReadPolicy()],
        })
      ).id,
    ),
  update: () => client.updateUserToken({ token_id: target.id, name: "x" }),
  roll: () => client.rollUserToken({ token_id: target.id }),
  remove: () => client.deleteUserToken({ token_id: target.id }),
});

async function allRefused(
  calls: Record<string, () => Promise<unknown>>,
  message: string,
) {
  for (const [name, send] of Object.entries(calls)) {
    expect(await refusal(send()), name).toEqual({
      status: 403,
      code: "9109",
      message,
    });
  }
  expect(await read(target.id)).toEqual(target);
}
const unauthorized = "Unauthorized to access requested resource";

test("a token with only API Tokens Read reads the tokens and the permission groups, and is refused the other calls with 403, code 9109", async () => {
  const [group] = await tokens.listUserPermissionGroups({
    name: "API Tokens Read",
  });
  const { policies } = await read((await tokens.verifyUserToken({})).id);
  const user = policies
    .flatMap((p) => Object.keys(p.resources ?? {}))
    .find((key) => key.startsWith("com.cloudflare.api.user."))!;
  const { value } = await makeToken("read", {
    policies: [
      {
        effect: "allow",
        permission_groups: [{ id: group!.id }],
        resources: { [user]: "*" },
      },
    ],
  });
  const client = new Tokens({ token: value });
  for (const send of Object.values(reads(client))) {
    await pollUntil(async () => (await settle<unknown>(send())).ok);
  }
  expect(await client.getUserToken({ token_id: target.id })).toEqual(target);
  await allRefused(writes(client), unauthorized);
});

test("a user token without a permission on tokens, and a token of an account, are refused every call with 403, code 9109", async () => {
  const { value } = await makeToken("none");
  await pollUntil(async () => (await kvListStatus(value)) === 200);
  const client = new Tokens({ token: value });
  await allRefused({ ...reads(client), ...writes(client) }, unauthorized);
  const account = new Tokens();
  await allRefused(
    { ...reads(account), ...writes(account) },
    "Valid user-level authentication not found",
  );
});

test("a call without an Authorization header is refused with 403, codes 9106 and 9107", async () => {
  const response = await fetch(
    "https://api.cloudflare.com/client/v4/user/tokens",
  );
  expect(response.status).toBe(403);
  expect((await response.json()).errors).toEqual([
    { code: 9106, message: "Missing X-Auth-Email header" },
    { code: 9107, message: "Missing X-Auth-Key header" },
  ]);
});
