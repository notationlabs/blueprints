import { setTimeout as sleep } from "node:timers/promises";
import { WAFV2 } from "@aws-sdk/client-wafv2";
import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { credentials, region, name } from "../helpers.ts";
import {
  cloudfront,
  distributions,
  failure,
  retryThrottled,
  withoutMetadata,
} from "./helpers.ts";

const create = distributions();

test(
  "The web ACL calls require a current ETag, set and clear WebACLId, and return the new version",
  { tags: ["cost"] },
  async () => {
    const created = await create();
    const { Id, DistributionConfig } = created.Distribution!;
    const waf = new WAFV2({ region, credentials });
    const Name = name("a-waf");
    const Scope = "CLOUDFRONT";
    const { Summary } = await waf.createWebACL({
      Name,
      Scope,
      DefaultAction: { Allow: {} },
      VisibilityConfig: {
        SampledRequestsEnabled: false,
        CloudWatchMetricsEnabled: false,
        MetricName: Name,
      },
    });
    const WebACLArn = Summary!.ARN!;
    const acl = { Name, Scope, Id: Summary!.Id! } as const;
    const attach = (IfMatch?: string) =>
      retryThrottled(() =>
        cloudfront.associateDistributionWebACL({
          Id,
          WebACLArn,
          IfMatch: IfMatch!,
        }),
      );
    const detach = (IfMatch?: string) =>
      retryThrottled(() =>
        cloudfront.disassociateDistributionWebACL({ Id, IfMatch: IfMatch! }),
      );
    const read = () =>
      retryThrottled(() => cloudfront.getDistributionConfig({ Id }));
    try {
      const attached = await attach(created.ETag);
      expect(withoutMetadata(attached)).toEqual({
        Id,
        WebACLArn,
        ETag: expect.any(String),
      });
      expect(attached.ETag).not.toBe(created.ETag);
      expect(withoutMetadata(await read())).toEqual({
        DistributionConfig: { ...DistributionConfig, WebACLId: WebACLArn },
        ETag: attached.ETag,
      });
      const listed = await cloudfront.listDistributionsByWebACLId({
        WebACLId: WebACLArn,
      });
      expect(listed.DistributionList?.Items?.map((d) => d.Id)).toEqual([Id]);
      for (const send of [attach, detach]) {
        expectError(await failure(send()), AwsInvalidInputError, {
          code: "InvalidIfMatchVersion",
          status: 400,
        });
        expectError(await failure(send(created.ETag)), AwsPreconditionError, {
          code: "PreconditionFailed",
          status: 412,
        });
      }
      const removed = await detach(attached.ETag);
      expect(withoutMetadata(removed)).toEqual({
        Id,
        ETag: expect.any(String),
      });
      expect(removed.ETag).not.toBe(attached.ETag);
      expect(withoutMetadata(await read())).toEqual({
        DistributionConfig,
        ETag: removed.ETag,
      });
    } finally {
      const current = await read();
      if (current.DistributionConfig?.WebACLId === WebACLArn)
        await detach(current.ETag);
      for (let attempt = 0; ; attempt++) {
        try {
          const { LockToken } = await waf.getWebACL(acl);
          await waf.deleteWebACL({ ...acl, LockToken });
          break;
        } catch (error) {
          if (
            attempt >= 20 ||
            (error as Error).name !== "WAFAssociatedItemException"
          )
            throw error;
          await sleep(15000);
        }
      }
    }
  },
);
