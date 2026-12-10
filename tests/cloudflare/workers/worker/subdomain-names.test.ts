import { test, expect, afterAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createWorker,
  expectError,
  failure,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

// A Worker's name can be 256 characters long, but its workers.dev subdomain
// and its previews need a shorter name.

afterAll(removeWorkers);

/** A name for a test Worker of exactly `length` characters. */
const nameOf = (label: string, length: number) => {
  const prefix = workerName(label);
  return prefix + "a".repeat(length - prefix.length);
};

const get = (name: string) =>
  workers.getWorker({ account_id: accountId, worker_id: name });

/**
 * Asserts that a Worker of the name can't be created with `subdomain`, and
 * that one created without it can't take it with a PATCH or a PUT.
 */
async function refused(
  name: string,
  subdomain: { enabled?: boolean; previews_enabled?: boolean },
  error: { kind: string; code: string; status: number; message: string },
) {
  expectError(
    await failure(createWorker(name, { subdomain })),
    CloudflareInvalidInputError,
    error,
  );
  await expect(get(name)).rejects.toMatchObject({ status: 404 });

  await createWorker(name);
  expectError(
    await failure(
      workers.editWorker({ account_id: accountId, worker_id: name, subdomain }),
    ),
    CloudflareInvalidInputError,
    error,
  );
  expectError(
    await failure(
      workers.replaceWorker({
        account_id: accountId,
        worker_id: name,
        name,
        subdomain,
      }),
    ),
    CloudflareInvalidInputError,
    error,
  );
  expect((await get(name)).subdomain).toMatchObject({
    enabled: false,
    previews_enabled: false,
  });
}

test("a Worker whose name is longer than 63 characters can't enable its workers.dev subdomain", async () => {
  const longest = nameOf("sub-63", 63);
  expect(
    (await createWorker(longest, { subdomain: { enabled: true } })).subdomain
      .enabled,
  ).toBe(true);
  await refused(
    nameOf("sub-64", 64),
    { enabled: true },
    {
      kind: "invalid input",
      code: "100132",
      status: 400,
      message:
        "The Worker name is too long to be used as a subdomain. Please choose a shorter name that is 63 characters or less.",
    },
  );
});

test("a Worker whose name is longer than 54 characters can't enable previews", async () => {
  const longest = nameOf("prev-54", 54);
  expect(
    (await createWorker(longest, { subdomain: { previews_enabled: true } }))
      .subdomain.previews_enabled,
  ).toBe(true);
  await refused(
    nameOf("prev-55", 55),
    { previews_enabled: true },
    {
      kind: "invalid input",
      code: "100315",
      status: 400,
      message:
        "Script name is too long to be used with previews enabled. Script names with previews enabled cannot be longer than 54 characters.",
    },
  );
});
