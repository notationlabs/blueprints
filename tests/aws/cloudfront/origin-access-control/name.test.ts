import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  config,
  entries,
  failure,
  oacs,
  refusedCreate,
  retrying,
  update,
  withoutMetadata,
} from "./helpers.ts";

const oac = oacs();

test("a Name of 64 characters, counted as characters and not bytes, is accepted, and 65 characters are refused by CreateOriginAccessControl and UpdateOriginAccessControl with InvalidArgument 'The parameter Name is too big.'", async () => {
  // é is 2 bytes in UTF-8, so 64 of them are 128 bytes.
  const long = name("n").slice(0, 16).padEnd(64, "é");
  expect(long).toHaveLength(64);
  const created = await oac({ Name: long });
  const Id = created.OriginAccessControl!.Id;
  expect(
    (await retrying(() => cloudfront.getOriginAccessControlConfig({ Id })))
      .OriginAccessControlConfig!.Name,
  ).toBe(long);
  const tooLong = long + "é";
  for (const error of [
    await refusedCreate(config({ Name: tooLong })),
    await failure(() => update(Id, config({ Name: tooLong }))),
  ]) {
    expectError(error, AwsInvalidInputError, {
      ...entries.invalidArgument,
      message: "The parameter Name is too big.",
    });
  }
});

test("an empty Name is refused by CreateOriginAccessControl and UpdateOriginAccessControl with InvalidArgument 'The parameter Name is too small or empty.'", async () => {
  const Id = (await oac()).OriginAccessControl!.Id;
  for (const error of [
    await refusedCreate(config({ Name: "" })),
    await failure(() => update(Id, config({ Name: "" }))),
  ]) {
    expectError(error, AwsInvalidInputError, {
      ...entries.invalidArgument,
      message: "The parameter Name is too small or empty.",
    });
  }
});

test("a Name may contain spaces and characters such as / * :", async () => {
  const Name = `${name("oac")} a/b*c:d`;
  const Id = (await oac({ Name })).OriginAccessControl!.Id;
  expect(
    (await retrying(() => cloudfront.getOriginAccessControl({ Id })))
      .OriginAccessControl!.OriginAccessControlConfig!.Name,
  ).toBe(Name);
});

test("a name that another origin access control has is refused by CreateOriginAccessControl, with the same or a different config, and by UpdateOriginAccessControl, with OriginAccessControlAlreadyExists, and a name that differs only in case is accepted", async () => {
  const sent = config();
  const first = await oac(sent);
  const second = await oac();
  const Id = second.OriginAccessControl!.Id;
  const before = withoutMetadata(
    await retrying(() => cloudfront.getOriginAccessControl({ Id })),
  );
  for (const error of [
    await refusedCreate(sent),
    await refusedCreate({
      ...sent,
      SigningBehavior: "never",
      Description: "x",
    }),
    await failure(() => update(Id, config({ Name: sent.Name }))),
  ]) {
    expectError(error, AwsAlreadyExistsError, entries.alreadyExists);
  }
  expect(
    withoutMetadata(
      await retrying(() => cloudfront.getOriginAccessControl({ Id })),
    ),
  ).toEqual(before);
  const upper = await oac({ Name: sent.Name.toUpperCase() });
  expect(upper.OriginAccessControl!.Id).not.toBe(first.OriginAccessControl!.Id);
});
