import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { afterAll } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  type CreateApiInput,
  apiArn as buildApiArn,
  stageArn as buildStageArn,
} from "../../../blueprints/aws/apigatewayv2/index.ts";
import { guardedClient, guardedSdk } from "./guard.ts";

export const region = process.env.AWS_REGION!;
// Every API Gateway call of the tests goes through these clients, which
// refuse to change or delete what the test file didn't create.
export const apigw = guardedClient({ region });
// The AWS SDK client, for the calls that no blueprint describes.
export const sdk = guardedSdk({ region });

// A name that no other run uses.
export function name(label: string): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}`;
}

/**
 * The ARN of an API, which TagResource, UntagResource and GetTags take, as
 * the client's `apiArn` builds it.
 */
export const apiArn = (ApiId: string) => buildApiArn({ region, ApiId });

/**
 * The ARN of a stage, which TagResource, UntagResource and GetTags take, as
 * the client's `stageArn` builds it.
 */
export const stageArn = (ApiId: string, StageName: string) =>
  buildStageArn({ region, ApiId, StageName });

/**
 * The URI of a Lambda function's invocation, which a Lambda authorizer and a
 * Lambda integration of a WebSocket API take.
 */
export const invocationUri = (functionArn: string) =>
  `arn:aws:apigateway:${region}:lambda:path/2015-03-31/functions/${functionArn}/invocations`;

// Registers an afterAll that deletes every API that the returned function
// creates. The returned function creates an HTTP API with the input's values
// and returns CreateApi's answer. `create.track` deletes after the file's
// tests an API that a test created itself.
export function apis() {
  const ids: string[] = [];
  afterAll(async () => {
    for (const ApiId of ids) await destroyApi(ApiId);
  });
  const create = async (label: string, input: Partial<CreateApiInput> = {}) => {
    const answer = await apigw.createApi({
      Name: name(label),
      ProtocolType: "HTTP",
      ...input,
    } as CreateApiInput);
    ids.push(answer.ApiId!);
    return answer;
  };
  create.track = (ApiId: string) => ids.push(ApiId);
  return create;
}

// Deletes an API, ignoring one that doesn't exist, and retrying while API
// Gateway throttles the account.
export async function destroyApi(ApiId: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await apigw.deleteApi({ ApiId });
      return;
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === "NotFoundException") return;
      if (code === "TooManyRequestsException" && attempt < 20) {
        await sleep(3000);
        continue;
      }
      throw error;
    }
  }
}

// Awaits a call that must fail and returns the error that AWS answered with,
// as the call threw it: an AwsError, of the class of the kind of the
// blueprint error that it matched. Throws any other error, such as an
// AwsNetworkError or the guard's GuardError, and fails when the call
// succeeds.
export async function failure(promise: Promise<unknown>): Promise<AwsError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError)) {
      return error;
    }
    throw error;
  }
  throw new Error("expected the call to fail, but it succeeded");
}

// The client returns the SDK's response as it is. Its output types leave out
// the SDK's `$metadata`, which these read.
export function withoutMetadata<T extends object>(response: T): T {
  const { $metadata, ...rest } = response as T & { $metadata?: unknown };
  return rest as T;
}
