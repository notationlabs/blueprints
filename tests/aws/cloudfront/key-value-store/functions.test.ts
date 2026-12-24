import { InvalidArgument } from "@aws-sdk/client-cloudfront";
import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  absentId,
  associated,
  client,
  describe,
  failure,
  resources,
  sdk,
  type Store,
  withSuffix,
} from "../kv-helpers.ts";

const { create, store, createFunction } = resources();
const code = Buffer.from("function handler(event) { return event.request; }");

const remove = async ({ Name }: Store) => {
  const { ETag } = await describe(Name);
  return client.deleteKeyValueStore({ Name, IfMatch: ETag });
};
const inUse = async (target: Store) =>
  expectError(await failure(remove(target)), AwsPreconditionError, {
    code: "CannotDeleteEntityWhileInUse",
    status: 409,
    message:
      "Cannot delete KeyValueStore {name} because it is associated with a function",
  });

test.concurrent(
  "A function that refers to a store in its DEVELOPMENT or LIVE stage blocks deletion until both stages stop referring to it",
  async () => {
    const [first, second] = await Promise.all([
      store({ Comment: "a" }),
      store(),
    ]);
    const Name = await createFunction([first.ARN]);
    const version = async () => (await sdk.describeFunction({ Name })).ETag!;
    expect((await describe(first.Name)).ETag).toBe(first.ETag);
    await inUse(first);
    await sdk.publishFunction({ Name, IfMatch: await version() });
    await sdk.updateFunction({
      Name,
      IfMatch: await version(),
      FunctionConfig: associated(second.ARN),
      FunctionCode: code,
    });
    // Only LIVE still refers to the first store.
    await inUse(first);
    await inUse(second);
    const { KeyValueStore } = await client.updateKeyValueStore({
      Name: first.Name,
      Comment: "b",
      IfMatch: first.ETag,
    });
    expect(KeyValueStore.Comment).toBe("b");
    await sdk.publishFunction({ Name, IfMatch: await version() });
    await remove(first);
    await sdk.deleteFunction({ Name, IfMatch: await version() });
    await remove(second);
  },
);

test.concurrent(
  "CreateFunction and UpdateFunction refuse a PROVISIONING, absent or second store and an ARN that ends in the name, and an update keeps the association",
  async () => {
    const [first, second] = await Promise.all([store(), store()]);
    const Name = await createFunction([first.ARN]);
    const { ETag: IfMatch } = await sdk.describeFunction({ Name });
    const update = (arns: string[]) =>
      sdk.updateFunction({
        Name,
        IfMatch,
        FunctionConfig: associated(...arns),
        FunctionCode: code,
      });
    for (const associate of [createFunction, update]) {
      const refused = async (message: RegExp, ...arns: string[]) => {
        const error = await associate(arns).then(
          () => undefined,
          (thrown: Error) => thrown,
        );
        expect(error?.message).toMatch(message);
        return error;
      };
      const { KeyValueStore } = await create();
      const provisioning = await refused(
        /cannot be associated before the resource is provisioned\.$/,
        KeyValueStore.ARN,
      );
      expect(provisioning).toBeInstanceOf(InvalidArgument);
      await refused(/was not found\.$/, withSuffix(first.ARN, absentId));
      await refused(/regular expression/, withSuffix(first.ARN, first.Name));
      await refused(/too many KeyValueStore/, first.ARN, second.ARN);
    }
    const { FunctionSummary } = await sdk.describeFunction({ Name });
    expect(
      FunctionSummary!.FunctionConfig!.KeyValueStoreAssociations!.Items,
    ).toEqual([{ KeyValueStoreARN: first.ARN }]);
  },
);
