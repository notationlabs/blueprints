import { expect, test } from "vitest";
import {
  type AwsError,
  AwsInvalidInputError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  createRefused,
  destroy,
  failure,
  names,
  namesOf,
  NOTHING,
  policies,
  type OriginRequestPolicyConfig,
} from "./helpers.ts";

const create = policies();

const invalid = (message: string) => ({
  code: "InvalidArgument",
  kind: "invalid input",
  status: 400,
  message,
});

type Overrides = Partial<OriginRequestPolicyConfig>;
type Policy = Awaited<ReturnType<typeof create>>;

// Sends `overrides` with CreateOriginRequestPolicy and with
// UpdateOriginRequestPolicy of `policy`, and returns both errors.
async function refusedBoth(policy: Policy, overrides: Overrides) {
  const { Id, OriginRequestPolicyConfig } = policy.OriginRequestPolicy!;
  const sent = { Name: name("orp"), ...NOTHING, ...overrides };
  const errors = [
    await failure(createRefused(sent)),
    await failure(
      cloudfront.updateOriginRequestPolicy({
        Id,
        IfMatch: policy.ETag,
        OriginRequestPolicyConfig: {
          ...OriginRequestPolicyConfig,
          ...overrides,
        },
      }),
    ),
  ];
  // Each update gives a new ETag, so the same ETag shows that the refused
  // update changed nothing.
  expect((await cloudfront.getOriginRequestPolicy({ Id })).ETag).toBe(
    policy.ETag,
  );
  const listed = await cloudfront.listOriginRequestPolicies({ Type: "custom" });
  expect(
    listed.OriginRequestPolicyList!.Items?.map(
      (item) => item.OriginRequestPolicy!.OriginRequestPolicyConfig!.Name,
    ) ?? [],
  ).not.toContain(sent.Name);
  return errors;
}

// Creates a policy with `overrides`, then updates `policy` to them, and
// returns `policy` with its new ETag. The created policy is deleted at once.
async function acceptedBoth(policy: Policy, overrides: Overrides) {
  const created = await cloudfront.createOriginRequestPolicy({
    OriginRequestPolicyConfig: { Name: name("orp"), ...NOTHING, ...overrides },
  });
  await destroy(created.OriginRequestPolicy!.Id);
  const { Id, OriginRequestPolicyConfig } = policy.OriginRequestPolicy!;
  const updated = await cloudfront.updateOriginRequestPolicy({
    Id,
    IfMatch: policy.ETag,
    OriginRequestPolicyConfig: {
      ...OriginRequestPolicyConfig,
      ...overrides,
    },
  });
  return { ...policy, ETag: updated.ETag };
}

// The overrides that give each of the three lists `items`, with `behaviour`.
function eachList(behaviour: string, items: string[]): [string, Overrides][] {
  return [
    [
      "Headers",
      {
        HeadersConfig: {
          HeaderBehavior: behaviour as never,
          Headers: names(items),
        },
      },
    ],
    [
      "Cookies",
      {
        CookiesConfig: {
          CookieBehavior: behaviour as never,
          Cookies: names(items),
        },
      },
    ],
    [
      "QueryStrings",
      {
        QueryStringsConfig: {
          QueryStringBehavior: behaviour as never,
          QueryStrings: names(items),
        },
      },
    ],
  ];
}

const expectAll = (
  errors: AwsError[],
  Class: typeof AwsError,
  entry: Parameters<typeof expectError>[2],
) => {
  for (const error of errors) expectError(error, Class, entry);
};

test("CreateOriginRequestPolicy and UpdateOriginRequestPolicy refuse a Quantity of Headers, Cookies or QueryStrings that isn't the number of Items with InconsistentQuantities", async () => {
  const policy = await create();
  for (const [list, overrides] of eachList("whitelist", ["a"])) {
    const config = Object.values(overrides)[0] as Record<string, unknown>;
    const key = Object.keys(config).find((k) => k !== Object.keys(config)[0])!;
    (config[key] as { Quantity: number }).Quantity = 2;
    expectAll(await refusedBoth(policy, overrides), AwsInvalidInputError, {
      code: "InconsistentQuantities",
      kind: "invalid input",
      status: 400,
      message: `The specified quantity of ${list} (2) does not match the actual quantity supplied (1).`,
    });
  }
});

test("CreateOriginRequestPolicy and UpdateOriginRequestPolicy refuse whitelist, allExcept or allViewerAndWhitelistCloudFront without names, or with an empty list, with InvalidArgument", async () => {
  const policy = await create();
  const cases: [Overrides, string, string, string][] = [];
  for (const HeaderBehavior of [
    "whitelist",
    "allExcept",
    "allViewerAndWhitelistCloudFront",
  ] as const) {
    cases.push([
      { HeadersConfig: { HeaderBehavior } as never },
      "Headers",
      "HeaderBehavior",
      HeaderBehavior,
    ]);
  }
  for (const CookieBehavior of ["whitelist", "allExcept"] as const) {
    cases.push([
      { CookiesConfig: { CookieBehavior } as never },
      "Cookies",
      "CookieBehavior",
      CookieBehavior,
    ]);
  }
  for (const QueryStringBehavior of ["whitelist", "allExcept"] as const) {
    cases.push([
      { QueryStringsConfig: { QueryStringBehavior } as never },
      "QueryStrings",
      "QueryStringBehavior",
      QueryStringBehavior,
    ]);
  }
  for (const [overrides, list, field, value] of cases) {
    const error = invalid(
      `The parameter ${list} needs to be provided when ${field} is ${value}.`,
    );
    expectAll(
      await refusedBoth(policy, overrides),
      AwsInvalidInputError,
      error,
    );
    const [config] = Object.values(overrides) as Record<string, unknown>[];
    const key = Object.keys(overrides)[0];
    // A list with Quantity 0 and no Items is refused like a missing one.
    const noItems = { [key]: { ...config, [list]: { Quantity: 0 } } };
    expectAll(await refusedBoth(policy, noItems), AwsInvalidInputError, error);
    // An empty Items is refused with another message.
    const empty = { [key]: { ...config, [list]: names([]) } };
    expectAll(
      await refusedBoth(policy, empty),
      AwsInvalidInputError,
      invalid(
        `The parameter ${list} needs to have at least one item when ${field} is ${value}.`,
      ),
    );
  }
});

test("CreateOriginRequestPolicy and UpdateOriginRequestPolicy refuse a list of names, even an empty one, with none, all or allViewer with InvalidArgument", async () => {
  const policy = await create();
  const cases: [string, string, string[]][] = [
    ["Headers", "HeaderBehavior", ["none", "allViewer"]],
    ["Cookies", "CookieBehavior", ["none", "all"]],
    ["QueryStrings", "QueryStringBehavior", ["none", "all"]],
  ];
  for (const [list, field, behaviours] of cases) {
    for (const behaviour of behaviours) {
      for (const items of [["a"], []]) {
        const overrides = eachList(behaviour, items).find(
          ([l]) => l === list,
        )![1];
        expectAll(
          await refusedBoth(policy, overrides),
          AwsInvalidInputError,
          invalid(
            `The parameter ${list} must be empty for provided ${field} value.`,
          ),
        );
      }
    }
  }
});

test("with allViewerAndWhitelistCloudFront, CreateOriginRequestPolicy and UpdateOriginRequestPolicy accept CloudFront-* headers in any letter case and refuse other headers with InvalidArgument", async () => {
  let policy = await create();
  const headers = (items: string[]): Overrides => ({
    HeadersConfig: {
      HeaderBehavior: "allViewerAndWhitelistCloudFront",
      Headers: names(items),
    },
  });
  policy = await acceptedBoth(
    policy,
    headers(["CloudFront-Viewer-Country", "cloudfront-is-mobile-viewer"]),
  );
  for (const header of ["x-a", "CloudFront-Bogus"]) {
    expectAll(
      await refusedBoth(policy, headers([header])),
      AwsInvalidInputError,
      invalid(
        `The parameter Headers contains ${header} that is not a valid CloudFront-* header.`,
      ),
    );
  }
});

test("CreateOriginRequestPolicy and UpdateOriginRequestPolicy accept 10 headers, cookies or query strings with whitelist and refuse 11 with TooMany*InOriginRequestPolicy", async () => {
  let policy = await create();
  const messages: Record<string, [string, string]> = {
    Headers: ["TooManyHeadersInOriginRequestPolicy", "headers"],
    Cookies: ["TooManyCookiesInOriginRequestPolicy", "cookies"],
    QueryStrings: ["TooManyQueryStringsInOriginRequestPolicy", "query strings"],
  };
  for (const [list, overrides] of eachList("whitelist", namesOf(10, 4, "n"))) {
    policy = await acceptedBoth(policy, overrides);
    const eleven = eachList("whitelist", namesOf(11, 4, "n")).find(
      ([l]) => l === list,
    )![1];
    const [code, what] = messages[list];
    expectAll(await refusedBoth(policy, eleven), AwsQuotaExceededError, {
      code,
      kind: "quota",
      status: 400,
      message: `Your request contains more ${what} in Origin Request Policy than are allowed.`,
    });
  }
});

test("CreateOriginRequestPolicy accepts 20 headers or cookies of 128 characters with allExcept and 11 headers with allViewerAndWhitelistCloudFront, and refuses 11 query strings with allExcept with TooManyQueryStringsInOriginRequestPolicy", async () => {
  const cloudFrontHeaders = [
    "CloudFront-Viewer-Country",
    "CloudFront-Is-Mobile-Viewer",
    "CloudFront-Is-Desktop-Viewer",
    "CloudFront-Is-Tablet-Viewer",
    "CloudFront-Is-SmartTV-Viewer",
    "CloudFront-Is-IOS-Viewer",
    "CloudFront-Is-Android-Viewer",
    "CloudFront-Viewer-City",
    "CloudFront-Viewer-Latitude",
    "CloudFront-Viewer-Longitude",
    "CloudFront-Viewer-Time-Zone",
  ];
  const long = namesOf(20, 128, "n");
  const headers = await create({
    HeadersConfig: { HeaderBehavior: "allExcept", Headers: names(long) },
  });
  expect(
    headers.OriginRequestPolicy.OriginRequestPolicyConfig.HeadersConfig,
  ).toMatchObject({ Headers: { Quantity: 20 } });
  const cookies = await create({
    CookiesConfig: { CookieBehavior: "allExcept", Cookies: names(long) },
  });
  expect(
    cookies.OriginRequestPolicy.OriginRequestPolicyConfig.CookiesConfig,
  ).toMatchObject({ Cookies: { Quantity: 20 } });
  const cloudFront = await create({
    HeadersConfig: {
      HeaderBehavior: "allViewerAndWhitelistCloudFront",
      Headers: names(cloudFrontHeaders),
    },
  });
  expect(
    cloudFront.OriginRequestPolicy.OriginRequestPolicyConfig.HeadersConfig,
  ).toMatchObject({ Headers: { Quantity: 11 } });
  expectError(
    await failure(
      createRefused({
        Name: name("orp"),
        ...NOTHING,
        QueryStringsConfig: {
          QueryStringBehavior: "allExcept",
          QueryStrings: names(namesOf(11, 4, "q")),
        },
      }),
    ),
    AwsQuotaExceededError,
    {
      code: "TooManyQueryStringsInOriginRequestPolicy",
      kind: "quota",
      status: 400,
      message:
        "Your request contains more query strings in Origin Request Policy than are allowed.",
    },
  );
});

test("CreateOriginRequestPolicy and UpdateOriginRequestPolicy accept a header, cookie or query string name of 128 characters and refuse 129 characters or an empty name with InvalidArgument", async () => {
  let policy = await create();
  const long = "n".repeat(128);
  const messages: Record<string, [string, string]> = {
    Headers: [
      `The parameter Headers contains ${long}n that is too big.`,
      "The parameter Headers contains  that is too small or empty.",
    ],
    Cookies: [
      "The parameter cookie name is too big.",
      "The parameter cookie name is too small or empty.",
    ],
    QueryStrings: [
      "The parameter QueryStrings is too big.",
      "The parameter QueryStrings is too small or empty.",
    ],
  };
  for (const [list, overrides] of eachList("whitelist", [long])) {
    policy = await acceptedBoth(policy, overrides);
    const [tooBig, empty] = messages[list];
    for (const [item, message] of [
      [`${long}n`, tooBig],
      ["", empty],
    ]) {
      const refused = eachList("whitelist", [item]).find(
        ([l]) => l === list,
      )![1];
      expectAll(
        await refusedBoth(policy, refused),
        AwsInvalidInputError,
        invalid(message),
      );
    }
  }
});

test("CreateOriginRequestPolicy and UpdateOriginRequestPolicy accept 8 names of 127 characters in one list and refuse 7 of 128 and one of 121 with InvalidArgument, with whitelist or, for query strings, allExcept, and accept 4 names of 128 characters in each of the three lists", async () => {
  let policy = await create();
  const over = [...namesOf(7, 128, "n"), "z".repeat(121)];
  const cases: [string, string][] = [
    ["Headers", "whitelist"],
    ["Cookies", "whitelist"],
    ["QueryStrings", "whitelist"],
    ["QueryStrings", "allExcept"],
  ];
  for (const [list, behaviour] of cases) {
    const pick = (items: string[]) =>
      eachList(behaviour, items).find(([l]) => l === list)![1];
    policy = await acceptedBoth(policy, pick(namesOf(8, 127, "n")));
    expectAll(
      await refusedBoth(policy, pick(over)),
      AwsInvalidInputError,
      invalid(
        `The parameter ${list} contains items which are too long or too many.`,
      ),
    );
  }
  const all = Object.assign(
    {},
    ...eachList("whitelist", namesOf(4, 128, "n")).map(([, o]) => o),
  ) as Overrides;
  await acceptedBoth(policy, all);
});

test("CreateOriginRequestPolicy and UpdateOriginRequestPolicy refuse a header name with a space, a cookie name with a space or ;, and a query string name with a space, & or = with InvalidArgument", async () => {
  const policy = await create();
  const cases: [string, string, string][] = [
    [
      "Headers",
      "x a",
      "The parameter Headers contains x a that has illegal characters.",
    ],
    [
      "Cookies",
      "a b",
      "The parameter Cookies is invalid. a b contains illegal characters.",
    ],
    [
      "Cookies",
      "a;b",
      "The parameter Cookies is invalid. a;b contains illegal characters.",
    ],
    [
      "QueryStrings",
      "a b",
      "The parameter QueryStrings contains illegal characters.",
    ],
    [
      "QueryStrings",
      "a&b",
      "The parameter QueryStrings contains illegal characters.",
    ],
    [
      "QueryStrings",
      "a=b",
      "The parameter QueryStrings contains illegal characters.",
    ],
  ];
  for (const [list, item, message] of cases) {
    const overrides = eachList("whitelist", [item]).find(
      ([l]) => l === list,
    )![1];
    expectAll(
      await refusedBoth(policy, overrides),
      AwsInvalidInputError,
      invalid(message),
    );
  }
});

test("CreateOriginRequestPolicy refuses Accept-Encoding, Connection, Cookie, Expect, Proxy-Authorization, TE, Transfer-Encoding, Upgrade, X-Amz-Cf-Id and names that start with X-Amz- or X-Edge- as headers with InvalidArgument with whitelist, accepts them with allExcept, and accepts Authorization, Host, Origin and Via with whitelist", async () => {
  const headers = (
    items: string[],
    HeaderBehavior: "whitelist" | "allExcept" = "whitelist",
  ): Overrides => ({
    HeadersConfig: { HeaderBehavior, Headers: names(items) },
  });
  const forbidden = [
    "Accept-Encoding",
    "Connection",
    "Cookie",
    "Expect",
    "Proxy-Authorization",
    "TE",
    "Transfer-Encoding",
    "Upgrade",
    "X-Amz-Cf-Id",
    "X-Amz-Foo",
    "X-Edge-Foo",
  ];
  for (const header of forbidden) {
    expectError(
      await failure(
        createRefused({ Name: name("orp"), ...NOTHING, ...headers([header]) }),
      ),
      AwsInvalidInputError,
      invalid(`The parameter Headers contains ${header} that is not allowed.`),
    );
  }
  const excepted = await create(headers(forbidden, "allExcept"));
  expect(
    excepted.OriginRequestPolicy.OriginRequestPolicyConfig.HeadersConfig,
  ).toMatchObject({
    Headers: {
      Quantity: forbidden.length,
      Items: expect.arrayContaining(forbidden),
    },
  });
  await destroy(excepted.OriginRequestPolicy!.Id);
  const accepted = ["Authorization", "Host", "Origin", "Via"];
  const { OriginRequestPolicy } = await create(headers(accepted));
  expect(
    OriginRequestPolicy.OriginRequestPolicyConfig.HeadersConfig,
  ).toMatchObject({
    Headers: {
      Quantity: accepted.length,
      Items: expect.arrayContaining(accepted),
    },
  });
});

test("the reads drop a name that the request repeats exactly, keep names that differ only in letter case, and return the names in an order that is neither the request's nor sorted", async () => {
  const { OriginRequestPolicy } = await create({
    HeadersConfig: {
      HeaderBehavior: "whitelist",
      Headers: names(["x-b", "X-C", "x-a", "x-a"]),
    },
    CookiesConfig: {
      CookieBehavior: "whitelist",
      Cookies: names(["c", "C", "c"]),
    },
    QueryStringsConfig: {
      QueryStringBehavior: "whitelist",
      QueryStrings: names(["q", "Q", "q"]),
    },
  });
  const { Id } = OriginRequestPolicy!;
  const { OriginRequestPolicyConfig: read } =
    await cloudfront.getOriginRequestPolicyConfig({ Id });
  const headers =
    "Headers" in read.HeadersConfig ? read.HeadersConfig.Headers : undefined;
  expect.assert(headers);
  expect(headers.Quantity).toBe(3);
  expect([...headers.Items!].sort()).toEqual(["X-C", "x-a", "x-b"]);
  // Neither the request's order nor sorted, with or without letter case.
  expect(headers.Items).not.toEqual(["x-b", "X-C", "x-a"]);
  expect(headers.Items).not.toEqual(["X-C", "x-a", "x-b"]);
  expect(headers.Items).not.toEqual(["x-a", "x-b", "X-C"]);
  const cookies =
    "Cookies" in read.CookiesConfig ? read.CookiesConfig.Cookies : undefined;
  expect.assert(cookies);
  expect(cookies.Quantity).toBe(2);
  expect([...cookies.Items!].sort()).toEqual(["C", "c"]);
  const queryStrings =
    "QueryStrings" in read.QueryStringsConfig
      ? read.QueryStringsConfig.QueryStrings
      : undefined;
  expect.assert(queryStrings);
  expect(queryStrings.Quantity).toBe(2);
  expect([...queryStrings.Items!].sort()).toEqual(["Q", "q"]);
});
