import { setTimeout as sleep } from "node:timers/promises";
import { GetCallerIdentityCommand, STSClient } from "@aws-sdk/client-sts";
import type { CreateAuthorizerInput } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { invocationUri, region } from "../helpers.ts";

const sts = new STSClient({ region });

/**
 * Calls `call` until API Gateway stops answering TooManyRequestsException, for
 * up to two minutes. The account's limit of API Gateway requests is shared by
 * every test file that runs at the same time.
 */
export async function unthrottled<T>(call: () => Promise<T>): Promise<T> {
  const start = Date.now();
  for (;;) {
    try {
      return await call();
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code !== "TooManyRequestsException" || Date.now() - start > 120_000) {
        throw error;
      }
      await sleep(2000 + Math.random() * 3000);
    }
  }
}

/** The ID of the test account. */
export async function accountId(): Promise<string> {
  const { Account } = await sts.send(new GetCallerIdentityCommand({}));
  return Account!;
}

/**
 * An issuer whose discovery document API Gateway can read. CreateAuthorizer
 * fetches `{Issuer}/.well-known/openid-configuration` and refuses an issuer
 * without one.
 */
export const ISSUER = "https://accounts.google.com";

/** The ARN of a function that doesn't exist, in the test account's format. */
export const missingFunctionArn = (account: string) =>
  `arn:aws:lambda:${region}:${account}:function:bp-missing-function`;

/** The invocation URI of a function that doesn't exist. */
export const missingFunctionUri = (account: string) =>
  invocationUri(missingFunctionArn(account));

/** The input of a JWT authorizer of an HTTP API. */
export const jwtInput = (
  ApiId: string,
  Name: string,
  input: Partial<CreateAuthorizerInput> = {},
): CreateAuthorizerInput => ({
  ApiId,
  Name,
  AuthorizerType: "JWT",
  IdentitySource: ["$request.header.Authorization"],
  JwtConfiguration: { Issuer: ISSUER, Audience: ["bp-audience"] },
  ...input,
});

/**
 * The input of a Lambda (REQUEST) authorizer of an HTTP API. It has no
 * IdentitySource unless `input` gives one.
 */
export const requestInput = (
  ApiId: string,
  Name: string,
  AuthorizerUri: string,
  input: Partial<CreateAuthorizerInput> = {},
): CreateAuthorizerInput => ({
  ApiId,
  Name,
  AuthorizerType: "REQUEST",
  AuthorizerUri,
  AuthorizerPayloadFormatVersion: "2.0",
  ...input,
});
