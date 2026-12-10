import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, expect, test } from "vitest";
import { Tokens } from "../../../../blueprints/cloudflare/tokens.ts";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
  CloudflarePermissionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  deleteTokens,
  errorsOf,
  failure,
  kvReadPolicy,
  makeToken,
  tokenName,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

let target: Awaited<ReturnType<typeof makeToken>>;

beforeAll(async () => {
  target = await makeToken("auth");
});

// The calls that read a token, list the tokens, and create one, made with
// `client` on `account`, each made when it is called.
const calls = (client: Tokens, account: string) => [
  () => client.getAccountToken({ account_id: account, token_id: target.id }),
  () => client.listAccountTokens({ account_id: account }),
  () =>
    client.createAccountToken({
      account_id: account,
      name: tokenName("auth-refused"),
      policies: [kvReadPolicy()],
    }),
];

test("a bearer token that isn't a token is refused GET item, list and POST with 403, code 9109, 'Invalid access token'", async () => {
  const client = new Tokens({ token: randomBytes(20).toString("hex") });
  for (const call of calls(client, accountId)) {
    const error = await failure(call());
    expectError(error, CloudflarePermissionError, {
      code: "9109",
      status: 403,
      message: "Invalid access token",
    });
    expect(errorsOf(error.body)).toEqual([
      { code: 9109, message: "Invalid access token" },
    ]);
  }
});

test("a call without an Authorization header is refused with 403, codes 9106 and 9107, for the missing X-Auth-Email and X-Auth-Key headers", async () => {
  // An empty token sends no Authorization header.
  const client = new Tokens({ token: "" });
  for (const call of calls(client, accountId)) {
    const error = await failure(call());
    expectError(error, CloudflarePermissionError, {
      code: "9106",
      status: 403,
      message: "Missing X-Auth-Email header",
    });
    expect(errorsOf(error.body)).toEqual([
      { code: 9106, message: "Missing X-Auth-Email header" },
      { code: 9107, message: "Missing X-Auth-Key header" },
    ]);
  }
});

test("a valid token on an account id that isn't its account is refused GET item, list and POST with 403, code 9109, 'Invalid account identifier'", async () => {
  for (const account of ["0".repeat(32), randomBytes(16).toString("hex")]) {
    for (const call of calls(tokens, account)) {
      const error = await failure(call());
      expectError(error, CloudflarePermissionError, {
        code: "9109",
        status: 403,
        message: "Invalid account identifier",
      });
      expect(errorsOf(error.body)).toEqual([
        { code: 9109, message: "Invalid account identifier" },
      ]);
    }
  }
});

test("GET item with a token id that isn't 32 characters has no route: 400, code 7003, 'Could not route to …, perhaps your object identifier is invalid?'", async () => {
  for (const id of ["abc", "a".repeat(33)]) {
    const error = await failure(
      tokens.getAccountToken({ account_id: accountId, token_id: id }),
    );
    const message = `Could not route to /accounts/${accountId}/tokens/${id}, perhaps your object identifier is invalid?`;
    expectError(error, CloudflareInvalidInputError, {
      code: "7003",
      status: 400,
      message,
    });
    expect(errorsOf(error.body)).toEqual([
      { code: 7003, message },
      { code: 7000, message: "No route for that URI" },
    ]);
  }
});

test("GET item with a 32-character id of no token, hex or not, is 404, code 1003, 'token not found'", async () => {
  for (const id of ["0".repeat(32), `zz${"0".repeat(30)}`]) {
    const error = await failure(
      tokens.getAccountToken({ account_id: accountId, token_id: id }),
    );
    expectError(error, CloudflareNotFoundError, {
      code: "1003",
      status: 404,
      message: "token not found",
    });
    expect(errorsOf(error.body)).toEqual([
      { code: 1003, message: "token not found" },
    ]);
  }
});
