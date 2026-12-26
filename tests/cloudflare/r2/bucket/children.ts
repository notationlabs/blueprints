import { bucketCall, inJurisdiction, type Jurisdiction } from "../helpers.ts";
import { catalog, notifications, refusal } from "./support.ts";

const zoneId = process.env.CLOUDFLARE_TEST_ZONE_ID!;
const zone = process.env.CLOUDFLARE_TEST_ZONE_NAME!;
const none = "00000000-0000-0000-0000-000000000000";

const rules = {
  cors: { rules: [{ allowed: { methods: ["GET"], origins: ["*"] } }] },
  lifecycle: {
    rules: [
      {
        id: "x",
        enabled: true,
        conditions: { prefix: "x/" },
        deleteObjectsTransition: { condition: { type: "Age", maxAge: 86400 } },
      },
    ],
  },
  lock: {
    rules: [
      {
        id: "x",
        enabled: true,
        prefix: "x/",
        condition: { type: "Age", maxAgeSeconds: 86400 },
      },
    ],
  },
};

/** Every call on a bucket's children that reads, writes or deletes. */
export function childCalls(
  name: string,
  queue: string,
  jurisdiction?: Jurisdiction,
) {
  const header = inJurisdiction(jurisdiction);
  const domain = `${name}.${zone}`;
  const at =
    (
      method: string,
      suffix: string,
      extra: { body?: unknown; path?: Record<string, string> } = {},
    ) =>
    () =>
      bucketCall(method, name, suffix, { header, ...extra });
  const custom = { path: { domain } };
  return {
    read: {
      cors: at("GET", "/cors"),
      lifecycle: at("GET", "/lifecycle"),
      lock: at("GET", "/lock"),
      customList: at("GET", "/domains/custom"),
      customGet: at("GET", "/domains/custom/{domain}", custom),
      managed: at("GET", "/domains/managed"),
      localUploads: at("GET", "/local-uploads"),
      sippy: at("GET", "/sippy"),
      jobs: at("GET", "/jobs"),
      job: at("GET", "/jobs/{job_id}", { path: { job_id: none } }),
      notifications: () => notifications("GET", name, undefined, { header }),
      queueNotifications: () => notifications("GET", name, queue, { header }),
    },
    write: {
      cors: at("PUT", "/cors", { body: rules.cors }),
      lifecycle: at("PUT", "/lifecycle", { body: rules.lifecycle }),
      lock: at("PUT", "/lock", { body: rules.lock }),
      customPost: at("POST", "/domains/custom", {
        body: { domain, zoneId, enabled: true },
      }),
      customPut: at("PUT", "/domains/custom/{domain}", {
        ...custom,
        body: { enabled: false },
      }),
      managed: (enabled = false) =>
        at("PUT", "/domains/managed", { body: { enabled } })(),
      localUploads: at("PUT", "/local-uploads", { body: { enabled: false } }),
      job: at("POST", "/jobs", {
        body: { jobType: "prefixDelete", prefix: "zz/" },
      }),
      notifications: () =>
        notifications("PUT", name, queue, {
          header,
          body: { rules: [{ actions: ["PutObject"] }] },
        }),
    },
    remove: {
      cors: at("DELETE", "/cors"),
      lock: at("DELETE", "/lock"),
      sippy: at("DELETE", "/sippy"),
      custom: at("DELETE", "/domains/custom/{domain}", custom),
      notifications: () => notifications("DELETE", name, queue, { header }),
    },
    catalog: {
      get: () => catalog("GET", name),
      enable: () => catalog("POST", name, "/enable"),
      disable: () => catalog("POST", name, "/disable"),
      delete: () => catalog("POST", name, "/delete"),
    },
  };
}

/** Runs each call, which must fail, and returns `status code` by name. */
export async function refusals(calls: Record<string, () => Promise<unknown>>) {
  const answers: Record<string, string> = {};
  for (const [name, call] of Object.entries(calls)) {
    const { status, code } = await refusal(call());
    answers[name] = `${status} ${code}`;
  }
  return answers;
}

export const every = (calls: object, answer: string) =>
  Object.fromEntries(Object.keys(calls).map((name) => [name, answer]));
