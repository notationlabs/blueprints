import { setTimeout as sleep } from "node:timers/promises";
import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  failure,
  fixture,
  name,
  withoutMetadata,
} from "../distribution-tenant/helpers.ts";

// One enabled multi-tenant distribution and two of its tenants serve every
// test of the file: one tenant enabled and one disabled. A multi-tenant
// distribution must be enabled for CreateDistributionTenant to take a tenant.
// Each tenant's only domain has a certificate that can't be validated, so the
// domain stays inactive. Each path that an invalidation accepts counts toward
// the account's free 1,000 paths a month, so the tests send few. The tests
// create tenants, so they are tagged cost, as in distribution-tenant.
const { distribution, tenant } = fixture();
let DistributionId: string;
let enabled: string;
let disabled: string;

beforeAll(async () => {
  DistributionId = await distribution({ Enabled: true });
  const [a, b] = await Promise.all([
    tenant("tinv-on", { DistributionId, Enabled: true }),
    tenant("tinv-off", { DistributionId, Enabled: false }),
  ]);
  expect(a.DistributionTenant!.Enabled).toBe(true);
  expect(a.DistributionTenant!.Domains![0]!.Status).toBe("inactive");
  expect(b.DistributionTenant!.Enabled).toBe(false);
  expect(b.DistributionTenant!.Domains![0]!.Status).toBe("inactive");
  enabled = a.DistributionTenant!.Id!;
  disabled = b.DistributionTenant!.Id!;
});

function invalidate(
  Id: string,
  Items: string[],
  CallerReference = name("tinv"),
) {
  return cloudfront.createInvalidationForDistributionTenant({
    Id,
    InvalidationBatch: {
      CallerReference,
      Paths: { Quantity: Items.length, Items },
    },
  });
}

test(
  "CreateInvalidationForDistributionTenant answers an InProgress invalidation with an I-prefixed Id, its CreateTime, the batch and a Location under the tenant, for an enabled and a disabled tenant whose domain is inactive; GetInvalidationForDistributionTenant answers the same until the Status is Completed, within a minute",
  { tags: ["cost"] },
  async () => {
    const before = Date.now();
    const sent = [
      { Id: enabled, Items: ["/b", "/a"] },
      { Id: disabled, Items: ["/x"] },
    ];
    const created = [];
    for (const { Id: TenantId, Items } of sent) {
      const CallerReference = name("tinv");
      const answer = withoutMetadata(
        await invalidate(TenantId, Items, CallerReference),
      );
      const Id = answer.Invalidation.Id;
      expect(Id).toMatch(/^I[A-Z0-9]+$/);
      expect(answer.Invalidation.InvalidationBatch.Paths.Items).toHaveLength(
        Items.length,
      );
      expect(answer).toEqual({
        Location: `https://cloudfront.amazonaws.com/2020-05-31/distribution-tenant/${TenantId}/invalidation/${Id}`,
        Invalidation: {
          Id,
          Status: "InProgress",
          CreateTime: expect.any(Date),
          InvalidationBatch: {
            Paths: {
              Quantity: Items.length,
              Items: expect.arrayContaining(Items),
            },
            CallerReference,
          },
        },
      });
      expect(
        Math.abs(answer.Invalidation.CreateTime.getTime() - before),
      ).toBeLessThan(10_000);
      expect(
        withoutMetadata(
          await cloudfront.getInvalidationForDistributionTenant({
            DistributionTenantId: TenantId,
            Id,
          }),
        ),
      ).toEqual({ Invalidation: answer.Invalidation });
      created.push({ TenantId, Invalidation: answer.Invalidation });
    }

    for (const { TenantId, Invalidation } of created) {
      for (;;) {
        const answer = await cloudfront.getInvalidationForDistributionTenant({
          DistributionTenantId: TenantId,
          Id: Invalidation.Id,
        });
        if (answer.Invalidation.Status !== "InProgress") {
          expect(answer.Invalidation).toEqual({
            ...Invalidation,
            Status: "Completed",
          });
          break;
        }
        expect(Date.now() - before).toBeLessThan(60_000);
        await sleep(3_000);
      }
      console.log(
        TenantId === enabled ? "enabled" : "disabled",
        `Completed within ${(Date.now() - before) / 1000}s`,
      );
    }
  },
);

test(
  "CreateInvalidationForDistributionTenant with a CallerReference used before for the tenant answers the earlier invalidation when the paths are the same in any order, and InvalidArgument 400 when they differ; another tenant of the same distribution takes the CallerReference as a new invalidation",
  { tags: ["cost"] },
  async () => {
    const CallerReference = name("tinv");
    const first = withoutMetadata(
      await invalidate(enabled, ["/ref-b", "/ref-a"], CallerReference),
    );
    expect(
      withoutMetadata(
        await invalidate(enabled, ["/ref-a", "/ref-b"], CallerReference),
      ),
    ).toEqual(first);
    expectError(
      await failure(invalidate(enabled, ["/ref-c"], CallerReference)),
      AwsInvalidInputError,
      {
        code: "InvalidArgument",
        status: 400,
        message:
          "Your request contains a caller reference that was used for a previous invalidation batch for the same distribution.",
      },
    );
    const { InvalidationList } =
      await cloudfront.listInvalidationsForDistributionTenant({ Id: enabled });
    expect(
      InvalidationList.Items!.filter(
        (item) => item.Id === first.Invalidation.Id,
      ),
    ).toHaveLength(1);

    const other = withoutMetadata(
      await invalidate(disabled, ["/ref-b", "/ref-a"], CallerReference),
    );
    expect(other.Invalidation.Id).not.toBe(first.Invalidation.Id);
    expect(other.Invalidation.InvalidationBatch).toEqual(
      first.Invalidation.InvalidationBatch,
    );
  },
);

test(
  "a tenant's invalidation is the tenant's alone: GetInvalidation of the multi-tenant distribution answers NoSuchInvalidation 404 for it, another tenant answers EntityNotFound 404, and the distribution itself takes no invalidation (CreateInvalidation answers NoSuchDistribution 404) and no ListInvalidations (InvalidArgument 400)",
  { tags: ["cost"] },
  async () => {
    const created = await invalidate(enabled, ["/own"]);
    const Id = created.Invalidation.Id;

    expectError(
      await failure(cloudfront.getInvalidation({ DistributionId, Id })),
      AwsNotFoundError,
      {
        code: "NoSuchInvalidation",
        status: 404,
        message: "The specified invalidation does not exist.",
      },
    );
    expectError(
      await failure(
        cloudfront.getInvalidationForDistributionTenant({
          DistributionTenantId: disabled,
          Id,
        }),
      ),
      AwsNotFoundError,
      {
        code: "EntityNotFound",
        status: 404,
        message: "The specified invalidation does not exist.",
      },
    );
    const { InvalidationList } =
      await cloudfront.listInvalidationsForDistributionTenant({ Id: disabled });
    expect(InvalidationList.Items ?? []).not.toContainEqual(
      expect.objectContaining({ Id }),
    );

    expectError(
      await failure(
        cloudfront.createInvalidation({
          DistributionId,
          InvalidationBatch: {
            CallerReference: name("tinv"),
            Paths: { Quantity: 1, Items: ["/dist"] },
          },
        }),
      ),
      AwsNotFoundError,
      {
        code: "NoSuchDistribution",
        status: 404,
        message: "The specified distribution does not exist.",
      },
    );
    expectError(
      await failure(cloudfront.listInvalidations({ DistributionId })),
      AwsInvalidInputError,
      {
        code: "InvalidArgument",
        status: 400,
        message:
          "You can't use the ListInvalidations operation for a multi-tenant distribution.",
      },
    );
  },
);

test(
  "each call answers EntityNotFound 404 for a well-formed tenant ID that doesn't exist; for a malformed tenant ID or a distribution ID, Create and List answer InvalidArgument 400 and Get answers EntityNotFound 404",
  { tags: ["cost"] },
  async () => {
    const missing = `${enabled.slice(0, -1)}${enabled.endsWith("0") ? "1" : "0"}`;
    const notFound = {
      code: "EntityNotFound",
      status: 404,
      message: "The specified distribution tenant doesn't exist.",
    };
    expectError(
      await failure(invalidate(missing, ["/n"])),
      AwsNotFoundError,
      notFound,
    );
    expectError(
      await failure(
        cloudfront.getInvalidationForDistributionTenant({
          DistributionTenantId: missing,
          Id: "I00000000000000000000000000",
        }),
      ),
      AwsNotFoundError,
      notFound,
    );
    expectError(
      await failure(
        cloudfront.listInvalidationsForDistributionTenant({ Id: missing }),
      ),
      AwsNotFoundError,
      notFound,
    );

    for (const bad of ["dt_000", "x", DistributionId]) {
      const invalid = {
        code: "InvalidArgument",
        status: 400,
        message: "Id format is invalid",
      };
      expectError(
        await failure(invalidate(bad, ["/n"])),
        AwsInvalidInputError,
        invalid,
      );
      expectError(
        await failure(
          cloudfront.getInvalidationForDistributionTenant({
            DistributionTenantId: bad,
            Id: "I00000000000000000000000000",
          }),
        ),
        AwsNotFoundError,
        {
          code: "EntityNotFound",
          status: 404,
          message: "DistributionTenantId format is invalid",
        },
      );
      expectError(
        await failure(
          cloudfront.listInvalidationsForDistributionTenant({ Id: bad }),
        ),
        AwsInvalidInputError,
        invalid,
      );
    }
  },
);

test(
  "GetInvalidationForDistributionTenant answers EntityNotFound 404, not NoSuchInvalidation, for an invalidation ID that doesn't exist, well-formed or not",
  { tags: ["cost"] },
  async () => {
    for (const Id of ["I00000000000000000000000000", "x"]) {
      expectError(
        await failure(
          cloudfront.getInvalidationForDistributionTenant({
            DistributionTenantId: enabled,
            Id,
          }),
        ),
        AwsNotFoundError,
        {
          code: "EntityNotFound",
          status: 404,
          message: "The specified invalidation does not exist.",
        },
      );
    }
  },
);

test(
  "ListInvalidationsForDistributionTenant lists the newest first and pages with MaxItems and NextMarker; it answers MaxItems 100 for a larger MaxItems, leaves Items out for MaxItems 0 and for an empty page, refuses a negative MaxItems with InvalidArgument 400, and answers an empty page for a Marker that isn't one of the tenant's invalidations",
  { tags: ["cost"] },
  async () => {
    const a = await invalidate(enabled, ["/page-a"]);
    const b = await invalidate(enabled, ["/page-b"]);
    const Id = enabled;

    const { InvalidationList: all } = withoutMetadata(
      await cloudfront.listInvalidationsForDistributionTenant({ Id }),
    );
    expect(all.Marker).toBe("");
    expect(all.MaxItems).toBe(100);
    expect(all.IsTruncated).toBe(false);
    expect(all).not.toHaveProperty("NextMarker");
    expect(all.Quantity).toBe(all.Items!.length);
    expect(all.Items!.slice(0, 2)).toEqual([
      {
        Id: b.Invalidation.Id,
        CreateTime: b.Invalidation.CreateTime,
        Status: expect.any(String),
      },
      {
        Id: a.Invalidation.Id,
        CreateTime: a.Invalidation.CreateTime,
        Status: expect.any(String),
      },
    ]);
    const times = all.Items!.map((item) => item.CreateTime.getTime());
    expect(times).toEqual([...times].sort((x, y) => y - x));

    const first = (
      await cloudfront.listInvalidationsForDistributionTenant({
        Id,
        MaxItems: 1,
      })
    ).InvalidationList;
    expect(first).toEqual({
      Marker: "",
      MaxItems: 1,
      IsTruncated: true,
      Quantity: 1,
      NextMarker: b.Invalidation.Id,
      Items: [all.Items![0]],
    });
    const second = (
      await cloudfront.listInvalidationsForDistributionTenant({
        Id,
        MaxItems: 1,
        Marker: first.NextMarker,
      })
    ).InvalidationList;
    expect(second).toMatchObject({
      Marker: b.Invalidation.Id,
      MaxItems: 1,
      Quantity: 1,
      Items: [all.Items![1]],
    });

    const walked = [];
    let Marker: string | undefined;
    do {
      const { InvalidationList } =
        await cloudfront.listInvalidationsForDistributionTenant({
          Id,
          MaxItems: 1,
          Marker,
        });
      walked.push(...(InvalidationList.Items ?? []));
      Marker = InvalidationList.NextMarker;
    } while (Marker);
    expect(walked.map((item) => item.Id)).toEqual(
      all.Items!.map((item) => item.Id),
    );

    expect(
      (
        await cloudfront.listInvalidationsForDistributionTenant({
          Id,
          MaxItems: 101,
        })
      ).InvalidationList.MaxItems,
    ).toBe(100);

    expect(
      withoutMetadata(
        await cloudfront.listInvalidationsForDistributionTenant({
          Id,
          MaxItems: 0,
        }),
      ).InvalidationList,
    ).toEqual({ Marker: "", MaxItems: 0, IsTruncated: true, Quantity: 0 });

    expectError(
      await failure(
        cloudfront.listInvalidationsForDistributionTenant({ Id, MaxItems: -1 }),
      ),
      AwsInvalidInputError,
      {
        code: "InvalidArgument",
        status: 400,
        message: "MaxItems must be a non-zero positive integer.",
      },
    );

    // The oldest invalidation, a string that isn't an invalidation ID, an ID
    // that doesn't exist, and another tenant's invalidation each give a last,
    // empty page.
    const { Invalidation: elsewhere } = await invalidate(disabled, ["/page-c"]);
    for (const marker of [
      all.Items!.at(-1)!.Id,
      "garbage",
      "I00000000000000000000000000",
      elsewhere.Id,
    ]) {
      expect(
        withoutMetadata(
          await cloudfront.listInvalidationsForDistributionTenant({
            Id,
            Marker: marker,
          }),
        ).InvalidationList,
        marker,
      ).toEqual({
        Marker: marker,
        MaxItems: 100,
        IsTruncated: false,
        Quantity: 0,
      });
    }
  },
);
