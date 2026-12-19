import { z } from "zod";

/**
 * How long a pass can be reused after the provider was observed. Providers
 * change without notice, so an old pass doesn't show what they do now.
 */
export const LIFETIME_MS = 365 * 24 * 60 * 60 * 1000;

/** The most files that a request can name. */
export const MAX_FILES = 200;

/** When a test file's result was reached, in milliseconds. */
export type Times = {
  /**
   * When the result was judged. For a pass this is the start of its batch,
   * and for a failure the end, so that of two batches that overlap, the
   * failure is the newer.
   */
  judged: number;
  /** When the provider gave the answers that were judged. */
  observed: number;
};

/** How long a client waits for the answer to a request. */
export const TIMEOUT_MS = 4000;

// A time that is sent as an age arrives later by the duration of the request,
// when it is saved and again when it is read. Two results that judged the same
// observation can differ by that much.
const SLACK_MS = 2 * TIMEOUT_MS;

/**
 * Whether a failure cancels a pass of the same file. A pass that judged a saved
 * observation again doesn't outlive a failure that saw the provider later.
 */
export const cancels = (failure: Times, pass: Times) =>
  failure.judged > pass.judged || failure.observed > pass.observed + SLACK_MS;

export const isExpired = ({ observed }: Pick<Times, "observed">, now: number) =>
  now - observed >= LIFETIME_MS;

const hash = z.string().regex(/^[0-9a-f]{64}$/);
// Only the tests of a provider are live evidence.
const path = z
  .string()
  .max(300)
  .regex(/^tests\/(aws|cloudflare)\/[\w./-]+\.test\.ts$/);

/**
 * {@link Times} as ages, in milliseconds. The clocks of two machines can
 * differ, so requests and responses never have a time of day.
 */
const ages = z.strictObject({
  judged: z.number().int().min(0),
  observed: z.number().int().min(0),
});

const tests = z
  .array(
    z.strictObject({
      name: z.string().min(1).max(1000),
      verifiedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    }),
  )
  .max(1000);

// The objects are strict, so that a field with a provider's answer or a secret
// is refused and not stored.
export const result = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("passed"),
    path,
    fingerprint: hash,
    age: ages,
    tests,
  }),
  z.strictObject({ status: z.literal("failed"), path, age: ages }),
]);

/** Saves results. `scope` identifies the account and region they are of. */
export const recordRequest = z.strictObject({
  scope: hash,
  results: z.array(result).min(1).max(MAX_FILES),
});

export const lookupRequest = z.strictObject({
  scope: hash,
  files: z
    .array(z.strictObject({ path, fingerprint: hash }))
    .min(1)
    .max(MAX_FILES),
});

export const lookupResponse = z.strictObject({
  /** The passes of the requested fingerprints that can be reused, by path. */
  passes: z.record(path, z.strictObject({ age: ages, tests })),
  /** The last failure of each requested path, whatever its fingerprint. */
  failures: z.record(path, ages),
});

const id = z.uuid();

/**
 * Takes the lock on a provider account, so that the live tests of one machine
 * at a time use it. `account` is a hash of the provider and account.
 */
export const acquireRequest = z.strictObject({
  account: hash,
  id,
  machine: id,
  /** The name of the machine, which is shown to those that find it locked. */
  name: z.string().min(1).max(200),
});

/** Renews or releases the lock that was taken with `id`. */
export const holdRequest = z.strictObject({ account: hash, id });

const holder = z.strictObject({
  id,
  name: z.string(),
  /** How long the lock has been held, in milliseconds. */
  held: z.number(),
  /** How long ago the holder last renewed it, in milliseconds. */
  silent: z.number(),
});

export const acquireResponse = z.discriminatedUnion("acquired", [
  z.strictObject({ acquired: z.literal(true) }),
  z.strictObject({ acquired: z.literal(false), holder }),
]);

/** Whether the lock was still held with the request's `id`. */
export const holdResponse = z.strictObject({ held: z.boolean() });

export type AcquireRequest = z.infer<typeof acquireRequest>;
export type AcquireResponse = z.infer<typeof acquireResponse>;
export type Holder = z.infer<typeof holder>;
export type Result = z.infer<typeof result>;
export type RecordRequest = z.infer<typeof recordRequest>;
export type LookupRequest = z.infer<typeof lookupRequest>;
export type LookupResponse = z.infer<typeof lookupResponse>;
