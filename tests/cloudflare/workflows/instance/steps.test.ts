import { expect, test } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  billable,
  expectError,
  failure,
  invalid,
  workflows,
} from "../helpers.ts";
import { program, timestamp, until } from "../fixtures.ts";
import { instance, ready, status } from "./helpers.ts";

async function noStep(input: Promise<unknown>) {
  expectError(await failure(input), CloudflareNotFoundError, {
    status: 404,
    code: "10410",
    message: "workflows.api.error.instance.step_not_found",
  });
}

test(
  "step logs use suffixed names, summary and ordering options, and the step endpoint returns full JSON",
  billable,
  async () => {
    const code = program(`
    const one=await step.do("same",async()=>({n:1}));
    await step.sleep("nap","1 second");
    return step.do("same",async()=>({n:one.n+1,text:"x".repeat(16000)}));`);
    const { at } = await ready({}, code);
    const input = instance(at, "detail");
    await workflows.createInstance(input);
    const detail = await status(input, "complete");
    const output = { n: 2, text: "x".repeat(16000) };
    const { graph } = await until(
      () => workflows.getVersionGraph({ ...at, version_id: detail.versionId }),
      (version) => version.graph !== null,
    );
    expect(graph!.workflow.nodes[0]).toMatchObject({
      type: "step_do",
      name: "same",
      config: {
        retries: { limit: 5, delay: 1000, backoff: "exponential" },
        timeout: 10000,
      },
    });
    expect(detail.step_count).toBe(3);
    expect(detail.steps).toMatchObject([
      {
        type: "step",
        name: "same-1",
        start: timestamp,
        end: timestamp,
        success: true,
        output: '{"n":1}',
        attempts: [
          { start: timestamp, end: timestamp, success: true, error: null },
        ],
        config: {
          retries: { limit: 5, delay: 10000, backoff: "exponential" },
          timeout: "10 minutes",
        },
      },
      {
        type: "sleep",
        name: "nap-1",
        finished: true,
        start: timestamp,
        end: timestamp,
        error: null,
      },
      { type: "step", name: "same-2", success: true },
    ]);
    expect(detail.steps[2].output!.length).toBeLessThan(
      JSON.stringify(output).length,
    );
    expect(
      await workflows.getInstance({ ...input, order: "asc", simple: "false" }),
    ).toEqual(detail);
    expect(await workflows.getInstance({ ...input, order: "desc" })).toEqual({
      ...detail,
      steps: [...detail.steps].reverse(),
    });
    expect(await workflows.getInstance({ ...input, simple: "true" })).toEqual({
      ...detail,
      steps: [],
    });
    const selector = { ...input, type: "step" as const, name: "same-2" };
    const full = { status: "complete", error: null, output };
    expect(await workflows.getInstanceStep(selector)).toEqual(full);
    expect(
      await workflows.getInstanceStep({ ...selector, attempt: 1 }),
    ).toEqual(full);
    expect(
      await workflows.getInstanceStep({ ...selector, name: "same-1" }),
    ).toEqual({ ...full, output: { n: 1 } });
    for (const wrong of [
      { name: "same" },
      { type: "waitForEvent" as const },
      { name: "missing-1" },
      { attempt: 2 },
    ]) {
      await noStep(workflows.getInstanceStep({ ...selector, ...wrong }));
    }
    for (const wrong of [
      { name: undefined },
      { type: undefined },
      { name: "" },
      { attempt: 0 },
      { type: "sleep" },
    ]) {
      await invalid(
        workflows.getInstanceStep({ ...selector, ...wrong } as never),
      );
    }
    for (const wrong of [{ simple: "yes" }, { order: "reverse" }]) {
      await invalid(workflows.getInstance({ ...input, ...wrong } as never));
    }
  },
);

test(
  "a stream step returns the original bytes, and sensitive output stays out of the log and step read",
  billable,
  async () => {
    const code = program(`
    const stream=await step.do("binary",async()=>new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([0,255,23,123]));
        controller.close();
      }
    }));
    const secret=await step.do("private",{sensitive:"output"},async()=>"redaction-marker");
    if(secret !== "redaction-marker") throw new Error("Missing sensitive result");
    return Array.from(new Uint8Array(await new Response(stream).arrayBuffer()));`);
    const { at } = await ready({}, code);
    const id = instance(at, "stream");
    await workflows.createInstance(id);
    const detail = await status(id, "complete");
    const bytes = [0, 255, 23, 123];
    expect(detail.output).toEqual(bytes);
    expect(detail.steps[0]).toMatchObject({
      type: "step",
      name: "binary-1",
      output: "binary stream - 4 bytes written",
    });
    expect(
      await workflows.getInstanceStep({
        ...id,
        type: "step",
        name: "binary-1",
      }),
    ).toEqual({ body: Uint8Array.from(bytes) });
    expect(detail.steps[1].config?.sensitive).toBe("output");
    expect(JSON.stringify(detail)).not.toContain("redaction-marker");
    const hidden = await workflows.getInstanceStep({
      ...id,
      type: "step",
      name: "private-1",
    });
    expect(JSON.stringify(hidden)).not.toContain("redaction-marker");
    expect({ log: detail.steps[1].output, hidden }).toEqual({
      log: "[REDACTED]",
      hidden: { status: "complete", error: null, output: "[REDACTED]" },
    });
  },
);

test(
  "failed attempts remain observable after a retry or a terminal error",
  billable,
  async () => {
    const code = program(`
    return step.do("retry",{retries:{limit:1,delay:"5 seconds",backoff:"constant"},timeout:"1 minute"},async ctx=>{
      if(event.payload.fail || ctx.attempt===1) throw new Error("try again");
      return ctx.attempt;
    });`);
    const { at } = await ready({}, code);
    const ok = instance(at, "retried"),
      bad = instance(at, "failed");
    await workflows.createInstances({
      ...at,
      body: [
        { instance_id: "retried", params: { fail: false } },
        { instance_id: "failed", params: { fail: true } },
      ],
    });
    const error = { name: "Error", message: "try again" };
    const selector = { ...ok, name: "retry-1", type: "step" as const };
    await until(
      () => workflows.getInstance(ok),
      (detail) => !!detail.steps[0]?.attempts?.[0]?.error,
      15000,
      300,
    );
    expect(await workflows.getInstanceStep(selector)).toEqual({
      status: "running",
      error: null,
      output: null,
    });
    const retried = await status(ok, "complete");
    expect(retried).toMatchObject({
      step_count: 1,
      output: 2,
      error: null,
      success: true,
      steps: [
        {
          config: {
            retries: { limit: 1, delay: "5 seconds", backoff: "constant" },
            timeout: "1 minute",
          },
          output: "2",
          success: true,
          attempts: [
            { start: timestamp, end: timestamp, success: false, error },
            { start: timestamp, end: timestamp, success: true, error: null },
          ],
        },
      ],
    });
    const failed = { status: "errored", error, output: null };
    expect(
      await workflows.getInstanceStep({ ...selector, attempt: 1 }),
    ).toEqual(failed);
    expect(
      await workflows.getInstanceStep({ ...selector, attempt: 2 }),
    ).toEqual({ status: "complete", error: null, output: 2 });
    const final = await status(bad, "errored");
    expect(final).toMatchObject({
      success: false,
      error,
      rollback: null,
      step_count: 1,
      steps: [
        {
          success: false,
          output: null,
          attempts: [
            { error, success: false },
            { error, success: false },
          ],
        },
      ],
    });
    expect(final).not.toHaveProperty("output");
    expect(await workflows.getInstanceStep({ ...selector, ...bad })).toEqual(
      failed,
    );
  },
);
