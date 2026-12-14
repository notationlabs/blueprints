import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  type CachePolicyConfig,
  cloudfront,
  config,
  destroy,
  failure,
  NOTHING,
  policies,
} from "./helpers.ts";

const create = policies();
let target: Awaited<ReturnType<typeof create>>;
beforeAll(async () => {
  target = await create();
});

type Parameters = NonNullable<
  CachePolicyConfig["ParametersInCacheKeyAndForwardedToOrigin"]
>;

// The parameters with `names` as the list of `kind`, under `behavior`.
function withNames(
  kind: "Headers" | "Cookies" | "QueryStrings",
  behavior: string,
  names: string[] | undefined,
  Quantity = names?.length,
): Parameters {
  const list = names && { Quantity: Quantity!, Items: names };
  const parameters = { ...NOTHING } as Record<string, unknown>;
  if (kind === "Headers") {
    parameters.HeadersConfig = { HeaderBehavior: behavior, Headers: list };
  } else if (kind === "Cookies") {
    parameters.CookiesConfig = { CookieBehavior: behavior, Cookies: list };
  } else {
    parameters.QueryStringsConfig = {
      QueryStringBehavior: behavior,
      QueryStrings: list,
    };
  }
  return parameters as Parameters;
}

// The errors of CreateCachePolicy with `parameters`, and of
// UpdateCachePolicy with them on a policy that the test created.
async function refusals(parameters: Parameters) {
  const { CachePolicy, ETag } = target;
  const sent = { ParametersInCacheKeyAndForwardedToOrigin: parameters };
  const errors = [
    await failure(
      cloudfront.createCachePolicy({ CachePolicyConfig: config(sent) }),
    ),
    await failure(
      cloudfront.updateCachePolicy({
        Id: CachePolicy!.Id,
        IfMatch: ETag,
        CachePolicyConfig: { ...CachePolicy!.CachePolicyConfig!, ...sent },
      }),
    ),
  ];
  return errors;
}

async function accept(parameters: Parameters) {
  const sent = { ParametersInCacheKeyAndForwardedToOrigin: parameters };
  const created = await create(sent);
  const original = await create();
  const updated = await cloudfront.updateCachePolicy({
    Id: original.CachePolicy!.Id,
    IfMatch: original.ETag,
    CachePolicyConfig: { ...original.CachePolicy!.CachePolicyConfig!, ...sent },
  });
  for (const policy of [created.CachePolicy!, updated.CachePolicy!]) {
    const actual =
      policy.CachePolicyConfig!.ParametersInCacheKeyAndForwardedToOrigin!;
    for (const [expected, received] of [
      [
        "Headers" in parameters.HeadersConfig
          ? parameters.HeadersConfig.Headers
          : undefined,
        "Headers" in actual.HeadersConfig
          ? actual.HeadersConfig.Headers
          : undefined,
      ],
      [
        "Cookies" in parameters.CookiesConfig
          ? parameters.CookiesConfig.Cookies
          : undefined,
        "Cookies" in actual.CookiesConfig
          ? actual.CookiesConfig.Cookies
          : undefined,
      ],
      [
        "QueryStrings" in parameters.QueryStringsConfig
          ? parameters.QueryStringsConfig.QueryStrings
          : undefined,
        "QueryStrings" in actual.QueryStringsConfig
          ? actual.QueryStringsConfig.QueryStrings
          : undefined,
      ],
    ] as const) {
      if (!expected) continue;
      expect(received?.Quantity).toBe(expected.Quantity);
      expect(received?.Items?.slice().sort()).toEqual(
        expected.Items?.slice().sort(),
      );
    }
    await destroy(policy.Id);
  }
}

const kinds = [
  ["Headers", "HeaderBehavior", "whitelist"],
  ["Cookies", "CookieBehavior", "whitelist"],
  ["QueryStrings", "QueryStringBehavior", "whitelist"],
] as const;

test("CreateCachePolicy and UpdateCachePolicy refuse a Quantity of Headers, Cookies or QueryStrings that isn't the number of Items with InconsistentQuantities", async () => {
  for (const [kind, , behavior] of kinds) {
    for (const error of await refusals(withNames(kind, behavior, ["a"], 2))) {
      expectError(error, AwsInvalidInputError, {
        code: "InconsistentQuantities",
        status: 400,
        message: `The specified quantity of ${kind} (2) does not match the actual quantity supplied (1).`,
      });
    }
  }
});

test("the reads may return the names of headers, cookies and query strings in another order than the request's, and keep names that differ only in letter case", async () => {
  for (const [kind, , behavior] of kinds) {
    const { CachePolicy } = await create({
      ParametersInCacheKeyAndForwardedToOrigin: withNames(kind, behavior, [
        "c",
        "b",
        "a",
        "x-b",
        "X-B",
      ]),
    });
    const { CachePolicyConfig } = await cloudfront.getCachePolicyConfig({
      Id: CachePolicy!.Id,
    });
    await destroy(CachePolicy!.Id);
    const parameters =
      CachePolicyConfig!.ParametersInCacheKeyAndForwardedToOrigin!;
    const lists = {
      Headers:
        "Headers" in parameters.HeadersConfig
          ? parameters.HeadersConfig.Headers
          : undefined,
      Cookies:
        "Cookies" in parameters.CookiesConfig
          ? parameters.CookiesConfig.Cookies
          : undefined,
      QueryStrings:
        "QueryStrings" in parameters.QueryStringsConfig
          ? parameters.QueryStringsConfig.QueryStrings
          : undefined,
    };
    const { Quantity, Items } = lists[kind]!;
    expect(Quantity).toBe(5);
    expect([...Items!].sort()).toEqual(["X-B", "a", "b", "c", "x-b"]);
    expect(Items).not.toEqual(["c", "b", "a", "x-b", "X-B"]);
  }
});

test("CreateCachePolicy and UpdateCachePolicy refuse whitelist or allExcept without the list of names, or with an empty one, with InvalidArgument", async () => {
  const cases = [
    ["Headers", "HeaderBehavior", "whitelist"],
    ["Cookies", "CookieBehavior", "whitelist"],
    ["Cookies", "CookieBehavior", "allExcept"],
    ["QueryStrings", "QueryStringBehavior", "whitelist"],
    ["QueryStrings", "QueryStringBehavior", "allExcept"],
  ] as const;
  for (const [kind, member, behavior] of cases) {
    const messages = [
      [
        undefined,
        `The parameter ${kind} needs to be provided when ${member} is ${behavior}.`,
      ],
      [
        [],
        `The parameter ${kind} needs to have at least one item when ${member} is ${behavior}.`,
      ],
    ] as const;
    for (const [names, message] of messages) {
      const errors = await refusals(
        withNames(kind, behavior, names && [...names]),
      );
      for (const error of errors) {
        expectError(error, AwsInvalidInputError, {
          code: "InvalidArgument",
          status: 400,
          message,
        });
      }
    }
  }
});

test("CreateCachePolicy and UpdateCachePolicy refuse names with none or all with InvalidArgument", async () => {
  const cases = [
    ["Headers", "HeaderBehavior", "none"],
    ["Cookies", "CookieBehavior", "none"],
    ["Cookies", "CookieBehavior", "all"],
    ["QueryStrings", "QueryStringBehavior", "none"],
    ["QueryStrings", "QueryStringBehavior", "all"],
  ] as const;
  for (const [kind, member, behavior] of cases) {
    for (const entries of [[], ["a"]]) {
      for (const error of await refusals(withNames(kind, behavior, entries))) {
        expectError(error, AwsInvalidInputError, {
          code: "InvalidArgument",
          status: 400,
          message: `The parameter ${kind} must be empty for provided ${member} value.`,
        });
      }
    }
  }
});

test("CreateCachePolicy and UpdateCachePolicy refuse a name with a space, an empty name or a name of more than 128 characters with InvalidArgument, and accept a name of 128", async () => {
  const long = "n".repeat(129);
  const messages = {
    Headers: [
      "The parameter Headers contains a b that has illegal characters.",
      "The parameter Headers contains  that is too small or empty.",
      `The parameter Headers contains ${long} that is too big.`,
    ],
    Cookies: [
      "The parameter Cookies is invalid. a b contains illegal characters.",
      "The parameter cookie name is too small or empty.",
      "The parameter cookie name is too big.",
    ],
    QueryStrings: [
      "The parameter QueryStrings contains illegal characters.",
      "The parameter QueryStrings is too small or empty.",
      "The parameter QueryStrings is too big.",
    ],
  };
  for (const [kind, , behavior] of kinds) {
    const [space, empty, big] = messages[kind];
    const cases = [
      [["a b"], space],
      [[""], empty],
      [[long], big],
    ] as const;
    for (const [names, message] of cases) {
      for (const error of await refusals(
        withNames(kind, behavior, [...names]),
      )) {
        expectError(error, AwsInvalidInputError, {
          code: "InvalidArgument",
          status: 400,
          message,
        });
      }
    }
    await accept(withNames(kind, behavior, ["n".repeat(128)]));
  }
});

test("CreateCachePolicy and UpdateCachePolicy accept 10 headers, cookies or query strings and refuse 11 with TooMany*InCachePolicy", async () => {
  const errors = {
    Headers: [
      "TooManyHeadersInCachePolicy",
      "Your request contains more headers in the Cache Policy than are allowed.",
    ],
    Cookies: [
      "TooManyCookiesInCachePolicy",
      "Your request contains more cookies in the Cache Policy than are allowed.",
    ],
    QueryStrings: [
      "TooManyQueryStringsInCachePolicy",
      "Your request contains more query strings in the Cache Policy than are allowed.",
    ],
  };
  for (const [kind, , behavior] of kinds) {
    const names = (count: number) =>
      Array.from({ length: count }, (_, i) => `n${i}`);
    const [code, message] = errors[kind];
    for (const error of await refusals(withNames(kind, behavior, names(11)))) {
      expectError(error, AwsQuotaExceededError, { code, status: 400, message });
    }
    await accept(withNames(kind, behavior, names(10)));
  }
});

test("CreateCachePolicy and UpdateCachePolicy allow 1024 characters per list including one extra per name, even when the lists together exceed 1024", async () => {
  const names = (count: number, length: number) =>
    Array.from({ length: count }, (_, i) => String(i).padEnd(length, "n"));
  for (const [kind, , behavior] of kinds) {
    await accept(withNames(kind, behavior, names(8, 127)));
    const tooLong = [...names(7, 128), "x".repeat(121)];
    for (const error of await refusals(withNames(kind, behavior, tooLong))) {
      expectError(error, AwsInvalidInputError, {
        code: "InvalidArgument",
        status: 400,
        message: `The parameter ${kind} contains items which are too long or too many.`,
      });
    }
  }
  const list = { Quantity: 4, Items: names(4, 128) };
  await accept({
    ...NOTHING,
    HeadersConfig: { HeaderBehavior: "whitelist", Headers: list },
    CookiesConfig: { CookieBehavior: "whitelist", Cookies: list },
    QueryStringsConfig: {
      QueryStringBehavior: "whitelist",
      QueryStrings: list,
    },
  });
});
