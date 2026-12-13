import "./retries.ts";
import { setTimeout as sleep } from "node:timers/promises";
import { afterAll } from "vitest";
import type { CreateConnectionGroupInput } from "../../../../blueprints/aws/cloudfront/index.ts";
import { cloudfront } from "../distribution/helpers.ts";
import { name, sdk } from "../helpers.ts";

export {
  cloudfront,
  failure,
  withoutMetadata,
} from "../distribution/helpers.ts";
export { name, sdk } from "../helpers.ts";

// The error's code: an AwsError's `code`, or the SDK's error name.
const code = (error: unknown) => {
  const { code, name } = error as { code?: string; name?: string };
  return code ?? name;
};

/**
 * Disables a connection group that a test created, if it is enabled, and
 * deletes it. Ignores one that doesn't exist. Retries while CloudFront
 * answers that the group is in use or that its version changed, as it does
 * while a tenant that used the group is being deleted.
 */
export async function destroyConnectionGroup(Id: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      let { ConnectionGroup, ETag } = await sdk.getConnectionGroup({
        Identifier: Id,
      });
      if (ConnectionGroup!.Enabled) {
        ({ ETag } = await sdk.updateConnectionGroup({
          Id,
          IfMatch: ETag,
          Enabled: false,
        }));
      }
      await sdk.deleteConnectionGroup({ Id, IfMatch: ETag });
      return;
    } catch (error) {
      if (code(error) === "EntityNotFound") return;
      if (
        attempt < 20 &&
        [
          "PreconditionFailed",
          "ResourceInUse",
          "CannotDeleteEntityWhileInUse",
          "Throttling",
        ].includes(code(error)!)
      ) {
        await sleep(15_000);
        continue;
      }
      throw error;
    }
  }
}

/**
 * Registers an afterAll that deletes every connection group that the returned
 * function creates. The returned function creates a group with a new name and
 * the input's other values, and returns CreateConnectionGroup's answer.
 * `create.track(id)` deletes a group that a test created itself.
 */
export function connectionGroups() {
  const ids: string[] = [];
  afterAll(async () => {
    for (const id of ids) await destroyConnectionGroup(id);
  }, 1_800_000);
  const create = async (
    label: string,
    input: Partial<CreateConnectionGroupInput> = {},
  ) => {
    const answer = await retrying(() =>
      cloudfront.createConnectionGroup({ Name: name(label), ...input }),
    );
    ids.push(answer.ConnectionGroup!.Id);
    return answer;
  };
  create.track = (id: string) => ids.push(id);
  return create;
}

/**
 * Makes a call, again while CloudFront answers Throttling, which the account's
 * other tests can cause. The SDK's own retries give up after three attempts.
 */
export async function retrying<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      if (attempt < 10 && code(error) === "Throttling") {
        await sleep(3_000 * (attempt + 1));
        continue;
      }
      throw error;
    }
  }
}
