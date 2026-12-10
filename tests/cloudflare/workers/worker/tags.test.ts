import { test, expect, afterAll } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflareQuotaExceededError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createWorker,
  expectError,
  failure,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

afterAll(removeWorkers);

const tooMany = {
  kind: "quota",
  code: "100103",
  status: 403,
  message:
    "You have exceeded the limit of 10 tags per Worker. Remove a tag to add another.",
};

const tags = (count: number) =>
  Array.from({ length: count }, (_, i) => `t${i}`);

test("tags are set on create, read back as sent, and replaced by a PATCH", async () => {
  const name = workerName("tags");
  const long = "x".repeat(300);
  const created = await createWorker(name, {
    tags: ["a", "b=c", "a", "", long],
  });
  expect(created.tags).toEqual(["a", "b=c", "a", "", long]);
  await workers.editWorker({
    account_id: accountId,
    worker_id: name,
    tags: ["z"],
  });
  expect(
    (await workers.getWorker({ account_id: accountId, worker_id: name })).tags,
  ).toEqual(["z"]);
});

test("a Worker has at most 10 tags", async () => {
  const name = workerName("tags-limit");
  expect((await createWorker(name, { tags: tags(10) })).tags).toEqual(tags(10));
  expectError(
    await failure(
      workers.editWorker({
        account_id: accountId,
        worker_id: name,
        tags: tags(11),
      }),
    ),
    CloudflareQuotaExceededError,
    tooMany,
  );
  expectError(
    await failure(
      createWorker(workerName("tags-limit-new"), { tags: tags(11) }),
    ),
    CloudflareQuotaExceededError,
    tooMany,
  );
  expect(
    (await workers.getWorker({ account_id: accountId, worker_id: name })).tags,
  ).toEqual(tags(10));
});

test("duplicate tags count toward the limit of 10", async () => {
  const name = workerName("tags-dup");
  expectError(
    await failure(createWorker(name, { tags: ["a", ...tags(10)] })),
    CloudflareQuotaExceededError,
    tooMany,
  );
  // Ten tags, only one of them distinct, are accepted.
  const same = Array.from({ length: 10 }, () => "a");
  expect((await createWorker(name, { tags: same })).tags).toEqual(same);
  expectError(
    await failure(
      workers.editWorker({
        account_id: accountId,
        worker_id: name,
        tags: [...same, "a"],
      }),
    ),
    CloudflareQuotaExceededError,
    tooMany,
  );
});

test("a tag can't have a comma or an ampersand", async () => {
  const name = workerName("tags-chars");
  await createWorker(name);
  for (const tag of ["a,b", "a&b"]) {
    expectError(
      await failure(
        workers.editWorker({
          account_id: accountId,
          worker_id: name,
          tags: [tag],
        }),
      ),
      CloudflareInvalidInputError,
      {
        kind: "invalid input",
        code: "100134",
        status: 400,
        message:
          "Tags can't contain the characters ',' or '&'. Remove these characters and try again.",
      },
    );
  }
  expectError(
    await failure(
      createWorker(workerName("tags-chars-new"), { tags: ["a,b"] }),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "100134",
      status: 400,
      message:
        "Tags can't contain the characters ',' or '&'. Remove these characters and try again.",
    },
  );
});
