import { readdir, readFile } from "node:fs/promises";
import { expect, onTestFinished, test } from "vitest";
import {
  call,
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  builds,
  connected,
  disposableToken,
  expectError,
  failure,
  cleaned,
  stopped,
  billable,
  tokenId,
  uniqueName,
} from "../helpers.ts";

const listAll = async () => {
  const all = [];
  for (let page = 1; ; page++) {
    const { result, result_info } = await builds.listBuildTokens({
      ...account,
      page,
      per_page: 50,
    });
    all.push(...result);
    if (!result_info.next_page) return all;
  }
};

test("a created build token is listed without its secret, and deleting it leaves the API token active", async () => {
  const cloudflare_token_id = await tokenId(disposableToken);
  const name = uniqueName("token");
  const created = await builds.createBuildToken({
    ...account,
    build_token_name: name,
    build_token_secret: disposableToken,
    cloudflare_token_id,
  });
  try {
    expect(created).toEqual({
      build_token_uuid: expect.stringMatching(/^[0-9a-f-]{36}$/),
      build_token_name: name,
      cloudflare_token_id,
      owner_type: "user",
    });
    const listed = (await listAll()).find(
      (token) => token.build_token_uuid === created.build_token_uuid,
    );
    expect(listed).toEqual(created);
    expect(JSON.stringify(listed)).not.toContain(disposableToken);
  } finally {
    await builds.deleteBuildToken({
      ...account,
      build_token_uuid: created.build_token_uuid,
    });
  }
  expect(
    (await listAll()).some(
      (token) => token.build_token_uuid === created.build_token_uuid,
    ),
  ).toBe(false);
  expect(await tokenId(disposableToken)).toBe(cloudflare_token_id);
  expectError(
    await failure(
      builds.deleteBuildToken({
        ...account,
        build_token_uuid: created.build_token_uuid,
      }),
    ),
    CloudflareNotFoundError,
    {
      code: "12012",
      status: 404,
      message: "No build token associated with that uuid",
    },
  );
});

test("a create accepts a secret and token ID without checking them, and allows a duplicate name", async () => {
  const name = uniqueName("token");
  const id = await tokenId(disposableToken);
  const made = [];
  try {
    for (const [secret, cloudflare_token_id] of [
      [disposableToken, id],
      [disposableToken, id],
      ["not-a-token", id],
      [disposableToken, "0".repeat(32)],
      // An account-owned token, which Cloudflare documents as unusable.
      [process.env.CLOUDFLARE_API_TOKEN!, id],
    ] as const) {
      made.push(
        await builds.createBuildToken({
          ...account,
          build_token_name: name,
          build_token_secret: secret,
          cloudflare_token_id,
        }),
      );
    }
    expect(new Set(made.map((token) => token.build_token_uuid)).size).toBe(5);
    expect(made.map((token) => token.build_token_name)).toEqual([
      name,
      name,
      name,
      name,
      name,
    ]);
  } finally {
    await cleaned(
      ...made.map(
        ({ build_token_uuid }) =>
          () =>
            builds.deleteBuildToken({ ...account, build_token_uuid }),
      ),
    );
  }
});

test("a create refuses a missing name, and a delete refuses a malformed ID", async () => {
  expectError(
    await failure(
      builds.createBuildToken({
        ...account,
        build_token_secret: disposableToken,
        cloudflare_token_id: await tokenId(disposableToken),
      } as never),
    ),
    CloudflareInvalidInputError,
    { code: "12002", status: 400, message: "Invalid request body" },
  );
  expectError(
    await failure(
      builds.deleteBuildToken({ ...account, build_token_uuid: "not-a-uuid" }),
    ),
    CloudflareInvalidInputError,
    { code: "12003", status: 400, message: "Invalid path parameter" },
  );
});

test("every Builds call refuses an account-owned token with Workers CI Write, and a user-owned token without a Builds permission", async () => {
  const directory = new URL(
    "../../../../blueprints/cloudflare/workers-builds/",
    import.meta.url,
  );
  const names: string[] = [];
  for (const file of await readdir(directory)) {
    if (!file.endsWith(".json")) continue;
    const { calls } = JSON.parse(
      await readFile(new URL(file, directory), "utf8"),
    );
    names.push(...calls.map(({ name }: { name: string }) => name));
  }
  // The call that triggers a deploy hook takes no token.
  const authenticated = names.filter((name) => name.includes("{account_id}"));
  expect(authenticated.length).toBeGreaterThan(35);
  const path = new Proxy({} as Record<string, string>, {
    get: (_, name) =>
      name === "account_id"
        ? account.account_id
        : "00000000-0000-4000-8000-000000000000",
    has: () => true,
  });
  // These look for the build before they check the permission.
  const lookupFirst = [
    "GET /accounts/{account_id}/builds/builds/{build_uuid}",
    "GET /accounts/{account_id}/builds/builds/{build_uuid}/logs",
  ];
  for (const name of authenticated) {
    for (const [token, refusal] of [
      [
        process.env.CLOUDFLARE_API_TOKEN!,
        { code: "12006", status: 401, message: "Invalid token" },
      ],
      [
        disposableToken,
        lookupFirst.includes(name)
          ? { code: "12011", status: 404 }
          : { code: "10000", status: 403, message: "Authentication error" },
      ],
    ] as const) {
      const error = await failure(
        call(
          name,
          { path, ...(/^(GET|DELETE)/.test(name) ? {} : { body: {} }) },
          { token },
        ),
      );
      expect(error, name).toMatchObject(refusal);
    }
  }
  expect(
    await failure(
      call(
        "GET /accounts/{account_id}/builds/tokens",
        { path },
        { token: "x" },
      ),
    ),
  ).toMatchObject({ code: "9106", status: 400 });
});

test("deleting a build token that a trigger uses succeeds, the trigger keeps its ID, and a build can't start", async () => {
  const fixture = await connected();
  expect(
    await builds.deleteBuildToken({
      ...account,
      build_token_uuid: fixture.token.build_token_uuid,
    }),
  ).toBe("ok");
  const [trigger] = await builds.listTriggers({
    ...account,
    external_script_id: fixture.script_tag,
  });
  expect(trigger).toEqual(fixture.trigger);
  expectError(
    await failure(
      builds.createBuild({
        ...account,
        external_script_id: fixture.script_tag,
        branch: "main",
      }),
    ),
    CloudflareNotFoundError,
    { code: "12011", status: 404 },
  );
});

test(
  "a build whose build token holds an invalid secret stops with outcome terminated",
  billable,
  async () => {
    const fixture = await connected();
    const token = await builds.createBuildToken({
      ...account,
      build_token_name: uniqueName("token"),
      build_token_secret: "not-a-token",
      cloudflare_token_id: fixture.token.cloudflare_token_id!,
    });
    onTestFinished(async () => {
      await cleaned(() =>
        builds.deleteBuildToken({
          ...account,
          build_token_uuid: token.build_token_uuid,
        }),
      );
    });
    await builds.updateTrigger({
      ...account,
      trigger_uuid: fixture.trigger.trigger_uuid,
      build_token_uuid: token.build_token_uuid,
    });
    const started = await builds.createBuild({
      ...account,
      external_script_id: fixture.script_tag,
      branch: "main",
    });
    expect((await stopped(started.build_uuid)).build_outcome).toBe(
      "terminated",
    );
  },
);
