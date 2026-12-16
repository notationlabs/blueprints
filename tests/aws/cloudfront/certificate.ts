import { setTimeout as sleep } from "node:timers/promises";
import { ACM } from "@aws-sdk/client-acm";
import Cloudflare from "cloudflare";
import { aroundAll } from "vitest";
import { credentials, region } from "./helpers.ts";

const acm = new ACM({ region, credentials });
const zone_id = process.env.CLOUDFLARE_TEST_ZONE_ID!;
const zone = process.env.CLOUDFLARE_TEST_ZONE_NAME!;

// Run cleanup even if a distribution or tenant teardown fails.
export function certificateFixture() {
  const cf = new Cloudflare({ apiToken: process.env.CLOUDFLARE_API_TOKEN! });
  const records: string[] = [];
  const certificates: string[] = [];
  aroundAll(async (runSuite) => {
    try {
      await runSuite();
    } finally {
      const results = await Promise.allSettled([
        ...records.map((id) => cf.dns.records.delete(id, { zone_id })),
        ...certificates.map(deleteCertificate),
      ]);
      const failures = results.filter((result) => result.status === "rejected");
      if (failures.length)
        throw new AggregateError(
          failures.map((f) => f.reason),
          "Certificate fixture cleanup failed",
        );
    }
  }, 3_600_000);

  async function cname(domain: string, target: string) {
    const name = domain.replace(/\.$/, "");
    if (!name.endsWith("." + zone)) throw new Error("Record outside test zone");
    const record = await cf.dns.records.create({
      zone_id,
      type: "CNAME",
      name,
      content: target.replace(/\.$/, ""),
      proxied: false,
      ttl: 60,
    });
    records.push(record.id);
  }

  async function issue(domain: string) {
    if (!domain.startsWith("bp-") || !domain.endsWith("." + zone))
      throw new Error("Expected a generated test hostname");
    const { CertificateArn } = await acm.requestCertificate({
      DomainName: domain,
      ValidationMethod: "DNS",
      Options: { Export: "DISABLED" },
    });
    if (!CertificateArn) throw new Error("ACM returned no certificate ARN");
    certificates.push(CertificateArn);
    let published = false;
    const deadline = Date.now() + 30 * 60_000;
    while (Date.now() < deadline) {
      const { Certificate } = await acm.describeCertificate({ CertificateArn });
      if (Certificate?.Status === "ISSUED") return CertificateArn;
      if (Certificate?.Status !== "PENDING_VALIDATION")
        throw new Error(
          "ACM status " +
            Certificate?.Status +
            " " +
            Certificate?.FailureReason,
        );
      const record = Certificate.DomainValidationOptions?.[0]?.ResourceRecord;
      if (
        !published &&
        record?.Name &&
        record.Value &&
        record.Type === "CNAME"
      ) {
        await cname(record.Name, record.Value);
        published = true;
      }
      await sleep(published ? 15_000 : 3_000);
    }
    throw new Error("ACM validation timed out for " + domain);
  }
  async function aliasOwnership(alias: string, target: string) {
    if (!alias.startsWith("bp-") || !alias.endsWith("." + zone))
      throw new Error("Expected a generated alias");
    const record = await cf.dns.records.create({
      zone_id,
      type: "TXT",
      name: "_" + alias,
      content: JSON.stringify(target),
      ttl: 60,
    });
    records.push(record.id);
  }

  return { issue, cname, aliasOwnership };
}

export async function deleteCertificate(CertificateArn: string) {
  for (let attempt = 0; ; attempt++) {
    try {
      await acm.deleteCertificate({ CertificateArn });
      return;
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      if (error.name === "ResourceNotFoundException") return;
      if (error.name !== "ResourceInUseException" || attempt >= 20) throw error;
      await sleep(15_000);
    }
  }
}
