import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPermissionError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  accessDenied,
  allow,
  describe,
  failure,
  name,
  permitted,
  resources,
  settled,
  until,
  withSuffix,
} from "../kv-helpers.ts";

const { create, store, objects, role } = resources();
const denied = async (call: Promise<unknown>, action: string, on: string) => {
  const error = await failure(call);
  expectError(error, AwsPermissionError, accessDenied);
  expect(error.message).toContain(
    `perform: cloudfront:${action} on resource: ${on} because`,
  );
};
// An ETag that is well formed and that no store has after it is provisioned.
const FIRST = "ETVPDKIKX0DER";

test.concurrent(
  "IAM matches the ARN with the Id on calls that name the store, and creating and listing need a grant on every store",
  async () => {
    const { Name, Id, ARN } = await store();
    const byName = withSuffix(ARN, Name);
    const every = withSuffix(ARN, "*");
    const [none, id, wrong] = await Promise.all([
      role(),
      role(allow("cloudfront:*", ARN)),
      role(allow("cloudfront:*", byName)),
    ]);
    for (const { client } of [none, wrong]) {
      await denied(
        client.describeKeyValueStore({ Name }),
        "DescribeKeyValueStore",
        ARN,
      );
      await denied(
        client.updateKeyValueStore({ Name, Comment: "", IfMatch: FIRST }),
        "UpdateKeyValueStore",
        ARN,
      );
      await denied(
        client.deleteKeyValueStore({ Name, IfMatch: FIRST }),
        "DeleteKeyValueStore",
        ARN,
      );
    }
    const allowed = await permitted(() =>
      id.client.describeKeyValueStore({ Name }),
    );
    expect(allowed.KeyValueStore.Id).toBe(Id);
    const { ETag: IfMatch } = await describe(Name);
    await id.client.updateKeyValueStore({ Name, Comment: "allowed", IfMatch });
    expect(
      await failure(id.client.deleteKeyValueStore({ Name, IfMatch: FIRST })),
    ).toBeInstanceOf(AwsPreconditionError);
    // An absent store has no ARN to authorize, so the denied role sees a 404.
    const absent = { Name: name(), IfMatch: FIRST };
    for (const call of [
      () => none.client.describeKeyValueStore(absent),
      () => none.client.updateKeyValueStore({ ...absent, Comment: "" }),
      () => none.client.deleteKeyValueStore(absent),
    ])
      expect(await failure(call())).toBeInstanceOf(AwsNotFoundError);
    for (const { client } of [none, id]) {
      await denied(client.listKeyValueStores({}), "ListKeyValueStores", every);
      await denied(
        client.createKeyValueStore({ Name: name() }),
        "CreateKeyValueStore",
        every,
      );
    }
  },
);

test.concurrent(
  "Creating a store with tags also needs cloudfront:TagResource, and a refusal creates no store",
  async () => {
    const { ARN } = await store();
    const creator = await role(allow("cloudfront:CreateKeyValueStore"));
    const make = (Tags?: { Items: { Key: string; Value: string }[] }) =>
      create({ Tags }, creator.client);
    await permitted(() => make());
    await make({ Items: [] });
    const Name = name();
    await denied(
      creator.client.createKeyValueStore({
        Name,
        Tags: { Items: [{ Key: "a", Value: "1" }] },
      }),
      "TagResource",
      withSuffix(ARN, "*"),
    );
    expect(await failure(describe(Name))).toBeInstanceOf(AwsNotFoundError);
  },
);

test.concurrent(
  "A grant conditioned on a resource tag allows calls by name while the store has the tag, and stops some time after its removal",
  { timeout: 900_000 },
  async () => {
    const tagged = await store({
      Tags: { Items: [{ Key: "team", Value: "a" }] },
    });
    const other = await store();
    const { client } = await role(
      allow("cloudfront:*", "*", {
        StringEquals: { "aws:ResourceTag/team": "a" },
      }),
    );
    const { Name } = tagged;
    await permitted(() => client.describeKeyValueStore({ Name }));
    await denied(
      client.describeKeyValueStore({ Name: other.Name }),
      "DescribeKeyValueStore",
      other.ARN,
    );
    await client.untagResource({
      Resource: tagged.ARN,
      TagKeys: { Items: ["team"] },
    });
    // The old tag can go on counting for some minutes.
    const error = await until(
      () =>
        client.describeKeyValueStore({ Name }).then(
          () => undefined,
          (thrown: Error) => thrown,
        ),
      Boolean,
      { timeout: 540_000 },
    );
    expectError(error, AwsPermissionError, accessDenied);
  },
);

test.concurrent(
  "An import needs both s3:GetObject and s3:GetBucketLocation on the source, and is refused as if the source didn't exist",
  { tags: ["cost"] },
  async () => {
    const { arns } = await objects({
      a: JSON.stringify({ data: [{ key: "a", value: "1" }] }),
    });
    const ImportSource = { SourceType: "S3" as const, SourceARN: arns.a };
    const importer = (...actions: string[]) =>
      role(allow(["cloudfront:CreateKeyValueStore", ...actions]));
    const [both, object, location] = await Promise.all([
      importer("s3:GetObject", "s3:GetBucketLocation"),
      importer("s3:GetObject"),
      importer("s3:GetBucketLocation"),
    ]);
    const make = async ({ client }: typeof both) => {
      const { KeyValueStore } = await create({ ImportSource }, client);
      return (await settled(KeyValueStore.Name)).KeyValueStore.Status;
    };
    // Until S3 allows the reads, the error is the one for a missing object.
    const propagating = ["AwsPermissionError", "AwsInvalidInputError"];
    const ready = await permitted(() => make(both), propagating);
    expect(ready).toBe("READY");
    // Gives both policies time to take effect in S3 too.
    await new Promise((resolve) => setTimeout(resolve, 15_000));
    for (const partial of [object, location]) {
      const error = await until(
        () => failure(make(partial)),
        (thrown) => !(thrown instanceof AwsPermissionError),
      );
      expectError(error, AwsInvalidInputError, {
        code: "InvalidArgument",
        status: 400,
        message: "The parameter SourceARN is inaccessible or does not exist.",
      });
      // The missing action alone makes the difference.
      await partial.grant(
        allow([
          "cloudfront:CreateKeyValueStore",
          "s3:GetObject",
          "s3:GetBucketLocation",
        ]),
      );
      await permitted(() => make(partial), propagating);
    }
  },
);
