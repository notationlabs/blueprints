import { resolveTxt } from "node:dns/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { expect, test } from "vitest";
import { certificateFixture } from "../certificate.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  distributions,
  failure,
  retryThrottled,
  waitDeployed,
} from "./helpers.ts";

const certificate = certificateFixture();
const create = distributions();

test(
  "ListConflictingAliases finds the source of a covered alias and AssociateAlias moves it to the target distribution",
  { timeout: 3_600_000 },
  async () => {
    const Alias = name("alias") + "." + process.env.CLOUDFLARE_TEST_ZONE_NAME!;
    const ACMCertificateArn = await certificate.issue(Alias);
    const ViewerCertificate = {
      ACMCertificateArn,
      SSLSupportMethod: "sni-only",
      MinimumProtocolVersion: "TLSv1.2_2021",
    } as const;
    const source = await create({
      ViewerCertificate,
      Aliases: { Quantity: 1, Items: [Alias] },
    });
    const target = await create({ ViewerCertificate });
    const from = source.Distribution!.Id;
    const to = target.Distribution!.Id;
    await Promise.all([waitDeployed(from), waitDeployed(to)]);
    const { ConflictingAliasesList } = await retryThrottled(() =>
      cloudfront.listConflictingAliases({ DistributionId: to, Alias }),
    );
    expect(ConflictingAliasesList?.Quantity).toBe(1);
    const conflict = ConflictingAliasesList!.Items![0]!;
    expect(conflict.Alias).toBe(Alias);
    expect(conflict.DistributionId).toMatch(/^\*+/);
    expect(conflict.DistributionId).toContain(from.slice(-4));
    expect(conflict.AccountId).toMatch(/^\*+/);
    expect(conflict.AccountId).toContain(
      ACMCertificateArn.split(":")[4]!.slice(-4),
    );
    const move = () =>
      retryThrottled(() =>
        cloudfront.associateAlias({ TargetDistributionId: to, Alias }),
      );
    const message = "Invalid or missing alias DNS TXT records.";
    expectError(await failure(move()), AwsPreconditionError, {
      code: "IllegalUpdate",
      status: 400,
      message,
    });
    const targetName = target.Distribution!.DomainName;
    await certificate.aliasOwnership(Alias, targetName);
    await expect
      .poll(() => resolveTxt("_" + Alias), { timeout: 120_000, interval: 5000 })
      .toContainEqual([targetName]);
    for (let attempt = 0; ; attempt++) {
      try {
        await move();
        break;
      } catch (error) {
        if (
          !(error instanceof AwsPreconditionError) ||
          error.code !== "IllegalUpdate" ||
          error.message !== message ||
          attempt >= 24
        )
          throw error;
        await sleep(5000);
      }
    }
    const aliases = async (Id: string) =>
      (await retryThrottled(() => cloudfront.getDistributionConfig({ Id })))
        .DistributionConfig!.Aliases?.Items ?? [];
    await expect
      .poll(() => aliases(to), { timeout: 120_000, interval: 5000 })
      .toEqual([Alias]);
    await expect
      .poll(() => aliases(from), { timeout: 120_000, interval: 5000 })
      .toEqual([]);
  },
);
