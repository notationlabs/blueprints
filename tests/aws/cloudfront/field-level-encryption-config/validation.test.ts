import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  configOf,
  configs,
  contentType,
  contentTypes,
  invalidArgument,
  malformed,
  profiles,
  queryArgs,
  read,
  refusedByBoth,
  settle,
} from "./helpers.ts";

const profile = profiles();
const config = configs(profile);

// A config with a query arg profile `a` and a content type profile, both of
// the test's profile, that the tests of the update change.
async function target() {
  const [P] = profile() as [string];
  const created = await config({
    QueryArgProfileConfig: queryArgs([{ QueryArg: "a", ProfileId: P }]),
  });
  return { P, Id: created.FieldLevelEncryption.Id };
}

test("CreateFieldLevelEncryptionConfig and UpdateFieldLevelEncryptionConfig without CallerReference, a Forward flag, a Quantity, a QueryArg, a query arg profile's ProfileId, a ContentType or a Format are refused with MalformedXML", async () => {
  const { P, Id } = await target();
  const qa = { QueryArg: "a", ProfileId: P };
  const ct = contentType(P);
  const without = (member: string) =>
    new RegExp(
      `^1 validation error detected: Value null at 'fieldLevelEncryptionConfig\\.${member.replaceAll(".", "\\.")}' failed to satisfy constraint: Member must not be null$`,
    );
  const cases: Array<[object, string]> = [
    [{ CallerReference: undefined }, "callerReference"],
    [
      {
        QueryArgProfileConfig: {
          QueryArgProfiles: { Quantity: 1, Items: [qa] },
        },
      },
      "queryArgProfileConfig.forwardWhenQueryArgProfileIsUnknown",
    ],
    [
      {
        QueryArgProfileConfig: {
          ForwardWhenQueryArgProfileIsUnknown: false,
          QueryArgProfiles: { Items: [qa] },
        },
      },
      "queryArgProfileConfig.queryArgProfiles.quantity",
    ],
    [
      { QueryArgProfileConfig: queryArgs([{ ProfileId: P } as never]) },
      "queryArgProfileConfig.queryArgProfiles.items.1.member.queryArg",
    ],
    [
      { QueryArgProfileConfig: queryArgs([{ QueryArg: "a" } as never]) },
      "queryArgProfileConfig.queryArgProfiles.items.1.member.profileId",
    ],
    [
      {
        ContentTypeProfileConfig: {
          ContentTypeProfiles: { Quantity: 1, Items: [ct] },
        },
      },
      "contentTypeProfileConfig.forwardWhenContentTypeIsUnknown",
    ],
    [
      {
        ContentTypeProfileConfig: {
          ForwardWhenContentTypeIsUnknown: false,
          ContentTypeProfiles: { Items: [ct] },
        },
      },
      "contentTypeProfileConfig.contentTypeProfiles.quantity",
    ],
    [
      {
        ContentTypeProfileConfig: contentTypes([
          { ...ct, ContentType: undefined } as never,
        ]),
      },
      "contentTypeProfileConfig.contentTypeProfiles.items.1.member.contentType",
    ],
    [
      {
        ContentTypeProfileConfig: contentTypes([
          { ...ct, Format: undefined } as never,
        ]),
      },
      "contentTypeProfileConfig.contentTypeProfiles.items.1.member.format",
    ],
  ];
  for (const [change, member] of cases) {
    await refusedByBoth(config, P, Id, change, malformed, without(member));
  }
});

test("a config with no query arg profile and no content type profile with a ProfileId is refused with QueryArgProfileEmpty by CreateFieldLevelEncryptionConfig and UpdateFieldLevelEncryptionConfig", async () => {
  const { P, Id } = await target();
  const entry = {
    kind: "invalid input",
    code: "QueryArgProfileEmpty",
    status: 400,
  } as const;
  const message =
    "The query arg profile in field level encryption config cannot be empty when content type profile is empty or when no default profile id is given in any content type profile.";
  for (const QueryArgProfileConfig of [queryArgs([])]) {
    for (const ContentTypeProfileConfig of [
      contentTypes([]),
      contentTypes([contentType("")]),
    ]) {
      await refusedByBoth(
        config,
        P,
        Id,
        { QueryArgProfileConfig, ContentTypeProfileConfig },
        entry,
        message,
      );
    }
  }
  // The create also refuses a config without either, without QueryArgProfiles,
  // or with a content type profile without ProfileId, which the update
  // refuses with IllegalUpdate or InvalidArgument.
  for (const change of [
    { QueryArgProfileConfig: undefined, ContentTypeProfileConfig: undefined },
    {
      QueryArgProfileConfig: { ForwardWhenQueryArgProfileIsUnknown: true },
      ContentTypeProfileConfig: contentTypes([]),
    },
    {
      QueryArgProfileConfig: undefined,
      ContentTypeProfileConfig: contentTypes([contentType()]),
    },
  ]) {
    const created = await settle(
      cloudfront.createFieldLevelEncryptionConfig({
        FieldLevelEncryptionConfig: configOf(P, change),
      }),
    );
    if (!(created instanceof Error)) {
      config.track(created.FieldLevelEncryption.Id);
    }
    expectError(created, AwsInvalidInputError, { ...entry, message });
  }
});

test("a Comment of 128 characters is accepted, and 129 is refused with InvalidArgument 'The parameter Comment is too big.' by CreateFieldLevelEncryptionConfig and UpdateFieldLevelEncryptionConfig", async () => {
  const { P, Id } = await target();
  const created = await config({ Comment: "c".repeat(128) });
  expect(created.FieldLevelEncryption.FieldLevelEncryptionConfig.Comment).toBe(
    "c".repeat(128),
  );
  await refusedByBoth(
    config,
    P,
    Id,
    { Comment: "c".repeat(129) },
    invalidArgument,
    "The parameter Comment is too big.",
  );
});

test("a CallerReference of 128 characters is accepted, and 129 characters or an empty CallerReference are refused with InvalidArgument by CreateFieldLevelEncryptionConfig", async () => {
  const CallerReference = name("ref").padEnd(128, "r");
  const created = await config({ CallerReference });
  expect(
    created.FieldLevelEncryption.FieldLevelEncryptionConfig.CallerReference,
  ).toBe(CallerReference);
  for (const [value, message] of [
    ["", "The parameter CallerReference is too small or empty."],
    [`${CallerReference}r`, "The parameter CallerReference is too big."],
  ] as const) {
    const answer = await cloudfront
      .createFieldLevelEncryptionConfig({
        FieldLevelEncryptionConfig: {
          ...created.FieldLevelEncryption.FieldLevelEncryptionConfig,
          CallerReference: value,
        },
      })
      .then(
        (answer) => {
          config.track(answer.FieldLevelEncryption.Id);
          return answer;
        },
        (error: Error & { code?: string }) => error,
      );
    expect((answer as { code?: string }).code).toBe("InvalidArgument");
    expect((answer as Error).message).toBe(message);
  }
});

test("a QueryArg of 128 characters of A-Z a-z 0-9 - _ . % * + is accepted; an empty QueryArg, 129 characters and a QueryArg with another character are refused with InvalidArgument by CreateFieldLevelEncryptionConfig and UpdateFieldLevelEncryptionConfig", async () => {
  const { P, Id } = await target();
  const longest = "AZaz09-_.%*+".padEnd(128, "q");
  const created = await config({
    QueryArgProfileConfig: queryArgs([{ QueryArg: longest, ProfileId: P }]),
  });
  expect(
    created.FieldLevelEncryption.FieldLevelEncryptionConfig
      .QueryArgProfileConfig?.QueryArgProfiles?.Items,
  ).toEqual([{ QueryArg: longest, ProfileId: P }]);
  const refused: Array<[string, string]> = [
    ["", "The parameter QueryArgProfile:queryArgName is too small or empty."],
    [`${longest}q`, "The parameter QueryArgProfile:queryArgName is too big."],
    ...[" ", "~", "/", "&", "=", "#", "?", ":", "é"].map(
      (c) =>
        [
          `q${c}`,
          "The parameter QueryArgProfile:queryArg contains illegal characters.",
        ] as [string, string],
    ),
  ];
  for (const [QueryArg, message] of refused) {
    await refusedByBoth(
      config,
      P,
      Id,
      { QueryArgProfileConfig: queryArgs([{ QueryArg, ProfileId: P }]) },
      invalidArgument,
      message,
    );
  }
});

test("5 query arg profiles are accepted, and 6 are refused with TooManyFieldLevelEncryptionQueryArgProfiles by CreateFieldLevelEncryptionConfig and UpdateFieldLevelEncryptionConfig", async () => {
  const { P, Id } = await target();
  const entries = (count: number) =>
    queryArgs(
      Array.from({ length: count }, (_, i) => ({
        QueryArg: `q${i}`,
        ProfileId: P,
      })),
    );
  const created = await config({ QueryArgProfileConfig: entries(5) });
  expect(
    created.FieldLevelEncryption.FieldLevelEncryptionConfig
      .QueryArgProfileConfig?.QueryArgProfiles?.Quantity,
  ).toBe(5);
  await refusedByBoth(
    config,
    P,
    Id,
    { QueryArgProfileConfig: entries(6) },
    {
      kind: "quota",
      code: "TooManyFieldLevelEncryptionQueryArgProfiles",
      status: 400,
    },
    "Processing your request will cause you to exceed the maximum number of query arg profiles allowed in a field level encryption config.",
    AwsQuotaExceededError,
  );
});

test("a ContentType other than application/x-www-form-urlencoded, or a second content type profile that isn't the same as the first, is refused with InvalidArgument, and a Format other than URLEncoded with MalformedXML, by CreateFieldLevelEncryptionConfig and UpdateFieldLevelEncryptionConfig; a content type profile sent twice is stored once", async () => {
  const { P, Id } = await target();
  const oneOf =
    "The parameter ContentTypeProfile:ContentType should be one of [application/x-www-form-urlencoded].";
  for (const ContentType of ["application/json", "text/plain", ""]) {
    await refusedByBoth(
      config,
      P,
      Id,
      {
        ContentTypeProfileConfig: contentTypes([
          contentType(P, { ContentType }),
        ]),
      },
      invalidArgument,
      oneOf,
    );
  }
  await refusedByBoth(
    config,
    P,
    Id,
    {
      ContentTypeProfileConfig: contentTypes([
        contentType(P),
        contentType(P, { ContentType: "text/plain" }),
      ]),
    },
    invalidArgument,
    oneOf,
  );
  await refusedByBoth(
    config,
    P,
    Id,
    {
      ContentTypeProfileConfig: contentTypes([contentType(P), contentType("")]),
    },
    invalidArgument,
    "The parameter ContentTypeProfile:contentType should be unique within a FieldLevelEncryptionConfig.",
  );
  await refusedByBoth(
    config,
    P,
    Id,
    {
      ContentTypeProfileConfig: contentTypes([
        contentType(P, { Format: "JSON" as never }),
      ]),
    },
    malformed,
    "1 validation error detected: Value 'JSON' at 'fieldLevelEncryptionConfig.contentTypeProfileConfig.contentTypeProfiles.items.1.member.format' failed to satisfy constraint: Member must satisfy enum value set: [URLEncoded]",
  );
  const twice = await config({
    ContentTypeProfileConfig: contentTypes([contentType(P), contentType(P)]),
  });
  expect(
    (await read(twice.FieldLevelEncryption.Id)).FieldLevelEncryption
      .FieldLevelEncryptionConfig.ContentTypeProfileConfig,
  ).toEqual(contentTypes([contentType(P)]));
});

test("a Quantity that isn't the number of Items is refused with InconsistentQuantities by CreateFieldLevelEncryptionConfig and UpdateFieldLevelEncryptionConfig", async () => {
  const { P, Id } = await target();
  const entry = {
    kind: "invalid input",
    code: "InconsistentQuantities",
    status: 400,
  } as const;
  await refusedByBoth(
    config,
    P,
    Id,
    {
      QueryArgProfileConfig: {
        ForwardWhenQueryArgProfileIsUnknown: false,
        QueryArgProfiles: {
          Quantity: 2,
          Items: [{ QueryArg: "a", ProfileId: P }],
        },
      },
    },
    entry,
    "The specified quantity of QueryArgProfiles (2) does not match the actual quantity supplied (1).",
  );
  await refusedByBoth(
    config,
    P,
    Id,
    {
      ContentTypeProfileConfig: {
        ForwardWhenContentTypeIsUnknown: false,
        ContentTypeProfiles: { Quantity: 0, Items: [contentType(P)] },
      },
    },
    entry,
    "The specified quantity of ContentTypeProfiles (0) does not match the actual quantity supplied (1).",
  );
});

test("a ProfileId that no profile has, in a query arg profile or a content type profile, is refused with NoSuchFieldLevelEncryptionProfile by CreateFieldLevelEncryptionConfig and UpdateFieldLevelEncryptionConfig", async () => {
  const { P, Id } = await target();
  const entry = {
    kind: "invalid input",
    code: "NoSuchFieldLevelEncryptionProfile",
    status: 404,
  } as const;
  const message =
    "The specified field level encryption profile does not exist.";
  for (const missing of ["P2VQ9N45P0L70T", ""]) {
    await refusedByBoth(
      config,
      P,
      Id,
      {
        QueryArgProfileConfig: queryArgs([
          { QueryArg: "a", ProfileId: missing },
        ]),
      },
      entry,
      message,
    );
  }
  await refusedByBoth(
    config,
    P,
    Id,
    { ContentTypeProfileConfig: contentTypes([contentType("P2VQ9N45P0L70T")]) },
    entry,
    message,
  );
  expect((await read(Id)).FieldLevelEncryption.Id).toBe(Id);
});
