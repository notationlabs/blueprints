import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, failure, fixture, retrying } from "./helpers.ts";

const { distribution, tenant } = fixture();
let DistributionId: string;

beforeAll(async () => {
  DistributionId = await distribution();
});

test(
  "ListDistributionTenants with MaxItems 1 answers one tenant and a NextMarker, and the pages that the markers give list each tenant of the distribution once, the last without NextMarker",
  { tags: ["cost"] },
  async () => {
    const ids: string[] = [];
    for (let i = 0; i < 2; i++) {
      const created = await tenant("list", { DistributionId, Enabled: false });
      ids.push(created.DistributionTenant!.Id);
    }
    const seen: string[] = [];
    let Marker: string | undefined;
    do {
      const page = await retrying(() =>
        cloudfront.listDistributionTenants({
          AssociationFilter: { DistributionId },
          MaxItems: 1,
          Marker,
        }),
      );
      expect(page.DistributionTenantList ?? []).toHaveLength(1);
      seen.push(...page.DistributionTenantList!.map((item) => item.Id));
      Marker = page.NextMarker;
    } while (Marker);
    expect(seen.sort()).toEqual(ids.sort());
  },
);

test(
  "ListDistributionTenants refuses an AssociationFilter with both a DistributionId and a ConnectionGroupId with InvalidArgument and a Marker that it didn't give with EntityNotFound, and answers no tenants to a filter of a distribution or a group that doesn't exist or of a value that isn't an ID",
  { tags: ["cost"] },
  async () => {
    for (const AssociationFilter of [
      {},
      { DistributionId, ConnectionGroupId: "cg_2wjDZi3hD1ivOXf6rpZJOSNE1AB" },
    ]) {
      expectError(
        await failure(
          cloudfront.listDistributionTenants({ AssociationFilter }),
        ),
        AwsInvalidInputError,
        {
          kind: "invalid input",
          code: "InvalidArgument",
          status: 400,
          message: "Exactly one association filter must be set.",
        },
      );
    }
    expectError(
      await failure(cloudfront.listDistributionTenants({ Marker: "garbage" })),
      AwsNotFoundError,
      {
        kind: "not found",
        code: "EntityNotFound",
        status: 404,
        message: "The specified distribution tenant doesn't exist.",
      },
    );
    for (const AssociationFilter of [
      { DistributionId: "E1234567890ABC" },
      { DistributionId: "nope" },
      { ConnectionGroupId: "cg_2wjDZi3hD1ivOXf6rpZJOSNE1AB" },
    ]) {
      const page = await retrying(() =>
        cloudfront.listDistributionTenants({ AssociationFilter }),
      );
      expect(page.DistributionTenantList ?? []).toEqual([]);
    }
  },
);
