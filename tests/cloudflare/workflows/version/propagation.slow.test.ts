import { expect, test } from "vitest";
import { workflows } from "../helpers.ts";
import { create, timestamp, until } from "../fixtures.ts";

test("the DAG and graph become available after version creation", async () => {
  const { at, result } = await create();
  const key = { ...at, version_id: result.version_id };
  const common = {
    id: result.version_id,
    workflow_id: result.id,
    class_name: "Echo",
    created_on: timestamp,
    modified_on: timestamp,
  };
  const [early, dag, graph] = await Promise.all([
    workflows.getVersion(key),
    workflows.getVersionDag(key),
    workflows.getVersionGraph(key),
  ]);
  expect(early).toMatchObject({ ...common, has_dag: false });
  expect(dag).toEqual({ ...common, dag: null });
  expect(graph).toEqual({ ...common, graph: null });
  const ready = await until(
    () => workflows.getVersion(key),
    (v) => v.has_dag,
  );
  expect(ready.created_on).toBe(early.created_on);
  expect(Date.parse(ready.modified_on)).toBeGreaterThan(
    Date.parse(early.modified_on),
  );
  const later = await workflows.getVersionGraph(key);
  expect(later).toMatchObject({
    ...common,
    graph: {
      version: 1,
      workflow: {
        class_name: "Echo",
        functions: {},
        nodes: expect.arrayContaining([
          expect.objectContaining({
            type: "step_do",
            name: "echo",
            config: expect.objectContaining({
              retries: expect.any(Object),
              timeout: expect.any(Number),
            }),
            nodes: [],
          }),
        ]),
      },
    },
  });
  expect(await workflows.getVersionDag(key)).toEqual({
    ...common,
    dag: later.graph,
  });
  expect((await workflows.listVersions(at)).result[0].has_dag).toBe(true);
});
