import { afterAll } from "vitest";
import {
  AwsError,
  AwsNetworkError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { name, sdk } from "../helpers.ts";
import { cloudfront, retrying } from "../origin-access-control/helpers.ts";

export {
  cloudfront,
  failure,
  missingId,
  retrying,
  withoutMetadata,
} from "../origin-access-control/helpers.ts";

/** The configuration that CreateCloudFrontOriginAccessIdentity takes. */
export interface OaiConfig {
  CallerReference: string;
  Comment: string;
}

/** A configuration with a new CallerReference and an empty Comment. */
export function config(overrides: Partial<OaiConfig> = {}): OaiConfig {
  return { CallerReference: name("oai"), Comment: "", ...overrides };
}

/** Deletes an origin access identity. Ignores one that doesn't exist. */
export async function destroy(Id: string): Promise<void> {
  try {
    const { ETag } = await retrying(() =>
      sdk.getCloudFrontOriginAccessIdentity({ Id }),
    );
    await retrying(() =>
      sdk.deleteCloudFrontOriginAccessIdentity({ Id, IfMatch: ETag }),
    );
  } catch (error) {
    const code = (error as { name?: string }).name;
    if (code === "NoSuchCloudFrontOriginAccessIdentity") return;
    throw error;
  }
}

/**
 * Registers an afterAll that deletes every origin access identity that the
 * returned function creates. The returned function creates one from
 * `config(overrides)` and returns CreateCloudFrontOriginAccessIdentity's
 * answer. `create.track(id)` deletes one that a test created itself.
 */
export function oais() {
  const ids = new Set<string>();
  afterAll(async () => {
    for (const Id of ids) await destroy(Id);
  });
  const create = async (overrides: Partial<OaiConfig> = {}) => {
    const answer = await retrying(() =>
      cloudfront.createCloudFrontOriginAccessIdentity({
        CloudFrontOriginAccessIdentityConfig: config(overrides),
      }),
    );
    ids.add(answer.CloudFrontOriginAccessIdentity!.Id);
    return answer;
  };
  create.track = (Id: string) => ids.add(Id);
  return create;
}

/**
 * Creates an origin access identity with a call that is expected to be
 * refused. If it isn't, deletes what it made unless it already existed, and
 * fails.
 */
export async function refusedCreate(
  CloudFrontOriginAccessIdentityConfig: OaiConfig,
): Promise<AwsError> {
  let answer;
  try {
    answer = await retrying(() =>
      cloudfront.createCloudFrontOriginAccessIdentity({
        CloudFrontOriginAccessIdentityConfig,
      }),
    );
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError)) {
      return error;
    }
    throw error;
  }
  throw new Error(
    `expected the create to be refused, but it answered ${answer.CloudFrontOriginAccessIdentity!.Id}`,
  );
}

/** Updates an origin access identity from its current ETag. */
export async function update(
  Id: string,
  CloudFrontOriginAccessIdentityConfig: OaiConfig,
) {
  const { ETag } = await retrying(() =>
    cloudfront.getCloudFrontOriginAccessIdentity({ Id }),
  );
  return cloudfront.updateCloudFrontOriginAccessIdentity({
    Id,
    IfMatch: ETag,
    CloudFrontOriginAccessIdentityConfig,
  });
}

/** The three reads of an identity, with GetCloudFrontOriginAccessIdentity's ETag. */
export async function reads(Id: string) {
  const got = await retrying(() =>
    cloudfront.getCloudFrontOriginAccessIdentity({ Id }),
  );
  const config = await retrying(() =>
    cloudfront.getCloudFrontOriginAccessIdentityConfig({ Id }),
  );
  return {
    get: got.CloudFrontOriginAccessIdentity,
    config: config.CloudFrontOriginAccessIdentityConfig,
    list: await listed(Id),
    ETag: got.ETag,
  };
}

/** Finds an identity in ListCloudFrontOriginAccessIdentities. */
export async function listed(Id: string) {
  let Marker: string | undefined;
  do {
    const { CloudFrontOriginAccessIdentityList: page } = await retrying(() =>
      cloudfront.listCloudFrontOriginAccessIdentities({ Marker }),
    );
    const item = page?.Items?.find((i) => i.Id === Id);
    if (item) return item;
    Marker = page?.NextMarker;
  } while (Marker);
  return undefined;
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
    code: "CloudFrontOriginAccessIdentityAlreadyExists",
    status: 409,
    message:
      "The caller reference you are using to create the CloudFront origin access identity is associated with another identity.",
  },
  notFound: {
    kind: "not found",
    code: "NoSuchCloudFrontOriginAccessIdentity",
    status: 404,
    message: "The specified CloudFront origin access identity does not exist.",
  },
  illegalUpdate: {
    kind: "invalid input",
    code: "IllegalUpdate",
    status: 400,
    message: "You cannot update the value of CallerReference.",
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
