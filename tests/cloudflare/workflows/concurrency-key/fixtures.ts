import { setTimeout as delay } from "node:timers/promises";
import { expect, onTestFinished } from "vitest";
import type { CreateConcurrencyKeyInput } from "../../../../blueprints/cloudflare/workflows.ts";
import { missing, settle, workflows } from "../helpers.ts";

async function findKey(account_id: string, name: string) {
  for (let page = 1; ; page++) {
    const { result, result_info } = await workflows.listConcurrencyKeys({
      account_id,
      page,
      per_page: 100,
    });
    const key = result.find((key) => key.name === name);
    if (key || page >= result_info.total_pages) return key?.id;
  }
}

export async function tryCreateKey(input: CreateConcurrencyKeyInput) {
  const { account_id, name } = input;
  let key_id: string | undefined;
  let recoverByName = !!name;
  if (recoverByName) expect(await findKey(account_id, name)).toBeUndefined();

  // Cloudflare may create the key even when we lose the response with its ID.
  onTestFinished(async () => {
    if (!key_id && recoverByName) {
      for (const wait of [0, 1000, 2000]) {
        await delay(wait);
        key_id = await findKey(account_id, name);
        if (key_id) break;
      }
    }
    if (!key_id) return;
    const at = { account_id, key_id };
    await workflows.deleteConcurrencyKey(at);
    await missing(workflows.getConcurrencyKey(at), "10700", "concurrency_key");
  });

  const response = await settle(workflows.createConcurrencyKey(input));
  if (!response.ok) {
    const { status } = response.error;
    if (status !== undefined && status < 500 && status !== 408)
      recoverByName = false;
    throw response.error;
  }
  key_id = response.body.id;
  return response.body;
}
