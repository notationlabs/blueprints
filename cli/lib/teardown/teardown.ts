import { setTimeout as sleep } from "node:timers/promises";
import type { Provider } from "../files/account.ts";
import { lockedAccount } from "../providers/identity.ts";
import {
  type Api,
  errorCode,
  isDenied,
  isMissing,
  providerApi,
  Waiting,
} from "./api.ts";
import type { Fields } from "./recorder.mts";
import {
  type Batch,
  type Left,
  readLeft,
  recordRemoved,
  runningProcesses,
  TEST_NAME,
} from "./records.ts";
import { type Resource, resources } from "./resources.ts";

// A list can leave out a resource that was made just before.
const VISIBLE_MS = 30_000;
// CloudFront takes minutes to disable a distribution, and Lambda up to 40
// minutes to release the network interfaces of a function.
const SLOW_MS = 45 * 60_000;
const ATTEMPTS = 6;

const providerOfKind = (id: string) => id.split("/")[0] as Provider;

const describe = ({ resource, fields, region }: Left) => {
  const names = Object.entries(fields)
    .filter(([name]) => name !== "account_id")
    .map(([name, value]) => `${name} ${value}`);
  return `${resource}${names.length ? " " + names.join(", ") : ""}${region ? ` in ${region}` : ""}`;
};

type Options = {
  kinds?: ReadonlyMap<string, Resource>;
  api?: (region?: string) => Api;
  account?: (provider: Provider) => Promise<string | undefined>;
  info?: (message: string) => void;
  wait?: (ms: number) => Promise<unknown>;
  now?: () => number;
};

/**
 * Removes the resources that a batch recorded and didn't remove, and nothing
 * else. Returns a description of each resource that may still exist.
 */
export async function tearDown(
  batch: Batch,
  {
    kinds = resources().resources,
    api = providerApi,
    account = lockedAccount,
    info = () => {},
    wait = sleep,
    now = Date.now,
  }: Options = {},
): Promise<string[]> {
  // A test that starts to clean up needs some time for it.
  for (let i = 0; runningProcesses(batch).length && i < 15; i++)
    await wait(2000);
  const running = runningProcesses(batch);
  if (running.length)
    return [
      `its test processes ${running.join(", ")} are still running and can make more`,
    ];

  const state = readLeft(batch, kinds);
  const problems = batch.finished
    ? []
    : state.unknown.map(
        (call) => `what ${call} made, which no teardown knows how to remove`,
      );
  if (!state.left.length) return problems;

  const usable = new Set<Provider>();
  for (const provider of new Set(
    state.left.map(({ resource }) => providerOfKind(resource)),
  )) {
    const key = await account(provider);
    if (key && key === batch.accounts[provider]) usable.add(provider);
  }
  const apis = new Map<string | undefined, Api>();
  const apiOf = ({ region }: Left) => {
    if (!apis.has(region)) apis.set(region, api(region));
    return apis.get(region)!;
  };

  const unanswered = state.left.filter((entry) => entry.unanswered);
  if (unanswered.length) {
    const newest = Math.max(...unanswered.map(({ at }) => at));
    await wait(Math.max(0, newest + VISIBLE_MS - now()));
  }
  let left: { entry: Left; why?: string }[] = [];
  const unsure: { entry: Left; why: string }[] = [];
  for (const entry of state.left) {
    const kind = kinds.get(entry.resource)!;
    if (!usable.has(providerOfKind(entry.resource))) {
      problems.push(
        `${describe(entry)}: the credentials aren't of the account that it was made in`,
      );
      continue;
    }
    if (!state.isOwn(entry)) {
      problems.push(
        `${describe(entry)}: ${entry.call} may have written over a resource that existed before`,
      );
      continue;
    }
    if (!entry.unanswered) {
      left.push({ entry });
      continue;
    }
    // The answer had the ID of the resource, or a test chose its name.
    const { call } = entry;
    const { label } = entry.unanswered;
    // Such a name can't be of a resource that existed before.
    if (
      entry.named &&
      Object.values(entry.fields).some((value) => TEST_NAME.test(value))
    )
      left.push({ entry });
    else if (kind.find && Object.keys(label).length)
      try {
        const found = await kind.find(
          // A resource of a zone is also in the lists of the account.
          {
            account_id: process.env.CLOUDFLARE_ACCOUNT_ID ?? "",
            ...entry.fields,
          },
          label,
          apiOf(entry),
        );
        left.push(...found.map((fields) => ({ entry: { ...entry, fields } })));
      } catch (error) {
        // Without its parent, the resource doesn't exist either.
        if (!isMissing(error, kind.missing))
          unsure.push({
            entry,
            why: `what ${call} may have made can't be found: ${(error as Error).message}`,
          });
      }
    // The tests of a finished batch dealt with a call that got no answer.
    else if (!batch.finished)
      unsure.push({
        entry,
        why: `what ${call} may have made at ${new Date(entry.at).toISOString()}, just before the tests stopped`,
      });
  }

  // The newest first, as a resource can need one that was made before it.
  left.sort((a, b) => b.entry.at - a.entry.at);
  if (left.length)
    info(`Removing ${left.length} resources that the tests left`);
  const deadline = now() + SLOW_MS;
  for (let stuck = 0; left.length;) {
    const before = left.length;
    const others = left.some(({ entry }) => !kinds.get(entry.resource)!.last);
    const still: typeof left = [];
    let slow = false;
    for (const { entry } of left) {
      const kind = kinds.get(entry.resource)!;
      if (kind.last && others) {
        still.push({ entry, why: "other resources may need it" });
        continue;
      }
      try {
        await kind.remove!(entry.fields, apiOf(entry));
        recordRemoved(batch, entry);
        info(`Removed ${describe(entry)}`);
      } catch (error) {
        if (isMissing(error, kind.missing)) {
          recordRemoved(batch, entry);
          continue;
        }
        if (isDenied(error)) {
          problems.push(`${describe(entry)}: ${(error as Error).message}`);
          continue;
        }
        slow ||=
          error instanceof Waiting ||
          /Dependency|InUse|In_Use|NotDisabled/i.test(errorCode(error) ?? "");
        still.push({ entry, why: (error as Error).message });
      }
    }
    left = still;
    stuck = left.length < before ? 0 : stuck + 1;
    if (!left.length) break;
    if (slow ? now() > deadline : stuck >= ATTEMPTS) break;
    await wait(Math.min(30_000, 5000 * (stuck + 1)));
  }
  // The removal of a parent also removed its children.
  const remaining = new Set(
    readLeft(batch, kinds).left.map(({ call, at }) => call + at),
  );
  return [
    ...problems,
    ...unsure
      .filter(({ entry: { call, at } }) => remaining.has(call + at))
      .map(({ why }) => why),
    ...left.map(({ entry, why }) => `${describe(entry)}: ${why}`),
  ];
}
