import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  failure,
  invalidArgument,
  keyGroups,
  publicKeys,
} from "./helpers.ts";

const key = publicKeys();
const group = keyGroups();

test("CreateKeyGroup with the Name of another group, with the same or different input, and UpdateKeyGroup with it, are refused with KeyGroupAlreadyExists, and the Name can be used again at once after that group is deleted", async () => {
  const pk = (await key()).PublicKey!.Id;
  const first = await group({ Items: [pk] });
  const second = await group({ Items: [pk] });
  const Name = first.KeyGroup!.KeyGroupConfig.Name;
  const exists = {
    kind: "already exists",
    code: "KeyGroupAlreadyExists",
    status: 409,
    message:
      "Another key group with the same name already exists within the aws account.",
  };
  // The same input as the first group's, and an input that differs from it
  // in Comment.
  for (const KeyGroupConfig of [
    { Name, Items: [pk] },
    { Name, Items: [pk], Comment: "other" },
  ]) {
    expectError(
      await failure(cloudfront.createKeyGroup({ KeyGroupConfig })),
      AwsAlreadyExistsError,
      exists,
    );
  }
  expectError(
    await failure(
      cloudfront.updateKeyGroup({
        Id: second.KeyGroup!.Id,
        IfMatch: second.ETag,
        KeyGroupConfig: { Name, Items: [pk] },
      }),
    ),
    AwsAlreadyExistsError,
    exists,
  );
  await group.destroy(first.KeyGroup!.Id);
  const renamed = await cloudfront.updateKeyGroup({
    Id: second.KeyGroup!.Id,
    IfMatch: second.ETag,
    KeyGroupConfig: { Name, Items: [pk] },
  });
  expect(renamed.KeyGroup!.KeyGroupConfig.Name).toBe(Name);
  await group.destroy(second.KeyGroup!.Id);
  const again = await group({ Name, Items: [pk] });
  expect(again.KeyGroup!.KeyGroupConfig.Name).toBe(Name);
  await group.destroy(again.KeyGroup!.Id);
  await key.destroy(pk);
});

test("a Name of 1 to 128 characters of a-z A-Z 0-9 - _ is accepted, and a longer one, an empty one, or one with another character is refused with InvalidArgument by CreateKeyGroup and UpdateKeyGroup", async () => {
  const pk = (await key()).PublicKey!.Id;
  const suffix = name("").slice(-8);
  const created = await group({ Name: `aZ09-_${suffix}`, Items: [pk] });
  const { Id } = created.KeyGroup!;
  let ETag = created.ETag;
  for (const Name of ["g".repeat(120) + suffix, `x${suffix}`.slice(0, 1)]) {
    const answer = await cloudfront.updateKeyGroup({
      Id,
      IfMatch: ETag,
      KeyGroupConfig: { Name, Items: [pk] },
    });
    expect(answer.KeyGroup!.KeyGroupConfig.Name).toBe(Name);
    ETag = answer.ETag;
  }
  for (const [Name, message] of [
    ["g".repeat(129), "The parameter KeyGroupName is too big."],
    ["", "The parameter KeyGroupName is too small or empty."],
    [`a.${suffix}`, "The parameter Name contains illegal characters."],
    [`a ${suffix}`, "The parameter Name contains illegal characters."],
  ]) {
    const entry = { ...invalidArgument, message };
    expectError(
      await failure(
        cloudfront.createKeyGroup({ KeyGroupConfig: { Name, Items: [pk] } }),
      ),
      AwsInvalidInputError,
      entry,
    );
    expectError(
      await failure(
        cloudfront.updateKeyGroup({
          Id,
          IfMatch: ETag,
          KeyGroupConfig: { Name, Items: [pk] },
        }),
      ),
      AwsInvalidInputError,
      entry,
    );
  }
  await group.destroy(Id);
  await key.destroy(pk);
});

test("CreateKeyGroup without Name or Items is refused with MalformedXML that the member must not be null", async () => {
  const pk = (await key()).PublicKey!.Id;
  for (const [KeyGroupConfig, path] of [
    [{ Items: [pk] }, "name"],
    [{ Name: name("kg") }, "items"],
  ] as const) {
    const error = await failure(
      cloudfront.createKeyGroup({ KeyGroupConfig: KeyGroupConfig as never }),
    );
    expectError(error, AwsInvalidInputError, {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
    });
    expect(error.message).toBe(
      `1 validation error detected: Value null at 'keyGroupConfig.${path}' failed to satisfy constraint: Member must not be null`,
    );
  }
  await key.destroy(pk);
});
