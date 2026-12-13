import { expect, test } from "vitest";
import {
  AwsError,
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { sdk } from "../helpers.ts";
import {
  destroyDistribution,
  distributions,
  minimalConfig,
  retryThrottled,
  waitDeployed,
} from "../distribution/helpers.ts";
import {
  bundles,
  certificate,
  source,
  trustStores,
} from "../trust-store/helpers.ts";
import {
  cloudfront,
  connectionFunctions,
  failure,
  unthrottled,
} from "./helpers.ts";

// Vitest runs the afterAll hooks in reverse order: the bucket is deleted
// first, then the distributions, the trust stores and the functions.
const connectionFunction = connectionFunctions();
const trustStore = trustStores();
const distribution = distributions();
const bucket = bundles();

const started = Date.now();
const elapsed = () => `${Math.round((Date.now() - started) / 1000)}s`;

/** Creates a connection function and publishes it. */
async function published() {
  const created = await connectionFunction();
  const { Id } = created.ConnectionFunctionSummary!;
  await unthrottled(() =>
    cloudfront.publishConnectionFunction({ Id, IfMatch: created.ETag! }),
  );
  return created.ConnectionFunctionSummary!;
}

/** A new trust store with one CA certificate, and returns its ID. */
async function newTrustStore() {
  const created = await trustStore({
    CaCertificatesBundleSource: source(await bucket.put(certificate())),
  });
  return created.TrustStore!.Id!;
}

/** The Status of the function's DEVELOPMENT and LIVE stages. */
async function statuses(Identifier: string) {
  const stage = async (Stage: "DEVELOPMENT" | "LIVE") =>
    (
      await unthrottled(() =>
        cloudfront.describeConnectionFunction({ Identifier, Stage }),
      )
    ).ConnectionFunctionSummary!.Status;
  return { DEVELOPMENT: await stage("DEVELOPMENT"), LIVE: await stage("LIVE") };
}

/** The IDs of the distributions that ListDistributionsByConnectionFunction answers. */
async function listedBy(ConnectionFunctionIdentifier: string) {
  const answer = await unthrottled(() =>
    cloudfront.listDistributionsByConnectionFunction({
      ConnectionFunctionIdentifier,
    }),
  );
  return (answer.DistributionList!.Items ?? []).map(({ Id }) => Id);
}

/** Deletes the connection function with its current ETag. */
async function deleteFunction(Id: string) {
  const { ETag } = await unthrottled(() =>
    cloudfront.describeConnectionFunction({ Identifier: Id }),
  );
  return cloudfront.deleteConnectionFunction({ Id, IfMatch: ETag! });
}

/** The parts of a distribution's configuration that mutual TLS needs. */
function mtls(TrustStoreId: string) {
  return {
    HttpVersion: "http2" as const,
    DefaultCacheBehavior: {
      ...minimalConfig().DefaultCacheBehavior,
      ViewerProtocolPolicy: "https-only" as const,
    },
    ViewerMtlsConfig: {
      Mode: "required" as const,
      TrustStoreConfig: { TrustStoreId },
    },
  };
}

const inUse = {
  kind: "refused",
  code: "CannotDeleteEntityWhileInUse",
  status: 409,
  message:
    "The specified connection function is currently associated with a distribution. You must disassociate the connection function before you can delete it.",
} as const;

test(
  "CreateDistribution refuses a ConnectionFunctionAssociation of an unpublished function, without ViewerMtlsConfig, with HTTP/3, or by the function's name or ARN",
  { tags: ["cost"], timeout: 600_000 },
  async () => {
    const TrustStoreId = await newTrustStore();
    const unpublished = (await connectionFunction()).ConnectionFunctionSummary!;
    const live = await published();

    expectError(
      await failure(
        distribution({
          ...mtls(TrustStoreId),
          ConnectionFunctionAssociation: { Id: unpublished.Id },
        }),
      ),
      AwsInvalidInputError,
      {
        code: "InvalidArgument",
        status: 400,
        message: `The parameter ConnectionFunctionAssociation Id is invalid; ${unpublished.ConnectionFunctionArn} was not found or is not published.`,
      },
    );
    expectError(
      await failure(
        distribution({ ConnectionFunctionAssociation: { Id: live.Id } }),
      ),
      AwsInvalidInputError,
      {
        code: "InvalidArgument",
        status: 400,
        message:
          "The parameter ConnectionFunctionAssociation Id is invalid; viewerMutualAuthentication config is required.",
      },
    );
    expectError(
      await failure(
        distribution({
          ...mtls(TrustStoreId),
          HttpVersion: "http2and3",
          ConnectionFunctionAssociation: { Id: live.Id },
        }),
      ),
      AwsInvalidInputError,
      {
        code: "InvalidArgument",
        status: 400,
        message:
          "The parameter ViewerMutualAuthentication cannot be enabled with a HTTP3 distribution.",
      },
    );
    expectError(
      await failure(
        distribution({
          ...mtls(TrustStoreId),
          ConnectionFunctionAssociation: { Id: live.Name },
        }),
      ),
      AwsInvalidInputError,
      {
        code: "InvalidArgument",
        status: 400,
        message: "The parameter identifier is invalid.",
      },
    );
    expectError(
      await failure(
        distribution({
          ...mtls(TrustStoreId),
          ConnectionFunctionAssociation: { Id: live.ConnectionFunctionArn },
        }),
      ),
      AwsError,
      {
        code: "MalformedXML",
        status: 400,
        message: `1 validation error detected: Value '${live.ConnectionFunctionArn}' at 'distributionConfig.connectionFunctionAssociation.id' failed to satisfy constraint: Member must have length less than or equal to 64`,
      },
    );
  },
);

test.concurrent(
  "a published function associated by CreateDistribution is IN_PROGRESS and then DEPLOYED, listed by ID, name and ARN, can't be deleted but can be updated and published, and can be deleted with the distribution",
  { tags: ["cost"], timeout: 1_800_000 },
  async () => {
    const TrustStoreId = await newTrustStore();
    const fn = await published();
    const other = await published();
    expect(await statuses(fn.Id)).toEqual({
      DEVELOPMENT: "UNASSOCIATED",
      LIVE: "UNASSOCIATED",
    });

    // A disabled distribution, whose default cache behaviour redirects HTTP
    // to HTTPS.
    const created = await distribution({
      ...mtls(TrustStoreId),
      DefaultCacheBehavior: minimalConfig().DefaultCacheBehavior,
      ConnectionFunctionAssociation: { Id: fn.Id },
    });
    const DistributionId = created.Distribution!.Id;
    expect(created.Distribution!.DistributionConfig!.Enabled).toBe(false);
    expect(
      created.Distribution!.DistributionConfig!.DefaultCacheBehavior!
        .ViewerProtocolPolicy,
    ).toBe("redirect-to-https");
    expect(
      created.Distribution!.DistributionConfig!.ConnectionFunctionAssociation,
    ).toEqual({ Id: fn.Id });
    console.log(elapsed(), "created", DistributionId);

    expect(await statuses(fn.Id)).toEqual({
      DEVELOPMENT: "IN_PROGRESS",
      LIVE: "IN_PROGRESS",
    });
    for (const identifier of [fn.Id, fn.Name, fn.ConnectionFunctionArn]) {
      expect(await listedBy(identifier)).toEqual([DistributionId]);
    }
    expect(await listedBy(other.Id)).toEqual([]);

    expectError(
      await failure(deleteFunction(fn.Id)),
      AwsPreconditionError,
      inUse,
    );

    const { ETag } = await cloudfront.describeConnectionFunction({
      Identifier: fn.Id,
    });
    const updated = await unthrottled(() =>
      cloudfront.updateConnectionFunction({
        Id: fn.Id,
        IfMatch: ETag!,
        ConnectionFunctionConfig: {
          Comment: "bp-test updated",
          Runtime: "cloudfront-js-2.0",
        },
        ConnectionFunctionCode: new TextEncoder().encode(
          "function connectionHandler(connection) { connection.deny(); }",
        ),
      }),
    );
    expect(updated.ConnectionFunctionSummary!.Status).toBe("IN_PROGRESS");
    const republished = await unthrottled(() =>
      cloudfront.publishConnectionFunction({
        Id: fn.Id,
        IfMatch: updated.ETag!,
      }),
    );
    expect(republished.ConnectionFunctionSummary!.Stage).toBe("LIVE");

    await waitDeployed(DistributionId);
    console.log(elapsed(), "deployed", DistributionId);
    const deployed = await statuses(fn.Id);
    console.log(elapsed(), "statuses when deployed", deployed);
    expect(deployed).toEqual({ DEVELOPMENT: "DEPLOYED", LIVE: "DEPLOYED" });

    await destroyDistribution(DistributionId);
    console.log(elapsed(), "distribution deleted", DistributionId);
    console.log(elapsed(), "statuses after deletion", await statuses(fn.Id));
    console.log(elapsed(), "listed after deletion", await listedBy(fn.Id));
    await deleteFunction(fn.Id);
    console.log(elapsed(), "function deleted");
  },
);

test.concurrent(
  "UpdateDistribution adds the association of a published function, not of an unpublished one, and removes it",
  { tags: ["cost"], timeout: 1_800_000 },
  async () => {
    const TrustStoreId = await newTrustStore();
    const fn = await published();
    const unpublished = (await connectionFunction()).ConnectionFunctionSummary!;

    const created = await distribution(mtls(TrustStoreId));
    const Id = created.Distribution!.Id;
    console.log(elapsed(), "created without association", Id);
    await waitDeployed(Id);
    console.log(elapsed(), "deployed without association", Id);

    const update = async (association?: { Id: string }) => {
      const { DistributionConfig, ETag } = await retryThrottled(() =>
        sdk.getDistributionConfig({ Id }),
      );
      const { ConnectionFunctionAssociation, ...config } = DistributionConfig!;
      return cloudfront.updateDistribution({
        Id,
        IfMatch: ETag!,
        DistributionConfig: {
          ...config,
          ...(association && { ConnectionFunctionAssociation: association }),
        } as never,
      });
    };

    expectError(
      await failure(update({ Id: unpublished.Id })),
      AwsInvalidInputError,
      {
        code: "InvalidArgument",
        status: 400,
        message: `The parameter ConnectionFunctionAssociation Id is invalid; ${unpublished.ConnectionFunctionArn} was not found or is not published.`,
      },
    );

    const added = await update({ Id: fn.Id });
    expect(
      added.Distribution!.DistributionConfig!.ConnectionFunctionAssociation,
    ).toEqual({ Id: fn.Id });
    console.log(elapsed(), "statuses after adding", await statuses(fn.Id));
    expect(await listedBy(fn.Id)).toEqual([Id]);
    await waitDeployed(Id);
    console.log(elapsed(), "deployed with association", Id);
    console.log(elapsed(), "statuses when deployed", await statuses(fn.Id));

    const removed = await update();
    expect(
      removed.Distribution!.DistributionConfig!.ConnectionFunctionAssociation,
    ).toBeUndefined();
    console.log(elapsed(), "statuses after removing", await statuses(fn.Id));
    console.log(elapsed(), "listed after removing", await listedBy(fn.Id));
    const early = await deleteFunction(fn.Id).then(
      () => "deleted",
      (error) => `${error.code} ${error.status} ${error.message}`,
    );
    console.log(elapsed(), "delete right after removing:", early);
    if (early !== "deleted") {
      await waitDeployed(Id);
      console.log(elapsed(), "deployed without association again", Id);
      console.log(elapsed(), "statuses then", await statuses(fn.Id));
      await deleteFunction(fn.Id);
      console.log(elapsed(), "function deleted");
    }
  },
);
