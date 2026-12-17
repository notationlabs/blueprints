import { expect, onTestFinished, test } from "vitest";
import { CloudflareUnavailableError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  artifacts,
  expectError,
  failure,
  missing,
  reserveNamespace,
  settle,
  sleep,
  until,
} from "../helpers.ts";

const refused = (error: unknown) =>
  expectError(error, CloudflareUnavailableError, {
    code: "10302",
    status: 409,
    message:
      'Repository "repo" is currently being imported and is not yet available.',
  });

// Starts an import that takes several seconds and waits until a read is
// refused because of it.
async function startImport() {
  const at = { ...reserveNamespace(), name: "repo" };
  let ended = false;
  const importing = settle(
    artifacts.importRepository({
      ...at,
      url: "https://github.com/pallets/flask",
    }),
  ).finally(() => (ended = true));
  // The cleanup of the namespace needs the import to have ended.
  onTestFinished(async () => {
    await importing;
  });
  // The repository does not exist until the import request is accepted.
  let read = await settle(artifacts.getRepository(at));
  while (!ended && !read.ok && read.error.status === 404) {
    await sleep(100);
    read = await settle(artifacts.getRepository(at));
  }
  if (ended) {
    const result = await importing;
    throw result.ok
      ? new Error("the import ended before it was observed")
      : result.error;
  }
  refused(!read.ok && read.error);
  return { at, importing };
}

test("while an import runs, calls on the repository answer 409 and the list leaves it out", async () => {
  const { at, importing } = await startImport();
  const [list, ...errors] = await Promise.all([
    artifacts.listRepositories(at),
    failure(artifacts.listRefs(at)),
    failure(artifacts.listTokens(at)),
    failure(artifacts.createToken({ ...at, repo: at.name })),
    failure(
      artifacts.forkRepository({ ...at, source_name: "repo", name: "fork" }),
    ),
  ]);
  expect(list.result).toEqual([]);
  errors.forEach(refused);
  expect((await importing).ok).toBe(true);
  await until(
    () => settle(artifacts.getRepository(at)),
    (r) => r.ok,
  );
  expect((await artifacts.listRepositories(at)).result).toEqual([
    expect.objectContaining({ name: "repo", status: "ready" }),
  ]);
});

test("a delete during an import is accepted, and the import then fails", async () => {
  const { at, importing } = await startImport();
  await artifacts.deleteRepository(at);
  const imported = await importing;
  expect(!imported.ok && [imported.error.status, imported.error.code]).toEqual([
    500,
    "10400",
  ]);
  await missing(artifacts.getRepository(at), "Repository not found");
});

test("while a fork runs, reading it answers 409 and the list leaves it out", async () => {
  const at = { ...reserveNamespace(), name: "repo" };
  await artifacts.importRepository({
    ...at,
    url: "https://github.com/pallets/flask",
  });
  type Timed<T> = { start: number; end: number; value: T };
  const timed = async <T>(request: () => Promise<T>): Promise<Timed<T>> => {
    const start = performance.now();
    const value = await request();
    return { start, end: performance.now(), value };
  };
  // A fork takes about two seconds whatever the size of its source. Reads and
  // lists start every 150 ms without waiting for each other. A list ran
  // during the fork if it started after a read answered 409, and ended at
  // least 500 ms before the fork call answered. Some forks end before that
  // happens.
  let observed = false;
  for (let i = 0; i < 5 && !observed; i++) {
    const fork = { ...at, name: `fork-${i}` };
    let ended = false;
    let answered = Infinity;
    const forking = settle(
      artifacts.forkRepository({ ...fork, source_name: at.name }),
    ).finally(() => {
      ended = true;
      answered = performance.now();
    });
    const reads: Promise<Timed<boolean>>[] = [];
    const lists: Promise<Timed<string[]>>[] = [];
    while (!ended) {
      reads.push(
        timed(async () => {
          const read = await settle(artifacts.getRepository(fork));
          if (read.ok || read.error.status === 404) return false;
          expectError(read.error, CloudflareUnavailableError, {
            code: "10303",
            status: 409,
            message: `Repository "${fork.name}" is currently being forked and is not yet available.`,
          });
          return true;
        }),
      );
      lists.push(
        timed(async () =>
          (
            await artifacts.listRepositories({ ...at, search: fork.name })
          ).result.map((r) => r.name),
        ),
      );
      await sleep(150);
    }
    expect((await forking).ok).toBe(true);
    const running = (await Promise.all(reads)).filter((r) => r.value);
    const during = (await Promise.all(lists)).filter(
      (list) =>
        running.some((r) => r.end <= list.start) && list.end + 500 <= answered,
    );
    for (const list of during) expect(list.value).toEqual([]);
    observed = during.length > 0;
    expect(
      (
        await artifacts.listRepositories({ ...at, search: fork.name })
      ).result.map((r) => r.name),
    ).toEqual([fork.name]);
  }
  expect(observed).toBe(true);
});
