import { setTimeout as sleep } from "node:timers/promises";
import { afterAll } from "vitest";
import type { CreateKeyGroupInput } from "../../../../blueprints/aws/cloudfront/index.ts";
import { name, sdk } from "../helpers.ts";
import { cloudfront } from "../public-key/helpers.ts";

export {
  cloudfront,
  failure,
  invalidArgument,
  publicKeys,
  withoutMetadata,
} from "../public-key/helpers.ts";

type KeyGroupConfig = CreateKeyGroupInput["KeyGroupConfig"];

/** Deletes a key group that a test created. Ignores one that doesn't exist. */
export async function destroyKeyGroup(Id: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      const { ETag } = await sdk.getKeyGroup({ Id });
      await sdk.deleteKeyGroup({ Id, IfMatch: ETag });
      return;
    } catch (error) {
      const code = (error as { name?: string }).name;
      if (code === "NoSuchResource") return;
      if (attempt < 10 && code === "Throttling") {
        await sleep(2000);
        continue;
      }
      throw error;
    }
  }
}

/**
 * Registers an afterAll that deletes every key group that the returned
 * function creates, before the public keys that the test's `publicKeys`
 * delete. The returned function creates a group with a new name and the
 * config's other values, and returns CreateKeyGroup's answer. The account
 * allows only 10 key groups, which other tests share, so a test should
 * `destroy` a group as soon as it is done with it.
 */
export function keyGroups() {
  const ids = new Set<string>();
  afterAll(async () => {
    for (const id of ids) await destroyKeyGroup(id);
  });
  const create = async (
    config: Partial<KeyGroupConfig> & Pick<KeyGroupConfig, "Items">,
  ) => {
    const answer = await cloudfront.createKeyGroup({
      KeyGroupConfig: { Name: name("kg"), ...config },
    });
    ids.add(answer.KeyGroup!.Id);
    return answer;
  };
  create.track = (id: string) => ids.add(id);
  create.destroy = async (id: string) => {
    await destroyKeyGroup(id);
    ids.delete(id);
  };
  return create;
}

// The blueprint's error entry of a key group that doesn't exist.
export const noSuchResource = {
  kind: "not found",
  code: "NoSuchResource",
  status: 404,
} as const;
