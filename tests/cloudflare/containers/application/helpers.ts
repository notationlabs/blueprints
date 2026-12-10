import { setTimeout as sleep } from "node:timers/promises";
import { Containers } from "../../../../blueprints/cloudflare/containers.ts";
import { call, guarded, wasMade } from "../guard.ts";
import { accountId, applicationName, settle } from "../helpers.ts";

export * from "../helpers.ts";
export { deleteTestImage, pushTestImage, type TestImage } from "../image.ts";
export { malformedId, missingId } from "../guard.ts";

// The Containers client, whose calls the guard checks: a test may change or
// delete only an application that its file created.
export const containers = guarded(new Containers());

export type Application = Awaited<ReturnType<typeof containers.getApplication>>;

const created = new Set<string>();

/**
 * Creates an application named `bp-<label>-<random>` that runs `image` and
 * may run no instance, with the `body` sent as it is given, so that a test
 * can send what the client's types refuse. `removeCreated` deletes it.
 *
 * Soon after the version that creates a namespace, a POST on the namespace
 * can be refused with 400 1606, as if the namespace didn't exist, and soon
 * after a POST, the GET can be refused with 404 1609. So the POST is sent
 * again on 1606 for up to 90 seconds, and the application is returned once
 * the GET finds it.
 */
export async function createApplication(
  label: string,
  image: string,
  body: Record<string, unknown> = {},
) {
  const { configuration, ...rest } = body as {
    configuration?: Record<string, unknown>;
  };
  const started = Date.now();
  for (;;) {
    const attempt = await settle(
      containers.createApplication({
        account_id: accountId,
        name: applicationName(label),
        scheduling_policy: "default",
        instances: 0,
        max_instances: 0,
        ...rest,
        configuration: { image, ...configuration },
      } as never),
    );
    if (attempt.ok) {
      created.add(attempt.body.id);
      await found(attempt.body.id);
      return attempt.body;
    }
    if (attempt.error.code !== "1606" || Date.now() - started > 90_000) {
      throw attempt.error;
    }
    await sleep(5000);
  }
}

/** Waits up to 30 seconds until the GET finds the application. */
export async function found(id: string): Promise<number> {
  const started = Date.now();
  for (;;) {
    const read = await settle(getApplication(id));
    if (read.ok) return Date.now() - started;
    if (read.error.code !== "1609" || Date.now() - started > 30_000) {
      throw read.error;
    }
    await sleep(1000);
  }
}

/**
 * Sends a POST that a test expects to be refused, and returns the error. If
 * the POST succeeds, the application is recorded for `removeCreated`, and
 * the test fails.
 */
export async function refusedCreate(input: unknown) {
  const attempt = await settle(containers.createApplication(input as never));
  if (!attempt.ok) return attempt.error;
  created.add(attempt.body.id);
  throw new Error(`the POST created ${attempt.body.name}`);
}

/**
 * Sends a POST with `body` as it is, with the transport, which sends keys
 * that the client leaves out, and returns the error that the test expects.
 * If the POST succeeds, the application is recorded for `removeCreated`, and
 * the test fails.
 */
export async function refusedRawCreate(body: Record<string, unknown>) {
  const attempt = await settle(
    call<{ result: { id: string } }>(
      "POST /accounts/{account_id}/containers/applications",
      { path: { account_id: accountId }, body },
    ),
  );
  if (!attempt.ok) return attempt.error;
  created.add(attempt.body.result.id);
  throw new Error(`the POST created ${String(body.name)}`);
}

/** Records an application that a call other than `createApplication` made. */
export function recordCreated(id: string): void {
  if (!wasMade(id)) throw new Error(`the guard has no record of ${id}`);
  created.add(id);
}

/** Deletes the applications that the test file created, if they still exist. */
export async function removeCreated(): Promise<void> {
  for (const id of created) {
    await containers
      .deleteApplication({ account_id: accountId, application_id: id })
      .catch((error: { status?: number }) => {
        if (error.status !== 404) throw error;
      });
  }
  created.clear();
}

export const getApplication = (id: string) =>
  containers.getApplication({ account_id: accountId, application_id: id });

/**
 * Starts a rolling rollout of `target` in one step, and waits until the GET
 * shows no rollout in progress. Returns the rollout and the application.
 */
export async function rollOut(id: string, target: Record<string, unknown>) {
  const rollout = await containers.createApplicationRollout({
    account_id: accountId,
    application_id: id,
    description: "bp",
    strategy: "rolling",
    kind: "full_auto",
    step_percentage: 100,
    target_configuration: target,
  } as never);
  const seen: (string | undefined)[] = [];
  for (let i = 0; i < 36; i++) {
    const application = await getApplication(id);
    const active = (application as { active_rollout_id?: string })
      .active_rollout_id;
    seen.push(active);
    if (!active) return { rollout, application, seen };
    await sleep(5000);
  }
  throw new Error(`the rollout of ${id} didn't complete in 3 minutes`);
}
