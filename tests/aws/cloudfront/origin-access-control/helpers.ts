import { setTimeout as sleep } from "node:timers/promises";
import { afterAll } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  CloudFront,
  type CreateOriginAccessControlInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials, name, region, sdk } from "../helpers.ts";

export const cloudfront = new CloudFront({ region, credentials });

/** The configuration that CreateOriginAccessControl takes. */
export type OacConfig =
  CreateOriginAccessControlInput["OriginAccessControlConfig"];

/** An Id in the form of an origin access control's that none has. */
export const missingId = "E1111111111111";

const isThrottled = (error: unknown) =>
  (error as { code?: string; name?: string }).code === "Throttling" ||
  (error as { name?: string }).name === "Throttling";

/**
 * Makes a call again while CloudFront answers that the account's rate is
 * exceeded, which the other tests that share the account can cause. Any other
 * error is thrown.
 */
export async function retrying<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      if (attempt < 8 && isThrottled(error)) {
        await sleep(1000 * 2 ** Math.min(attempt, 4));
        continue;
      }
      throw error;
    }
  }
}

/**
 * Awaits a call that must fail, making it again while it is throttled, and
 * returns the error that AWS answered with. Throws any other error, and fails
 * when the call succeeds.
 */
export async function failure(call: () => Promise<unknown>): Promise<AwsError> {
  try {
    await retrying(call);
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError)) {
      return error;
    }
    throw error;
  }
  throw new Error("expected the call to fail, but it succeeded");
}

/** A configuration with a new name, sigv4, always and an S3 origin. */
export function config(overrides: Partial<OacConfig> = {}): OacConfig {
  return {
    Name: name("oac"),
    SigningProtocol: "sigv4",
    SigningBehavior: "always",
    OriginAccessControlOriginType: "s3",
    ...overrides,
  };
}

/** Deletes an origin access control. Ignores one that doesn't exist. */
export async function destroy(Id: string): Promise<void> {
  try {
    const { ETag } = await retrying(() => sdk.getOriginAccessControl({ Id }));
    await retrying(() => sdk.deleteOriginAccessControl({ Id, IfMatch: ETag }));
  } catch (error) {
    if ((error as { name?: string }).name === "NoSuchOriginAccessControl") {
      return;
    }
    throw error;
  }
}

/**
 * Registers an afterAll that deletes every origin access control that the
 * returned function creates. The returned function creates one from
 * `config(overrides)` and returns CreateOriginAccessControl's answer.
 * `create.track(id)` deletes one that a test created itself.
 */
export function oacs() {
  const ids: string[] = [];
  afterAll(async () => {
    for (const Id of ids) await destroy(Id);
  });
  const create = async (overrides: Partial<OacConfig> = {}) => {
    const answer = await retrying(() =>
      cloudfront.createOriginAccessControl({
        OriginAccessControlConfig: config(overrides),
      }),
    );
    ids.push(answer.OriginAccessControl!.Id);
    return answer;
  };
  create.track = (Id: string) => ids.push(Id);
  return create;
}

/**
 * Creates an origin access control with a call that is expected to be
 * refused. If it isn't, deletes what it made and returns the call's error
 * anyway, so that the test fails on its assertion.
 */
export async function refusedCreate(
  OriginAccessControlConfig: OacConfig,
): Promise<AwsError> {
  try {
    const answer = await retrying(() =>
      cloudfront.createOriginAccessControl({ OriginAccessControlConfig }),
    );
    await destroy(answer.OriginAccessControl!.Id);
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError)) {
      return error;
    }
    throw error;
  }
  throw new Error("expected the create to be refused, but it succeeded");
}

/** Updates an origin access control from its current ETag. */
export async function update(Id: string, OriginAccessControlConfig: OacConfig) {
  const { ETag } = await retrying(() =>
    cloudfront.getOriginAccessControl({ Id }),
  );
  return cloudfront.updateOriginAccessControl({
    Id,
    IfMatch: ETag,
    OriginAccessControlConfig,
  });
}

/** The answer without the SDK's `$metadata`. */
export function withoutMetadata<T extends object>(response: T): T {
  const { $metadata, ...rest } = response as T & { $metadata?: unknown };
  return rest as T;
}

/** The blueprint's entries, as the tests check them. */
export const entries = {
  invalidArgument: {
    kind: "invalid input",
    code: "InvalidArgument",
    status: 400,
  },
  malformed: { kind: "invalid input", code: "MalformedXML", status: 400 },
  alreadyExists: {
    kind: "already exists",
    code: "OriginAccessControlAlreadyExists",
    status: 409,
    message: "An origin access control with the same name already exists.",
  },
  notFound: {
    kind: "not found",
    code: "NoSuchOriginAccessControl",
    status: 404,
    message: "The specified origin access control does not exist.",
  },
  ifMatch: {
    kind: "invalid input",
    code: "InvalidIfMatchVersion",
    status: 400,
    message: "The If-Match version is missing or not valid for the resource.",
  },
  precondition: {
    kind: "refused",
    code: "PreconditionFailed",
    status: 412,
    message:
      "The request failed because it didn't meet the preconditions in one or more request-header fields.",
  },
  denied: { kind: "permission", code: "AccessDenied", status: 403 },
} as const;
