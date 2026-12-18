import { expect, test } from "vitest";
import {
  CloudflareAlreadyExistsError,
  CloudflarePreconditionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  artifacts,
  expectError,
  failure,
  missing,
  reserveNamespace,
  uniqueName,
  until,
} from "../helpers.ts";

const exists = {
  code: "10201",
  status: 409,
  message: "Namespace already exists",
};

test("a created namespace reads back as unrestricted, and the create, read and list return the same fields", async () => {
  const at = reserveNamespace();
  const created = await artifacts.createNamespace(at);
  expect(created).toEqual({
    namespace: at.namespace,
    jurisdiction: "unrestricted",
    repo_count: 0,
    created_at: expect.stringMatching(/^\d{4}-.*Z$/),
    updated_at: expect.stringMatching(/^\d{4}-.*Z$/),
  });
  expect(await artifacts.getNamespace(at)).toEqual(created);
  const listed = [];
  let cursor: string | undefined;
  do {
    const page = await artifacts.listNamespaces({ ...account, cursor });
    listed.push(...page.result);
    cursor = page.result_info.cursor;
  } while (cursor);
  expect(listed.filter((n) => n.namespace === at.namespace)).toEqual([created]);
});

test.each(["us", "eu", "fedramp"] as const)(
  "a namespace in jurisdiction %s keeps it and refuses another create with any jurisdiction",
  async (jurisdiction) => {
    const at = reserveNamespace();
    const created = await artifacts.createNamespace({ ...at, jurisdiction });
    expect(created.jurisdiction).toBe(jurisdiction);
    for (const again of [undefined, "unrestricted", jurisdiction] as const) {
      expectError(
        await failure(
          artifacts.createNamespace({ ...at, jurisdiction: again }),
        ),
        CloudflareAlreadyExistsError,
        exists,
      );
    }
    expect(await artifacts.getNamespace(at)).toEqual(created);
  },
);

test("a deleted namespace is not found and its name can be created again at once", async () => {
  const at = reserveNamespace();
  await missing(artifacts.getNamespace(at), "Namespace not found");
  await missing(artifacts.deleteNamespace(at), "Namespace not found");
  const first = await artifacts.createNamespace(at);
  await artifacts.deleteNamespace(at);
  await missing(artifacts.getNamespace(at), "Namespace not found");
  await missing(artifacts.deleteNamespace(at), "Namespace not found");
  const second = await artifacts.createNamespace(at);
  expect(second.created_at > first.created_at).toBe(true);
});

test("a namespace with a repository refuses deletion, and can be deleted and created again after its repository is deleted", async () => {
  const at = reserveNamespace();
  await artifacts.createNamespace(at);
  await artifacts.createRepository({ ...at, name: "repo" });
  expectError(
    await failure(artifacts.deleteNamespace(at)),
    CloudflarePreconditionError,
    { code: "10202", status: 409, message: "Namespace is not empty" },
  );
  expect((await artifacts.getRepository({ ...at, name: "repo" })).name).toBe(
    "repo",
  );
  await artifacts.deleteRepository({ ...at, name: "repo" });
  await artifacts.deleteNamespace(at);
  await missing(artifacts.getNamespace(at), "Namespace not found");
  // The repository's cleanup can still be running.
  await artifacts.createNamespace(at);
  expect((await artifacts.listRepositories(at)).result).toEqual([]);
});

test("creating or importing a repository in a missing namespace creates an unrestricted namespace", async () => {
  const created = reserveNamespace();
  await missing(artifacts.getNamespace(created), "Namespace not found");
  await artifacts.createRepository({ ...created, name: "repo" });
  expect((await artifacts.getNamespace(created)).jurisdiction).toBe(
    "unrestricted",
  );

  const imported = reserveNamespace();
  await missing(artifacts.getNamespace(imported), "Namespace not found");
  await artifacts.importRepository({
    ...imported,
    name: "repo",
    url: "https://github.com/octocat/Hello-World",
    depth: 1,
  });
  expect((await artifacts.getNamespace(imported)).jurisdiction).toBe(
    "unrestricted",
  );
});

test("reads and token creation in a missing namespace do not create it", async () => {
  const at = reserveNamespace();
  expect((await artifacts.listRepositories(at)).result).toEqual([]);
  await missing(
    artifacts.getRepository({ ...at, name: "repo" }),
    "Repository not found",
  );
  await missing(
    artifacts.createToken({ ...at, repo: "repo" }),
    "Repository not found",
  );
  await missing(artifacts.getNamespace(at), "Namespace not found");
});

test("names are unique ignoring case, and reads need the stored case", async () => {
  const at = reserveNamespace(uniqueName("Case"));
  await artifacts.createNamespace(at);
  const lower = { ...at, namespace: at.namespace.toLowerCase() };
  expectError(
    await failure(artifacts.createNamespace(lower)),
    CloudflareAlreadyExistsError,
    exists,
  );
  await missing(artifacts.getNamespace(lower), "Namespace not found");
  expect((await artifacts.getNamespace(at)).namespace).toBe(at.namespace);
});

test("repo_count reaches the number of repositories after a delay and the create time stays the same", async () => {
  const at = reserveNamespace();
  const created = await artifacts.createNamespace(at);
  for (const name of ["one", "two"]) {
    await artifacts.createRepository({ ...at, name });
  }
  // The repositories are listed before the count includes them.
  expect((await artifacts.listRepositories(at)).result).toHaveLength(2);
  expect((await artifacts.getNamespace(at)).repo_count).toBeLessThan(2);
  const counted = await until(
    () => artifacts.getNamespace(at),
    (n) => n.repo_count === 2,
  );
  expect(counted.created_at).toBe(created.created_at);
  expect(counted.updated_at > created.updated_at).toBe(true);
});
