import { expect, test } from "vitest";
import { create, program, until } from "../fixtures.ts";
import { account, workflows } from "../helpers.ts";
import { expectLeftOut } from "../../../helpers.ts";

test("the graph describes configured steps, sleep durations and event waits before any instance runs", async () => {
  const code = program(`
    const n=await step.do("start",{
      retries:{limit:2,delay:"2 seconds",backoff:"constant"},
      timeout:"2 minutes",
    },async()=>event.payload.value);
    await step.sleep("nap","5 seconds");
    const signal=await step.waitForEvent("continue",{type:"approved",timeout:"2 minutes"});
    return {n,approved:signal.payload};
  `);
  const { at, result } = await create({}, code);
  const key = { ...at, version_id: result.version_id };
  const { graph } = await until(
    () => workflows.getVersionGraph(key),
    (v) => v.graph !== null,
  );
  const nodes = graph!.workflow.nodes;
  expect(nodes).toMatchObject([
    {
      type: "step_do",
      name: "start",
      config: {
        retries: { limit: 2, delay: "2 seconds", backoff: "constant" },
        timeout: "2 minutes",
      },
    },
    { type: "step_sleep", name: "nap", duration: "5 seconds" },
    {
      type: "step_wait_for_event",
      name: "continue",
      options: { event_type: "approved", timeout: "2 minutes" },
    },
  ]);
  const dag = await workflows.getVersionDag(key);
  expect(dag.dag).toEqual(graph);
  const detail = await until(
    () => workflows.getVersion(key),
    (v) => v.has_dag,
  );
  const list = await workflows.listVersions(at);
  expect(list.result).toEqual([detail]);
  const parsed = await workflows.getVersionGraph(key);
  expect(parsed.graph).toEqual(graph);
  expectLeftOut(
    { dag, detail, list, parsed },
    { ...account, workflow_name: at.workflow_name },
  );
  expect((await workflows.listInstances(at)).result).toEqual([]);
});

test("a conditional branch preserves an unconditional else arm", async () => {
  const code = program(`
    if (event.payload.value) {
      await step.do("true", async()=>1);
    } else {
      await step.do("false", async()=>0);
    }
  `);
  const { at, result } = await create({}, code);
  const key = { ...at, version_id: result.version_id };
  const read = await until(
    () => workflows.getVersionGraph(key),
    (v) => v.graph !== null,
  );
  const node = read.graph!.workflow.nodes[0];
  expect(node).toMatchObject({
    type: "if",
    branches: [
      { condition: expect.any(String), nodes: [{ name: "true" }] },
      { condition: null, nodes: [{ name: "false" }] },
    ],
  });
  expect((await workflows.getVersionDag(key)).dag).toEqual(read.graph);
});

test("the graph reports exception blocks and unresolved wait, runner and dynamic step settings", async () => {
  // Inspect the static graph only. The fixture has no schedule and never runs.
  const code = program(`
    try {
      await step.do("try",async()=>1);
    } catch {
      await step.do("catch",async()=>2);
    }
    try {
      await step.do("second",async()=>3);
    } finally {
      await step.do("finally",async()=>4);
    }
    try {} catch {} finally {
      await step.do("cleanup",async()=>5);
    }
    await step.waitForEvent("unresolved", event.payload.wait);
    await step.runner("build", event.payload.runner);
    await step.runner("cached", {
      image:"alpine", command:"echo hello", cache:true, env:{ EXAMPLE:"hidden" }
    });
    await step.dynamic("child", event.payload.dynamic);
  `);
  const { at, result } = await create({}, code);
  const key = { ...at, version_id: result.version_id };
  const { graph } = await until(
    () => workflows.getVersionGraph(key),
    (v) => v.graph !== null,
  );
  expect(graph!.workflow.nodes).toMatchObject([
    {
      type: "try",
      try_block: { nodes: [{ name: "try" }] },
      catch_block: { nodes: [{ name: "catch" }] },
      finally_block: null,
    },
    {
      type: "try",
      try_block: { nodes: [{ name: "second" }] },
      catch_block: { nodes: [{ name: "finally" }] },
      finally_block: null,
    },
    {
      type: "try",
      try_block: null,
      catch_block: null,
      finally_block: { nodes: [{ name: "cleanup" }] },
    },
    { type: "step_wait_for_event", name: "unresolved", options: null },
    {
      type: "step_runner",
      name: "build",
      options: {
        image: null,
        instance_size: null,
        command: null,
        outputs: [],
        allow_failure: null,
        cache: null,
      },
    },
    {
      type: "step_runner",
      name: "cached",
      options: {
        image: "alpine",
        command: "echo hello",
        cache: { mode: "manual", key: null },
      },
    },
    {
      type: "step_dynamic",
      name: "child",
      entrypoint: null,
      isolation_key: null,
      nodes: [],
    },
  ]);
  const [first, second, third, , , cached] = graph!.workflow.nodes;
  for (const block of [
    first.try_block,
    first.catch_block,
    second.try_block,
    second.catch_block,
    third.finally_block,
  ]) {
    expect(block).not.toHaveProperty("type");
  }
  expect(cached.options).not.toHaveProperty("env");
  expect((await workflows.getVersionDag(key)).dag).toEqual(graph);
  expect((await workflows.listInstances(at)).result).toEqual([]);
});

test("the graph groups parallel calls, loop bodies and switch arms and orders outstanding steps", async () => {
  const code = program(`
    await step.sleepUntil("launch", new Date("2031-01-01T00:00:00Z"));
    await Promise.all([
      step.do("left", async () => 1),
      step.do("right", async () => 2),
    ]);
    for (const item of event.payload.items) {
      await step.do("item", async () => item);
      if (item.done) break;
    }
    switch (event.payload.region) {
      case "eu":
        await step.do("Europe", async () => "eu");
        break;
      default:
        await step.do("elsewhere", async () => "elsewhere");
    }
    const early = step.do("early", async () => 1);
    const late = step.do("late", async () => 2);
    await late;
    await early;
  `);
  const { at, result } = await create({}, code);
  const key = { ...at, version_id: result.version_id };
  const { graph } = await until(
    () => workflows.getVersionGraph(key),
    (v) => v.graph !== null,
  );
  expect(graph!.workflow.nodes).toMatchObject([
    { type: "step_sleep_until", name: "launch", timestamp: expect.any(String) },
    {
      type: "parallel",
      kind: "all",
      nodes: [
        { name: "left", starts: 1, resolves: 2 },
        { name: "right", starts: 1, resolves: 3 },
      ],
    },
    {
      type: "loop",
      nodes: [{ name: "item" }],
    },
    {
      type: "switch",
      discriminant: "event.payload.region",
      branches: [
        {
          condition: "eu",
          nodes: [{ name: "Europe" }, { type: "break", kind: "break" }],
        },
        { condition: null, nodes: [{ name: "elsewhere" }] },
      ],
    },
    {
      type: "parallel",
      kind: "all",
      nodes: [
        { name: "early", starts: 3, resolves: 5 },
        { name: "late", starts: 3, resolves: 4 },
      ],
    },
  ]);
  expect((await workflows.getVersionDag(key)).dag).toEqual(graph);
  expect((await workflows.listInstances(at)).result).toEqual([]);
});
