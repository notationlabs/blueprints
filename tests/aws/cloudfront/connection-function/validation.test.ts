import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  ALLOW,
  DENY,
  bytes,
  cloudfront,
  config,
  connectionFunctions,
  failure,
  unthrottled,
  withoutMetadata,
} from "./helpers.ts";

const fn = connectionFunctions();

const malformed = (message: string) => ({
  kind: "invalid input",
  code: "MalformedXML",
  status: 400,
  message,
});

/** Asserts that no connection function has `Name`. */
async function expectNoFunction(Name: string) {
  expectError(
    await failure(cloudfront.describeConnectionFunction({ Identifier: Name })),
    AwsNotFoundError,
    { kind: "not found", code: "EntityNotFound", status: 404 },
  );
}

/**
 * Creates a function, and returns it with a function that updates it with
 * `input` on top of a valid request, and one that asserts that the function
 * is unchanged since it was created.
 */
async function updatable() {
  const created = await fn({ ConnectionFunctionConfig: config("before") });
  const { Id } = created.ConnectionFunctionSummary;
  const before = withoutMetadata(
    await cloudfront.describeConnectionFunction({ Identifier: Id }),
  );
  const update = (input: object) =>
    cloudfront.updateConnectionFunction({
      Id,
      IfMatch: created.ETag,
      ConnectionFunctionConfig: config("after"),
      ConnectionFunctionCode: bytes(DENY),
      ...input,
    } as never);
  const unchanged = async () =>
    expect(
      withoutMetadata(
        await cloudfront.describeConnectionFunction({ Identifier: Id }),
      ),
    ).toEqual(before);
  return { created, update, unchanged };
}

test("CreateConnectionFunction accepts a Name of 64 characters of a-z, A-Z, 0-9, - and _, and refuses no Name, a longer one or one with other characters with InvalidArgument 'Name format is invalid'", async () => {
  const longest = `${name("cfn")}-_AZ`.padEnd(64, "x");
  const created = await fn({ Name: longest });
  expect(created.ConnectionFunctionSummary.Name).toBe(longest);

  const prefix = name("cfn");
  for (const Name of [
    undefined,
    "",
    `${prefix}`.padEnd(65, "x"),
    `${prefix}.dot`,
    `${prefix} space`,
    `${prefix}/slash`,
    `${prefix}@at`,
  ]) {
    expectError(
      await failure(
        cloudfront.createConnectionFunction({
          Name,
          ConnectionFunctionConfig: config(),
          ConnectionFunctionCode: bytes(ALLOW),
        } as never),
      ),
      AwsInvalidInputError,
      {
        kind: "invalid input",
        code: "InvalidArgument",
        status: 400,
        message: "Name format is invalid",
      },
    );
  }
});

test("CreateConnectionFunction with the Name of another connection function is refused with EntityAlreadyExists 409, and the Name of a deleted one is accepted at once", async () => {
  const first = await fn({ ConnectionFunctionConfig: config("first") });
  const { Id, Name } = first.ConnectionFunctionSummary;
  expectError(
    await failure(
      cloudfront.createConnectionFunction({
        Name,
        ConnectionFunctionConfig: config("second"),
        ConnectionFunctionCode: bytes(DENY),
      }),
    ),
    AwsAlreadyExistsError,
    {
      kind: "already exists",
      code: "EntityAlreadyExists",
      status: 409,
      message:
        "A connection function with the same name already exists in this AWS account.",
    },
  );
  // The refusal left the first function as it was.
  const read = await cloudfront.describeConnectionFunction({
    Identifier: Name,
  });
  expect(read.ConnectionFunctionSummary.Id).toBe(Id);
  expect(read.ConnectionFunctionSummary.ConnectionFunctionConfig.Comment).toBe(
    "first",
  );

  await fn.destroy(Id);
  const again = await fn({ Name, ConnectionFunctionConfig: config("again") });
  expect(again.ConnectionFunctionSummary.Name).toBe(Name);
  expect(again.ConnectionFunctionSummary.Id).not.toBe(Id);
});

test("CreateConnectionFunction and UpdateConnectionFunction accept an empty Comment or one of 128 characters, and refuse 129 with InvalidArgument", async () => {
  const comments = ["", "c".repeat(128)];
  for (const Comment of comments) {
    const created = await fn({ ConnectionFunctionConfig: config(Comment) });
    expect(
      created.ConnectionFunctionSummary.ConnectionFunctionConfig.Comment,
    ).toBe(Comment);
  }
  const tooLong = config("c".repeat(129));
  const refused = {
    kind: "invalid input",
    code: "InvalidArgument",
    status: 400,
    message: "Invalid parameter received. Comment",
  };
  const Name = name("cfn");
  expectError(
    await failure(
      cloudfront.createConnectionFunction({
        Name,
        ConnectionFunctionConfig: tooLong,
        ConnectionFunctionCode: bytes(ALLOW),
      }),
    ),
    AwsInvalidInputError,
    refused,
  );
  await expectNoFunction(Name);

  const created = await fn();
  const { Id } = created.ConnectionFunctionSummary;
  let { ETag } = created;
  for (const Comment of comments) {
    const updated = await cloudfront.updateConnectionFunction({
      Id,
      IfMatch: ETag,
      ConnectionFunctionConfig: config(Comment),
      ConnectionFunctionCode: bytes(ALLOW),
    });
    expect(
      updated.ConnectionFunctionSummary.ConnectionFunctionConfig.Comment,
    ).toBe(Comment);
    ETag = updated.ETag;
  }
  const before = withoutMetadata(
    await cloudfront.describeConnectionFunction({ Identifier: Id }),
  );
  expectError(
    await failure(
      cloudfront.updateConnectionFunction({
        Id,
        IfMatch: ETag,
        ConnectionFunctionConfig: tooLong,
        ConnectionFunctionCode: bytes(ALLOW),
      }),
    ),
    AwsInvalidInputError,
    refused,
  );
  expect(
    withoutMetadata(
      await cloudfront.describeConnectionFunction({ Identifier: Id }),
    ),
  ).toEqual(before);
});

test("CreateConnectionFunction and UpdateConnectionFunction refuse Runtime cloudfront-js-1.0 with InvalidArgument, and a value outside the enum with MalformedXML", async () => {
  const { update, unchanged } = await updatable();
  const runtimes = [
    [
      "cloudfront-js-1.0",
      AwsInvalidInputError,
      {
        kind: "invalid input",
        code: "InvalidArgument",
        status: 400,
        message: "Invalid parameter received. runtime ",
      },
    ],
    [
      "cloudfront-js-3.0",
      AwsInvalidInputError,
      malformed(
        "1 validation error detected: Value '{value}' at 'connectionFunctionConfig.runtime' failed to satisfy constraint: Member must satisfy enum value set: [cloudfront-js-1.0, cloudfront-js-2.0]",
      ),
    ],
  ] as const;
  for (const [Runtime, Class, entry] of runtimes) {
    const Name = name("cfn");
    const ConnectionFunctionConfig = { Comment: "bp-test", Runtime };
    expectError(
      await failure(
        cloudfront.createConnectionFunction({
          Name,
          ConnectionFunctionConfig,
          ConnectionFunctionCode: bytes(ALLOW),
        } as never),
      ),
      Class,
      entry,
    );
    await expectNoFunction(Name);
    expectError(
      await failure(update({ ConnectionFunctionConfig })),
      Class,
      entry,
    );
  }
  await unchanged();
});

test("CreateConnectionFunction and UpdateConnectionFunction without ConnectionFunctionConfig, its Comment or Runtime, or ConnectionFunctionCode are refused with MalformedXML", async () => {
  const { update, unchanged } = await updatable();
  const omissions = [
    [
      { ConnectionFunctionConfig: undefined },
      "1 validation error detected: Value null at 'connectionFunctionConfig' failed to satisfy constraint: Member must not be null",
    ],
    [
      { ConnectionFunctionConfig: { Runtime: "cloudfront-js-2.0" } },
      "1 validation error detected: Value null at 'connectionFunctionConfig.comment' failed to satisfy constraint: Member must not be null",
    ],
    [
      { ConnectionFunctionConfig: { Comment: "bp-test" } },
      "1 validation error detected: Value null at 'connectionFunctionConfig.runtime' failed to satisfy constraint: Member must not be null",
    ],
    [
      { ConnectionFunctionCode: undefined },
      "1 validation error detected: Value at 'connectionFunctionCode' failed to satisfy constraint: Member must not be null",
    ],
  ] as const;
  for (const [omission, message] of omissions) {
    const Name = name("cfn");
    expectError(
      await failure(
        cloudfront.createConnectionFunction({
          Name,
          ConnectionFunctionConfig: config(),
          ConnectionFunctionCode: bytes(ALLOW),
          ...omission,
        } as never),
      ),
      AwsInvalidInputError,
      malformed(message),
    );
    await expectNoFunction(Name);
    expectError(
      await failure(update(omission)),
      AwsInvalidInputError,
      malformed(message),
    );
  }
  await unchanged();
});

test("CreateConnectionFunction and UpdateConnectionFunction accept code of 10,240 bytes and refuse 10,241 with EntitySizeLimitExceeded 413", async () => {
  // A comment pads the code to the size.
  const code = (size: number) => bytes(`${ALLOW}\n//`.padEnd(size, "x"));
  const largest = code(10_240);
  expect(largest.byteLength).toBe(10_240);
  const created = await fn({ ConnectionFunctionCode: largest });
  const { Id } = created.ConnectionFunctionSummary;
  expect(
    (await cloudfront.getConnectionFunction({ Identifier: Id }))
      .ConnectionFunctionCode.byteLength,
  ).toBe(10_240);

  const tooLarge = code(10_241);
  const refused = {
    kind: "invalid input",
    code: "EntitySizeLimitExceeded",
    status: 413,
    message:
      "Processing your request will cause you to exceed the maximum size allowed for connection function code.",
  };
  const Name = name("cfn");
  expectError(
    await failure(
      cloudfront.createConnectionFunction({
        Name,
        ConnectionFunctionConfig: config(),
        ConnectionFunctionCode: tooLarge,
      }),
    ),
    AwsInvalidInputError,
    refused,
  );
  await expectNoFunction(Name);

  const updated = await cloudfront.updateConnectionFunction({
    Id,
    IfMatch: created.ETag,
    ConnectionFunctionConfig: config("updated"),
    ConnectionFunctionCode: largest,
  });
  const before = withoutMetadata(
    await cloudfront.describeConnectionFunction({ Identifier: Id }),
  );
  expectError(
    await failure(
      cloudfront.updateConnectionFunction({
        Id,
        IfMatch: updated.ETag,
        ConnectionFunctionConfig: config("too large"),
        ConnectionFunctionCode: tooLarge,
      }),
    ),
    AwsInvalidInputError,
    refused,
  );
  expect(
    withoutMetadata(
      await cloudfront.describeConnectionFunction({ Identifier: Id }),
    ),
  ).toEqual(before);
});

test("CreateConnectionFunction refuses a tag key with characters outside the allowed set with MalformedXML", async () => {
  for (const Key of ["bp!test", "bp#test"]) {
    const Name = name("cfn");
    expectError(
      await failure(
        unthrottled(() =>
          cloudfront.createConnectionFunction({
            Name,
            ConnectionFunctionConfig: config(),
            ConnectionFunctionCode: bytes(ALLOW),
            Tags: { Items: [{ Key, Value: "x" }] },
          }),
        ),
      ),
      AwsInvalidInputError,
      malformed(
        "1 validation error detected: Value '{value}' at 'tags.items.{n}.member.key' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
      ),
    );
    await expectNoFunction(Name);
  }
});
