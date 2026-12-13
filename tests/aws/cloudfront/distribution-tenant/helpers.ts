import "../connection-group/retries.ts";
import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { ACM } from "@aws-sdk/client-acm";
import { afterAll } from "vitest";
import type { CreateDistributionTenantInput } from "../../../../blueprints/aws/cloudfront/index.ts";
import {
  cloudfront,
  destroyDistribution,
  minimalConfig,
  type DistributionConfig,
} from "../distribution/helpers.ts";
import { credentials, name, region, sdk } from "../helpers.ts";
import { retrying } from "../connection-group/helpers.ts";

export {
  cloudfront,
  failure,
  withoutMetadata,
} from "../distribution/helpers.ts";
export { credentials, name, region, sdk } from "../helpers.ts";
export { retrying } from "../connection-group/helpers.ts";

const acm = new ACM({ region, credentials });

// The error's code: an AwsError's `code`, or the SDK's error name.
const code = (error: unknown) => {
  const { code, name } = error as { code?: string; name?: string };
  return code ?? name;
};

// A zone of the test accounts. The tenants' domains are names under it that
// no DNS record has. CloudFront takes such a domain only with a managed
// certificate whose validation token is self-hosted: the account can't
// validate a certificate of the zone, so the certificate stays pending and
// the domain inactive.
export const zone = "notation.run";

/** A domain under the test zone that no other run uses. */
export function domainName(label: string): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}.${zone}`;
}

/** The managed certificate request that the tests' tenants make. */
export const selfHosted = { ValidationTokenHost: "self-hosted" } as const;

/** The parameter that `fixture`'s distributions define, which tenants must give. */
export const requiredParameter = "origin";

/**
 * A multi-tenant distribution's configuration: `minimalConfig`, enabled, with
 * the connection mode `tenant-only` and, when `parameters` is set, a TenantConfig
 * that requires the string parameter `origin` and defines the optional
 * parameter `path` with the default `/`.
 */
export function multiTenantConfig(
  overrides: Partial<DistributionConfig> = {},
  parameters = true,
): DistributionConfig {
  return minimalConfig({
    ConnectionMode: "tenant-only",
    // CreateDistributionTenant refuses a disabled distribution.
    Enabled: true,
    ...(parameters
      ? {
          TenantConfig: {
            ParameterDefinitions: [
              {
                Name: requiredParameter,
                Definition: { StringSchema: { Required: true } },
              },
              {
                Name: "path",
                Definition: {
                  StringSchema: { Required: false, DefaultValue: "/" },
                },
              },
            ],
          },
        }
      : {}),
    ...overrides,
  });
}

/**
 * Disables a tenant that a test created, if it is enabled, deletes it, and
 * deletes the certificate that CloudFront requested for it, which outlives
 * the tenant. Ignores a tenant that doesn't exist.
 */
export async function destroyTenant(Id: string): Promise<void> {
  let certificate: string | undefined;
  try {
    const { ManagedCertificateDetails } =
      await sdk.getManagedCertificateDetails({ Identifier: Id });
    certificate = ManagedCertificateDetails?.CertificateArn;
  } catch (error) {
    if (code(error) !== "EntityNotFound") throw error;
  }
  for (let attempt = 0; ; attempt++) {
    try {
      let { DistributionTenant, ETag } = await sdk.getDistributionTenant({
        Identifier: Id,
      });
      if (DistributionTenant!.Enabled) {
        ({ ETag } = await sdk.updateDistributionTenant({
          Id,
          IfMatch: ETag,
          Enabled: false,
        }));
      }
      await sdk.deleteDistributionTenant({ Id, IfMatch: ETag });
      break;
    } catch (error) {
      if (code(error) === "EntityNotFound") break;
      if (
        attempt < 20 &&
        ["PreconditionFailed", "Throttling"].includes(code(error)!)
      ) {
        await sleep(5_000);
        continue;
      }
      throw error;
    }
  }
  if (certificate) await deleteCertificate(certificate);
}

/** Deletes an ACM certificate, retrying while it is in use. */
export async function deleteCertificate(CertificateArn: string) {
  for (let attempt = 0; ; attempt++) {
    try {
      await acm.deleteCertificate({ CertificateArn });
      return;
    } catch (error) {
      if (code(error) === "ResourceNotFoundException") return;
      if (attempt < 20 && code(error) === "ResourceInUseException") {
        await sleep(15_000);
        continue;
      }
      throw error;
    }
  }
}

/**
 * Registers an afterAll that deletes every tenant and then every
 * distribution that the returned functions create.
 *
 * - `distribution(overrides, parameters)` creates an enabled multi-tenant
 *   distribution from `multiTenantConfig` and returns its ID.
 * - `tenant(label, input)` creates a tenant with a new name, one new domain,
 *   a self-hosted managed certificate and the required parameter, unless the
 *   input gives its own, and returns CreateDistributionTenant's answer.
 * - `trackTenant(id)` and `trackDistribution(id)` delete resources that a
 *   test created itself.
 */
export function fixture() {
  const tenants: string[] = [];
  const distributions: string[] = [];
  const certificates: string[] = [];
  afterAll(async () => {
    await Promise.all(tenants.map((id) => destroyTenant(id)));
    for (const arn of certificates) await deleteCertificate(arn);
    await Promise.all(distributions.map((id) => destroyDistribution(id)));
  }, 1_800_000);
  const distribution = async (
    overrides: Partial<DistributionConfig> = {},
    parameters = true,
  ) => {
    const answer = await retrying(() =>
      cloudfront.createDistribution({
        DistributionConfig: multiTenantConfig(overrides, parameters),
      }),
    );
    distributions.push(answer.Distribution!.Id);
    return answer.Distribution!.Id;
  };
  const tenant = async (
    label: string,
    input: Partial<CreateDistributionTenantInput> &
      Pick<CreateDistributionTenantInput, "DistributionId">,
  ) => {
    const answer = await retrying(() =>
      cloudfront.createDistributionTenant({
        Name: name(label),
        Domains: [{ Domain: domainName(label) }],
        ManagedCertificateRequest: selfHosted,
        Parameters: [{ Name: requiredParameter, Value: "example.com" }],
        ...input,
      }),
    );
    tenants.push(answer.DistributionTenant!.Id);
    return answer;
  };
  return {
    distribution,
    tenant,
    trackTenant: (id: string) => tenants.push(id),
    trackDistribution: (id: string) => distributions.push(id),
    trackCertificate: (arn: string) => certificates.push(arn),
  };
}
