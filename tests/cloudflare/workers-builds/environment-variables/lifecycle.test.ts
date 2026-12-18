import { expect, test } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  builds,
  connected,
  expectError,
  failure,
} from "../helpers.ts";

test("an upsert answers with the variables it sent and keeps the others, a secret reads as null, and a deleted key is not found again", async () => {
  const fixture = await connected();
  const at = { ...account, trigger_uuid: fixture.trigger.trigger_uuid };
  const first = await builds.upsertEnvironmentVariables({
    ...at,
    body: {
      PLAIN: { value: "one", is_secret: false },
      SECRET: { value: "hidden", is_secret: true },
    },
  });
  expect(first).toEqual({
    PLAIN: { value: "one", is_secret: false, created_on: expect.any(String) },
    SECRET: { value: null, is_secret: true, created_on: expect.any(String) },
  });
  expect(JSON.stringify(first)).not.toContain("hidden");

  const second = await builds.upsertEnvironmentVariables({
    ...at,
    body: { PLAIN: { value: "two", is_secret: true } },
  });
  expect(second).toEqual({
    PLAIN: { value: null, is_secret: true, created_on: expect.any(String) },
  });
  const listed = await builds.listEnvironmentVariables(at);
  expect(listed).toEqual({ ...second, SECRET: first!.SECRET });
  const config = await builds.getWorkerBuildConfig({
    ...account,
    script_tag: fixture.script_tag,
  });
  expect(config.production_settings!.environment_variables).toEqual(listed);

  expect(
    await builds.deleteEnvironmentVariable({
      ...at,
      environment_variable_key: "SECRET",
    }),
  ).toBe("ok");
  expect(Object.keys((await builds.listEnvironmentVariables(at))!)).toEqual([
    "PLAIN",
  ]);
  expectError(
    await failure(
      builds.deleteEnvironmentVariable({
        ...at,
        environment_variable_key: "SECRET",
      }),
    ),
    CloudflareNotFoundError,
    {
      code: "12021",
      status: 404,
      message:
        "Deleting environment variable failed as no environment variable was found to delete by that key",
    },
  );
});

test("an upsert refuses a name that starts with a digit, a null value, a missing value or is_secret and a value over 5000 characters", async () => {
  const fixture = await connected();
  const at = { ...account, trigger_uuid: fixture.trigger.trigger_uuid };
  for (const variables of [
    { "1A": { value: "x", is_secret: false } },
    { A: null },
    { A: { value: "x" } },
    { A: { is_secret: false } },
  ]) {
    expectError(
      await failure(
        builds.upsertEnvironmentVariables({ ...at, body: variables } as never),
      ),
      CloudflareInvalidInputError,
      { code: "12002", status: 400, message: "Invalid request body" },
    );
  }
  expectError(
    await failure(
      builds.upsertEnvironmentVariables({
        ...at,
        body: { A: { value: "x".repeat(5001), is_secret: false } },
      }),
    ),
    CloudflareInvalidInputError,
    {
      code: "12036",
      status: 400,
      message:
        "Individual environment variable values cannot exceed: 5000 bytes",
    },
  );
  // The limit counts characters: 5000 two-byte characters are accepted.
  await builds.upsertEnvironmentVariables({
    ...at,
    body: {
      _A1: { value: "x".repeat(5000), is_secret: false },
      _B2: { value: "é".repeat(5000), is_secret: false },
    },
  });
  const listed = (await builds.listEnvironmentVariables(at))!;
  expect(Object.keys(listed).sort()).toEqual(["_A1", "_B2"]);
  expect(listed._B2!.value).toBe("é".repeat(5000));
});

test("an upsert past 64 variables is refused and changes nothing", async () => {
  const fixture = await connected();
  const at = { ...account, trigger_uuid: fixture.trigger.trigger_uuid };
  const variables = (count: number, prefix: string) =>
    Object.fromEntries(
      Array.from({ length: count }, (_, i) => [
        `${prefix}${i}`,
        { value: "x", is_secret: false },
      ]),
    );
  await builds.upsertEnvironmentVariables({ ...at, body: variables(64, "A") });
  expectError(
    await failure(
      builds.upsertEnvironmentVariables({ ...at, body: variables(1, "B") }),
    ),
    CloudflareInvalidInputError,
    {
      code: "12037",
      status: 400,
      message:
        "Too many environment variables. Maximum of 64 user environment variables allowed",
    },
  );
  expect(
    Object.keys((await builds.listEnvironmentVariables(at))!).sort(),
  ).toEqual(Object.keys(variables(64, "A")).sort());
});

test("variable calls for an unknown trigger are not found", async () => {
  const at = {
    ...account,
    trigger_uuid: "00000000-0000-4000-8000-000000000000",
  };
  for (const request of [
    () =>
      builds.upsertEnvironmentVariables({
        ...at,
        body: { A: { value: "x", is_secret: false } },
      }),
    () => builds.listEnvironmentVariables(at),
    () =>
      builds.deleteEnvironmentVariable({
        ...at,
        environment_variable_key: "A",
      }),
  ]) {
    expectError(await failure(request()), CloudflareNotFoundError, {
      code: "12019",
      status: 404,
      message:
        "No trigger associated with that uuid was found for this account",
    });
  }
});
