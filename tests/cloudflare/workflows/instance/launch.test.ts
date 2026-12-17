import { expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import { account, billable, workflows } from "../helpers.ts";
import { timestamp, until } from "../fixtures.ts";
import { duplicate, instance, ready, status } from "./helpers.ts";

const assigned = expect.stringMatching(/^cf_[0-9a-f]{64}$/);

test(
  "single launch assigns an ID, accepts an explicit ID and refuses either repeat without overwriting input",
  billable,
  async () => {
    const { at, result } = await ready();
    const receipt = {
      workflow_id: result.id,
      version_id: result.version_id,
      status: "queued",
    };
    const empty = await workflows.createInstance(at);
    expect(empty).toEqual({ ...receipt, id: assigned });
    const first = await status(instance(at, empty.id), "complete");
    expect(first).not.toHaveProperty("params");
    expect(first.output).toEqual({ id: empty.id, label: "first" });
    for (const params of ['{"test":true}', "plain text"]) {
      const one = await workflows.createInstance({ ...at, params });
      const read = await status(instance(at, one.id), "complete");
      expect(read.params).toBe(params);
      expect(read.output).toMatchObject({ data: params });
    }
    const id = instance(at, "_A-" + "9".repeat(97));
    const params = { value: ["native", 0, true, null, { a: 1 }] };
    const options = {
      location_hint: "weur" as const,
      instance_retention: {
        success_retention: "1 hour",
        error_retention: 7200000,
      },
    };
    const input = { ...id, params, ...options };
    const created = await workflows.createInstance(input);
    expect(created).toEqual({ ...receipt, id: id.instance_id });
    await duplicate(workflows.createInstance(input));
    await duplicate(
      workflows.createInstance({ ...id, params: { value: "changed" } }),
    );
    const detail = await status(id, "complete");
    expect(detail).toMatchObject({
      params,
      versionId: result.version_id,
      trigger: { source: "api" },
      output: { id: id.instance_id, label: "first", data: params },
      success: true,
      queued: timestamp,
      start: timestamp,
      end: timestamp,
      rollback: null,
      error: null,
      step_count: 1,
    });
    expect(detail).not.toHaveProperty("version_id");
    expect(detail).not.toHaveProperty("schedule");
    const list = await until(
      () => workflows.listInstances(at),
      (p) =>
        p.result.length === 4 && p.result.every((i) => i.status === "complete"),
    );
    expectLeftOut({ created, detail, list }, options);
    const summary = await until(
      () => workflows.getWorkflow(at),
      (w) => w.instances.complete === 4,
    );
    expect(summary.triggered_on).toEqual(timestamp);
    const searched = await workflows.listWorkflows({
      ...account,
      search: at.workflow_name,
    });
    expect(searched.result).toEqual([summary]);
  },
);

test(
  "batch launch skips existing IDs and preserves native, encoded and plain string payloads",
  billable,
  async () => {
    const { at, result } = await ready({ concurrency: { limit: 2 } });
    const body = [
      {
        instance_id: "object",
        params: { a: ["hello", false] },
        location_hint: "weur" as const,
      },
      { instance_id: "encoded", params: JSON.stringify({ a: 1 }) },
      { instance_id: "text", params: "not-json" },
      { instance_id: "list", params: [1, 2] },
      { instance_id: "number", params: 2 },
      { instance_id: "boolean", params: false },
      {},
    ];
    const batch = await workflows.createInstances({ ...at, body });
    expect(batch).toHaveLength(body.length);
    expect(batch).toEqual(
      expect.arrayContaining(
        body.map(({ instance_id }) => ({
          id: instance_id ?? assigned,
          status: "queued",
          workflow_id: result.id,
          version_id: result.version_id,
        })),
      ),
    );
    const repeat = body.slice(0, -1);
    expect(await workflows.createInstances({ ...at, body: repeat })).toEqual(
      [],
    );
    const more = await workflows.createInstances({
      ...at,
      body: [
        { instance_id: "text", params: "changed" },
        { instance_id: "new" },
      ],
    });
    expect(more.map((i) => i.id)).toEqual(["new"]);
    for (const { instance_id, params } of repeat) {
      const read = await status(instance(at, instance_id!), "complete");
      expect(read.params, instance_id).toEqual(params);
      expect(read.output).toEqual({
        label: "first",
        id: instance_id,
        data: params,
      });
    }
    const omitted = await status(
      instance(at, batch.find((r) => r.id.startsWith("cf_"))!.id),
      "complete",
    );
    expect(omitted).not.toHaveProperty("params");
    expect(omitted.output).not.toHaveProperty("data");
  },
);

test(
  "a repeated ID within one batch starts one execution",
  billable,
  async () => {
    const { at } = await ready();
    const body = [
      { instance_id: "same", params: "first" },
      { instance_id: "same", params: "second" },
    ];
    const created = await workflows.createInstances({ ...at, body });
    expect(created.map((r) => r.id)).toEqual(["same"]);
    expect((await status(instance(at, "same"), "complete")).params).toEqual(
      "first",
    );
    expect((await workflows.listInstances(at)).result.map((i) => i.id)).toEqual(
      ["same"],
    );
  },
);
