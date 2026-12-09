import { afterAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/iam/index.ts";
import { failure, iam, trustPolicy } from "../helpers.ts";
import {
  expectAnswer,
  roleExists,
  roleTracker,
  validationError,
} from "./helpers-settings.ts";

const roles = roleTracker();
afterAll(() => roles.destroyRoles());

async function durationsOf(name: string) {
  const { MaxSessionDuration, MaxSigninSessionDuration } = (
    await iam.getRole({ RoleName: name })
  ).Role;
  return { MaxSessionDuration, MaxSigninSessionDuration };
}

const session = (bound: string) =>
  validationError(
    `1 validation error detected: Value at 'maxSessionDuration' failed to satisfy constraint: Member must have value ${bound}`,
  );
const signin = (bound: string) =>
  validationError(
    `1 validation error detected: Value at 'maxSigninSessionDuration' failed to satisfy constraint: Member must have value ${bound}`,
  );

test("MaxSessionDuration 3600 and 43200 are accepted by CreateRole and UpdateRole, and GetRole returns them", async () => {
  const name = await roles.create("session-bounds", {
    MaxSessionDuration: 43200,
  });
  expect((await durationsOf(name)).MaxSessionDuration).toBe(43200);
  await iam.updateRole({ RoleName: name, MaxSessionDuration: 3600 });
  expect((await durationsOf(name)).MaxSessionDuration).toBe(3600);
  await iam.updateRole({ RoleName: name, MaxSessionDuration: 43200 });
  expect((await durationsOf(name)).MaxSessionDuration).toBe(43200);
  const low = await roles.create("session-3600", { MaxSessionDuration: 3600 });
  expect((await durationsOf(low)).MaxSessionDuration).toBe(3600);
});

// The blueprint cites each test by its name, so each value has a test whose
// name is written out.
async function createRefusesSession(value: number, bound: string) {
  const name = roles.name(`session-${value}`);
  const error = await failure(
    iam.createRole({
      RoleName: name,
      AssumeRolePolicyDocument: trustPolicy(),
      MaxSessionDuration: value,
    }),
  );
  expect(await roleExists(name)).toBe(false);
  expectAnswer(error, AwsInvalidInputError, session(bound));
}

async function updateRefusesSession(value: number, bound: string) {
  const name = await roles.create(`session-${value}-update`, {
    MaxSessionDuration: 7200,
  });
  const error = await failure(
    iam.updateRole({ RoleName: name, MaxSessionDuration: value }),
  );
  expect((await durationsOf(name)).MaxSessionDuration).toBe(7200);
  expectAnswer(error, AwsInvalidInputError, session(bound));
}

test("CreateRole refuses MaxSessionDuration 3599 with ValidationError (400), and creates no role", () =>
  createRefusesSession(3599, "greater than or equal to 3600"));
test("UpdateRole refuses MaxSessionDuration 3599 with ValidationError (400), and keeps the duration", () =>
  updateRefusesSession(3599, "greater than or equal to 3600"));
test("CreateRole refuses MaxSessionDuration 43201 with ValidationError (400), and creates no role", () =>
  createRefusesSession(43201, "less than or equal to 43200"));
test("UpdateRole refuses MaxSessionDuration 43201 with ValidationError (400), and keeps the duration", () =>
  updateRefusesSession(43201, "less than or equal to 43200"));

test("MaxSigninSessionDuration 3600 and 7776000 are accepted by CreateRole and UpdateRole, and GetRole returns them", async () => {
  const name = await roles.create("signin-bounds", {
    MaxSigninSessionDuration: 7776000,
  });
  expect(await durationsOf(name)).toEqual({
    MaxSessionDuration: 3600,
    MaxSigninSessionDuration: 7776000,
  });
  await iam.updateRole({ RoleName: name, MaxSigninSessionDuration: 3600 });
  expect((await durationsOf(name)).MaxSigninSessionDuration).toBe(3600);
  await iam.updateRole({ RoleName: name, MaxSigninSessionDuration: 7776000 });
  expect((await durationsOf(name)).MaxSigninSessionDuration).toBe(7776000);
  const low = await roles.create("signin-3600", {
    MaxSessionDuration: 7200,
    MaxSigninSessionDuration: 3600,
  });
  expect(await durationsOf(low)).toEqual({
    MaxSessionDuration: 7200,
    MaxSigninSessionDuration: 3600,
  });
});

async function createRefusesSignin(value: number, bound: string) {
  const name = roles.name(`signin-${value}`);
  const error = await failure(
    iam.createRole({
      RoleName: name,
      AssumeRolePolicyDocument: trustPolicy(),
      MaxSigninSessionDuration: value,
    }),
  );
  expect(await roleExists(name)).toBe(false);
  expectAnswer(error, AwsInvalidInputError, signin(bound));
}

async function updateRefusesSignin(value: number, bound: string) {
  const name = await roles.create(`signin-${value}-update`, {
    MaxSigninSessionDuration: 86400,
  });
  const error = await failure(
    iam.updateRole({ RoleName: name, MaxSigninSessionDuration: value }),
  );
  expect((await durationsOf(name)).MaxSigninSessionDuration).toBe(86400);
  expectAnswer(error, AwsInvalidInputError, signin(bound));
}

test("CreateRole refuses MaxSigninSessionDuration 3599 with ValidationError (400), and creates no role", () =>
  createRefusesSignin(3599, "greater than or equal to 3600"));
test("UpdateRole refuses MaxSigninSessionDuration 3599 with ValidationError (400), and keeps the duration", () =>
  updateRefusesSignin(3599, "greater than or equal to 3600"));
test("CreateRole refuses MaxSigninSessionDuration 7776001 with ValidationError (400), and creates no role", () =>
  createRefusesSignin(7776001, "less than or equal to 7776000"));
test("UpdateRole refuses MaxSigninSessionDuration 7776001 with ValidationError (400), and keeps the duration", () =>
  updateRefusesSignin(7776001, "less than or equal to 7776000"));

test("without MaxSigninSessionDuration, GetRole returns the role's MaxSessionDuration as MaxSigninSessionDuration, and follows MaxSessionDuration when UpdateRole changes it", async () => {
  const name = await roles.create("signin-unset", { MaxSessionDuration: 7200 });
  expect(await durationsOf(name)).toEqual({
    MaxSessionDuration: 7200,
    MaxSigninSessionDuration: 7200,
  });
  await iam.updateRole({ RoleName: name, MaxSessionDuration: 10800 });
  expect(await durationsOf(name)).toEqual({
    MaxSessionDuration: 10800,
    MaxSigninSessionDuration: 10800,
  });
});

test("a set MaxSigninSessionDuration doesn't follow MaxSessionDuration when UpdateRole changes it", async () => {
  const name = await roles.create("signin-set", {
    MaxSigninSessionDuration: 86400,
  });
  await iam.updateRole({ RoleName: name, MaxSessionDuration: 10800 });
  expect(await durationsOf(name)).toEqual({
    MaxSessionDuration: 10800,
    MaxSigninSessionDuration: 86400,
  });
});

test("UpdateRole with ResetMaxSigninSessionDuration true removes MaxSigninSessionDuration, after which GetRole returns MaxSessionDuration in its place", async () => {
  const name = await roles.create("signin-reset", {
    MaxSessionDuration: 7200,
    MaxSigninSessionDuration: 86400,
  });
  await iam.updateRole({
    RoleName: name,
    ResetMaxSigninSessionDuration: true,
  });
  expect(await durationsOf(name)).toEqual({
    MaxSessionDuration: 7200,
    MaxSigninSessionDuration: 7200,
  });
  // Removed, not set to the value it reads as: it follows MaxSessionDuration.
  await iam.updateRole({ RoleName: name, MaxSessionDuration: 14400 });
  expect((await durationsOf(name)).MaxSigninSessionDuration).toBe(14400);
});

test("UpdateRole with both ResetMaxSigninSessionDuration true and MaxSigninSessionDuration is refused with InvalidInputException (400), and keeps the duration", async () => {
  const name = await roles.create("signin-both", {
    MaxSigninSessionDuration: 86400,
  });
  const error = await failure(
    iam.updateRole({
      RoleName: name,
      MaxSigninSessionDuration: 7200,
      ResetMaxSigninSessionDuration: true,
    }),
  );
  expectAnswer(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidInputException",
    status: 400,
    message:
      "MaxSigninSessionDuration and ResetMaxSigninSessionDuration cannot both be specified.",
  });
  expect((await durationsOf(name)).MaxSigninSessionDuration).toBe(86400);
});

test("UpdateRole with ResetMaxSigninSessionDuration false and MaxSigninSessionDuration sets the duration", async () => {
  const name = await roles.create("signin-reset-false");
  await iam.updateRole({
    RoleName: name,
    MaxSigninSessionDuration: 7200,
    ResetMaxSigninSessionDuration: false,
  });
  expect((await durationsOf(name)).MaxSigninSessionDuration).toBe(7200);
});

test("UpdateRole that omits MaxSessionDuration and MaxSigninSessionDuration keeps both, and UpdateRole with no optional member succeeds", async () => {
  const name = await roles.create("session-keep", {
    MaxSessionDuration: 7200,
    MaxSigninSessionDuration: 86400,
  });
  await iam.updateRole({ RoleName: name, Description: "changed" });
  expect(await durationsOf(name)).toEqual({
    MaxSessionDuration: 7200,
    MaxSigninSessionDuration: 86400,
  });
  await iam.updateRole({ RoleName: name });
  expect(await durationsOf(name)).toEqual({
    MaxSessionDuration: 7200,
    MaxSigninSessionDuration: 86400,
  });
});
