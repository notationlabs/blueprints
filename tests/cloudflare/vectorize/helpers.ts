import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { expect, onTestFinished } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../blueprints/cloudflare/transport.ts";
import {
  Vectorize,
  type CreateIndexInput,
  type GetIndexInput,
} from "../../../blueprints/cloudflare/vectorize.ts";
import { expectError } from "../../helpers.ts";
import { accountId, failure, settle } from "../helpers.ts";

export { expectError, failure, settle };
export const vectorize = new Vectorize({ requestTimeout: 20_000 });
export const account = { account_id: accountId };
export const indexName = () => "bp-vz-" + randomUUID();
export const config = { dimensions: 32, metric: "cosine" } as const;
export const axis = (i: number) =>
  Array.from({ length: config.dimensions }, (_, j) => Number(i === j));

export const missing = {
  code: "3000",
  status: 404,
  message: 'vectorize.index.not_found - Index name "{index_name}"',
};
export const deleted = {
  code: "3005",
  status: 410,
  message: 'vectorize.index.deleted - Index name "{index_name}"',
};

export async function invalid(
  request: Promise<unknown>,
  code: string,
  message: string,
) {
  expectError(await failure(request), CloudflareInvalidInputError, {
    status: 400,
    code,
    message,
  });
}

async function cleanup(at: GetIndexInput) {
  const removed = await settle(vectorize.deleteIndex(at));
  if (!removed.ok && !(removed.error instanceof CloudflareNotFoundError))
    throw removed.error;
  const gone = await failure(vectorize.getIndex(at));
  expectError(
    gone,
    CloudflareNotFoundError,
    gone.status === 410 ? deleted : missing,
  );
  const indexes = await vectorize.listIndexes(account);
  expect(
    indexes.some((entry) => entry.name === at.index_name),
    at.index_name,
  ).toBe(false);
}

export async function create(
  input: Partial<Omit<CreateIndexInput, "account_id">> = {},
  timeout = 600_000,
) {
  // Share one deadline across mutations and leave a minute for final reads.
  const deadline = Date.now() + timeout - 60_000;
  const request = { ...account, name: indexName(), config, ...input };
  const existing = await vectorize.listIndexes(account);
  expect(existing.some((x) => x.name === request.name)).toBe(false);

  // A lost response can leave a new index on the account. Keep the requested
  // name for cleanup until Cloudflare confirms creation or refuses the call.
  let owned: string | undefined = request.name;
  onTestFinished(async () => {
    if (owned) await cleanup({ ...account, index_name: owned });
  });
  const response = await settle(vectorize.createIndex(request));
  if (!response.ok) {
    if (response.error.status !== undefined && response.error.status < 500)
      owned = undefined;
    throw response.error;
  }
  const result = response.body;
  owned = result.name;
  const at = { ...account, index_name: result.name };
  return {
    at,
    request,
    result,
    processed: (id: string) => processed(at, id, deadline),
    polling: () => ({
      interval: 4_000,
      timeout: Math.max(1, deadline - Date.now()),
    }),
  };
}

export function mutation(response: { mutationId: string | null }) {
  expect(response).toEqual({
    mutationId: expect.stringMatching(
      /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i,
    ),
  });
  return response.mutationId!;
}

// The test owns the index and stops writing while it waits. A later mutation
// could otherwise advance the index past the ID we are waiting for.
async function processed(
  at: GetIndexInput,
  mutationId: string,
  deadline: number,
) {
  for (;;) {
    const result = await vectorize.getIndexInfo(at);
    if (result.processedUpToMutation === mutationId) {
      expect(Date.parse(result.processedUpToDatetime!)).toBeGreaterThan(0);
      return result;
    }
    if (Date.now() >= deadline) {
      throw new Error(
        `Timed out waiting for ${mutationId} in ${at.index_name}. Last state was ${JSON.stringify(result)}`,
      );
    }
    await delay(4_000);
  }
}
