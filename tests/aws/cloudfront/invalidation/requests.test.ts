import { setTimeout as sleep } from "node:timers/promises";
import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  distributions,
  failure,
  withoutMetadata,
} from "../distribution/helpers.ts";
import { name } from "../helpers.ts";

// One disabled distribution serves every test of the file. Each path that an
// invalidation accepts counts toward the account's free 1,000 paths a month,
// so the tests send few.
const distribution = distributions();
let DistributionId: string;

beforeAll(async () => {
  DistributionId = (await distribution()).Distribution!.Id;
});

function invalidate(
  Items: string[] | undefined,
  CallerReference = name("inv"),
) {
  return cloudfront.createInvalidation({
    DistributionId,
    InvalidationBatch: {
      CallerReference,
      Paths: { Quantity: Items?.length ?? 0, Items },
    },
  });
}

const INVALID_PATHS = {
  code: "InvalidArgument",
  status: 400,
  message: "Your request contains one or more invalid invalidation paths.",
};

test("CreateInvalidation answers an InProgress invalidation with an I-prefixed Id, its CreateTime, the batch with its paths, and a Location; GetInvalidation answers the same until the Status is Completed, within a minute on a disabled distribution", async () => {
  const CallerReference = name("inv");
  const before = Date.now();
  const created = withoutMetadata(
    await invalidate(["/b", "/a", "/images/*"], CallerReference),
  );
  const Id = created.Invalidation.Id;
  expect(Id).toMatch(/^I[A-Z0-9]+$/);
  expect(created.Invalidation.InvalidationBatch.Paths.Items).toHaveLength(3);
  expect(created).toEqual({
    Location: `https://cloudfront.amazonaws.com/2020-05-31/distribution/${DistributionId}/invalidation/${Id}`,
    Invalidation: {
      Id,
      Status: "InProgress",
      CreateTime: expect.any(Date),
      InvalidationBatch: {
        Paths: {
          Quantity: 3,
          Items: expect.arrayContaining(["/a", "/b", "/images/*"]),
        },
        CallerReference,
      },
    },
  });
  // CreateTime is the server's time, within the request's round trip, give or
  // take clock skew.
  expect(
    Math.abs(created.Invalidation.CreateTime.getTime() - before),
  ).toBeLessThan(10_000);

  expect(
    withoutMetadata(await cloudfront.getInvalidation({ DistributionId, Id })),
  ).toEqual({ Invalidation: created.Invalidation });

  let completed;
  for (;;) {
    const { Invalidation } = await cloudfront.getInvalidation({
      DistributionId,
      Id,
    });
    if (Invalidation.Status !== "InProgress") {
      completed = Invalidation;
      break;
    }
    expect(Date.now() - before).toBeLessThan(60_000);
    await sleep(3_000);
  }
  console.log(`Completed after ${(Date.now() - before) / 1000}s`);
  expect(completed).toEqual({ ...created.Invalidation, Status: "Completed" });
});

test("the paths of an invalidation come back neither in the order sent nor sorted", async () => {
  const created = await invalidate(["/z", "/A", "/a", "/1"]);
  expect(created.Invalidation.InvalidationBatch.Paths).toEqual({
    Quantity: 4,
    Items: ["/A", "/a", "/1", "/z"],
  });
});

test("CreateInvalidation with a CallerReference used before for the distribution answers the earlier invalidation when the paths are the same in any order, and InvalidArgument 400 when they differ", async () => {
  const CallerReference = name("inv");
  const first = withoutMetadata(
    await invalidate(["/ref-b", "/ref-a"], CallerReference),
  );
  expect(
    withoutMetadata(await invalidate(["/ref-b", "/ref-a"], CallerReference)),
  ).toEqual(first);
  expect(
    withoutMetadata(await invalidate(["/ref-a", "/ref-b"], CallerReference)),
  ).toEqual(first);
  expectError(
    await failure(invalidate(["/ref-c"], CallerReference)),
    AwsInvalidInputError,
    {
      code: "InvalidArgument",
      status: 400,
      message:
        "Your request contains a caller reference that was used for a previous invalidation batch for the same distribution.",
    },
  );
  const { InvalidationList } = await cloudfront.listInvalidations({
    DistributionId,
  });
  expect(
    InvalidationList.Items!.filter((item) => item.Id === first.Invalidation.Id),
  ).toHaveLength(1);
});

test("CreateInvalidation refuses an empty CallerReference with InvalidArgument 400", async () => {
  expectError(await failure(invalidate(["/r"], "")), AwsInvalidInputError, {
    code: "InvalidArgument",
    status: 400,
    message: "The parameter CallerReference is too small or empty.",
  });
});

test("CreateInvalidation accepts a * anywhere in a path, and a path with a percent-encoded character, a query string, `..`, `//`, or a mix of cases, and answers each path as sent", async () => {
  for (const path of [
    "/*",
    "/img*",
    "/a*b/c",
    "/*/x",
    "/%C3%BC",
    "/a%20b",
    "/%7E",
    "/q?x=1&y=2",
    "/a+b",
    "/x/../y",
    "//dbl",
    "/",
    "/Case",
  ]) {
    const created = await invalidate([path]);
    expect(created.Invalidation.InvalidationBatch.Paths, path).toEqual({
      Quantity: 1,
      Items: [path],
    });
  }
});

test("CreateInvalidation refuses with InvalidArgument 400 a path without a leading /, an empty path, a path of 4,000 characters, a character that must be percent-encoded, a ~, a #, and a malformed percent-encoding", async () => {
  for (const path of [
    "noslash",
    "",
    `/${"a".repeat(3999)}`,
    "/a b",
    "/ü",
    "/<>",
    "/a'b",
    '/a"b',
    "/a|b",
    "/a{b}",
    "/a\\b",
    "/a^b",
    "/a`b",
    "/a[b]",
    "/~",
    "/h#frag",
    "/a%",
    "/a%zz",
  ]) {
    expectError(await failure(invalidate([path])), AwsInvalidInputError, {
      ...INVALID_PATHS,
    });
  }
});

test("CreateInvalidation accepts a path of 3,999 characters", async () => {
  const path = `/${"a".repeat(3998)}`;
  const created = await invalidate([path]);
  expect(created.Invalidation.InvalidationBatch.Paths.Items).toEqual([path]);
});

test("CreateInvalidation refuses an empty Paths list, with or without Items, with InvalidArgument 400", async () => {
  expectError(await failure(invalidate([])), AwsInvalidInputError, {
    ...INVALID_PATHS,
  });
  expectError(await failure(invalidate(undefined)), AwsInvalidInputError, {
    ...INVALID_PATHS,
  });
});

test("CreateInvalidation refuses a Quantity that doesn't match the Items with InconsistentQuantities 400", async () => {
  for (const Quantity of [1, 3]) {
    const error = await failure(
      cloudfront.createInvalidation({
        DistributionId,
        InvalidationBatch: {
          CallerReference: name("inv"),
          Paths: { Quantity, Items: ["/q1", "/q2"] },
        },
      }),
    );
    expectError(error, AwsInvalidInputError, {
      code: "InconsistentQuantities",
      status: 400,
      message: `The specified quantity of Paths (${Quantity}) does not match the actual quantity supplied (2).`,
    });
  }
});

test("CreateInvalidation removes a duplicate path and answers Quantity 1 for two equal paths", async () => {
  const created = await invalidate(["/dup", "/dup"]);
  expect(created.Invalidation.InvalidationBatch.Paths).toEqual({
    Quantity: 1,
    Items: ["/dup"],
  });
  expect(
    (
      await cloudfront.getInvalidation({
        DistributionId,
        Id: created.Invalidation.Id,
      })
    ).Invalidation.InvalidationBatch.Paths,
  ).toEqual({ Quantity: 1, Items: ["/dup"] });
});

test("each call answers NoSuchDistribution 404 'DistributionId format is invalid' for a malformed distribution ID", async () => {
  const entry = {
    code: "NoSuchDistribution",
    status: 404,
    message: "DistributionId format is invalid",
  };
  const DistributionId = "E000000000000";
  expectError(
    await failure(
      cloudfront.createInvalidation({
        DistributionId,
        InvalidationBatch: {
          CallerReference: name("inv"),
          Paths: { Quantity: 1, Items: ["/x"] },
        },
      }),
    ),
    AwsNotFoundError,
    entry,
  );
  expectError(
    await failure(
      cloudfront.getInvalidation({ DistributionId, Id: "I000000000000" }),
    ),
    AwsNotFoundError,
    entry,
  );
  expectError(
    await failure(cloudfront.listInvalidations({ DistributionId })),
    AwsNotFoundError,
    entry,
  );
});

test("GetInvalidation answers NoSuchInvalidation 404 for an invalidation ID that doesn't exist, well-formed or not", async () => {
  for (const Id of ["I00000000000000000000000000", "x"]) {
    expectError(
      await failure(cloudfront.getInvalidation({ DistributionId, Id })),
      AwsNotFoundError,
      {
        code: "NoSuchInvalidation",
        status: 404,
        message: "The specified invalidation does not exist.",
      },
    );
  }
});

test("ListInvalidations lists the newest invalidation first, pages with MaxItems and NextMarker, answers MaxItems 100 for a larger MaxItems, leaves Items out for MaxItems 0, and refuses a Marker that isn't an invalidation ID with InvalidArgument 400", async () => {
  const a = await invalidate(["/page-a"]);
  const b = await invalidate(["/page-b"]);

  const { InvalidationList: all } = withoutMetadata(
    await cloudfront.listInvalidations({ DistributionId }),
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
    await cloudfront.listInvalidations({ DistributionId, MaxItems: 1 })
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
    await cloudfront.listInvalidations({
      DistributionId,
      MaxItems: 1,
      Marker: first.NextMarker,
    })
  ).InvalidationList;
  expect(second).toEqual({
    Marker: b.Invalidation.Id,
    MaxItems: 1,
    IsTruncated: true,
    Quantity: 1,
    NextMarker: a.Invalidation.Id,
    Items: [all.Items![1]],
  });

  // Walking every page with MaxItems 1 gives the full list.
  const walked = [];
  let Marker: string | undefined;
  do {
    const { InvalidationList } = await cloudfront.listInvalidations({
      DistributionId,
      MaxItems: 1,
      Marker,
    });
    walked.push(...(InvalidationList.Items ?? []));
    Marker = InvalidationList.NextMarker;
  } while (Marker);
  expect(walked.map((item) => item.Id)).toEqual(
    all.Items!.map((item) => item.Id),
  );

  const large = (
    await cloudfront.listInvalidations({ DistributionId, MaxItems: 101 })
  ).InvalidationList;
  expect(large.MaxItems).toBe(100);

  const zero = withoutMetadata(
    await cloudfront.listInvalidations({ DistributionId, MaxItems: 0 }),
  ).InvalidationList;
  expect(zero).toEqual({
    Marker: "",
    MaxItems: 0,
    IsTruncated: true,
    Quantity: 0,
  });

  expectError(
    await failure(
      cloudfront.listInvalidations({ DistributionId, Marker: "garbage" }),
    ),
    AwsInvalidInputError,
    {
      code: "InvalidArgument",
      status: 400,
      message: "Marker must be a valid Invalidation Id",
    },
  );
});
