import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/sfn/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  aliasGone,
  badToken,
  client,
  execution,
  fail,
  failure,
  invalid,
  missing,
  name,
  resources,
  route,
  until,
  wait,
} from "../helpers.ts";

const { role, machine, start, update, alias } = resources();

test(
  "A running name deduplicates identical input across qualifiers and retains the original trace and version",
  { tags: ["cost"] },
  async () => {
    const roleArn = await role();
    const { stateMachineArn, stateMachineVersionArn, creationDate } =
      await machine(roleArn, { publish: true, definition: wait });
    const { stateMachineAliasArn } = await alias({
      name: "live",
      routingConfiguration: [route(stateMachineVersionArn!)],
    });
    const request = {
      stateMachineArn: stateMachineAliasArn,
      name: name(),
      input: '{"x":1}',
      traceHeader: "Root=1-65a12345-1234567890ab1234567890ab;Sampled=0",
    };
    const { executionArn, startDate } = await start(request);
    const id = { executionArn };
    expect(executionArn).toBe(
      stateMachineArn.replace(":stateMachine:", ":execution:") +
        ":" +
        request.name,
    );
    const active = await execution(executionArn, "RUNNING");
    const binding = {
      ...request,
      ...id,
      stateMachineArn,
      stateMachineAliasArn,
      stateMachineVersionArn,
      startDate,
    };
    expect(active).toMatchObject({
      ...binding,
      inputDetails: { included: true },
      redriveCount: 0,
      redriveStatus: "NOT_REDRIVABLE",
      redriveStatusReason: "Execution is RUNNING and cannot be redriven",
    });
    for (const key of [
      "stopDate",
      "output",
      "outputDetails",
      "error",
      "cause",
      "redriveDate",
      "mapRunArn",
    ])
      expect(active).not.toHaveProperty(key);
    for (const override of [
      {},
      { traceHeader: "different" },
      { stateMachineArn: stateMachineVersionArn! },
      { stateMachineArn },
    ]) {
      expect(await start({ ...request, ...override })).toMatchObject({
        ...id,
        startDate,
      });
    }
    const conflict = {
      code: "ExecutionAlreadyExists",
      status: 400,
      message: "Execution Already Exists: '{arn}'",
    };
    expectError(
      await failure(start({ ...request, input: request.input + " " })),
      AwsAlreadyExistsError,
      conflict,
    );
    expect(await client.describeExecution(id)).toMatchObject(binding);
    const snapshot = {
      stateMachineArn,
      name: stateMachineArn.split(":").at(-1),
      roleArn,
      definition: wait,
      updateDate: creationDate,
      loggingConfiguration: { level: "OFF", includeExecutionData: false },
      tracingConfiguration: { enabled: false },
      encryptionConfiguration: { type: "AWS_OWNED_KEY" },
    };
    const before = await client.describeStateMachineForExecution(id);
    expect(before).toMatchObject(snapshot);
    expect(before).not.toHaveProperty("revisionId");
    const readStart = async () =>
      (await client.getExecutionHistory(id)).events[0];
    const first = await readStart();
    expect(first).toMatchObject({
      type: "ExecutionStarted",
      timestamp: startDate,
      id: 1,
      previousEventId: 0,
      executionStartedEventDetails: {
        roleArn,
        input: request.input,
        stateMachineVersionArn,
        stateMachineAliasArn,
      },
    });
    const nextRole = await role();
    const { stateMachineVersionArn: next } = await update({
      stateMachineArn,
      definition: fail,
      roleArn: nextRole,
      publish: true,
    });
    await client.updateStateMachineAlias({
      stateMachineAliasArn,
      routingConfiguration: [route(next!)],
    });
    await until(
      () => client.describeStateMachineAlias({ stateMachineAliasArn }),
      (x) => x.routingConfiguration[0].stateMachineVersionArn === next,
    );
    expect(await client.describeStateMachineForExecution(id)).toMatchObject(
      snapshot,
    );
    expect(
      await client.describeStateMachineForExecution({
        ...id,
        includedData: "METADATA_ONLY",
      }),
    ).toMatchObject({ ...snapshot, definition: "{}" });
    const after = await start({ stateMachineArn: stateMachineAliasArn });
    expect(await execution(after.executionArn, "FAILED")).toMatchObject({
      stateMachineAliasArn,
      stateMachineVersionArn: next,
      stateMachineArn,
      error: "TestError",
      cause: "Test failure",
    });
    expect(await client.describeExecution(id)).toMatchObject({
      ...binding,
      status: "RUNNING",
    });
    const changed = await until(
      readStart,
      (event) => event.executionStartedEventDetails?.roleArn === nextRole,
    );
    expect(changed).toMatchObject({
      ...first,
      executionStartedEventDetails: {
        ...first.executionStartedEventDetails,
        roleArn: nextRole,
      },
    });
    await client.stopExecution(id);
    await execution(executionArn, "ABORTED");
    expectError(await failure(start(request)), AwsAlreadyExistsError, conflict);
  },
);

test(
  "Default input and generated name survive completion, while metadata and history flags suppress data",
  { tags: ["cost"] },
  async () => {
    const roleArn = await role();
    const { stateMachineArn } = await machine(roleArn);
    const { executionArn, startDate } = await start({ stateMachineArn });
    const id = { executionArn };
    const done = await execution(executionArn, "SUCCEEDED");
    expect(done).toMatchObject({
      ...id,
      stateMachineArn,
      startDate,
      stopDate: expect.any(Date),
      input: "{}",
      output: "{}",
      inputDetails: { included: true },
      outputDetails: { included: true },
      redriveStatus: "NOT_REDRIVABLE",
      redriveCount: 0,
    });
    expect(done.name).toMatch(
      /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/,
    );
    expect(executionArn.endsWith(":" + done.name)).toBe(true);
    for (const key of [
      "error",
      "cause",
      "stateMachineVersionArn",
      "stateMachineAliasArn",
      "traceHeader",
    ])
      expect(done).not.toHaveProperty(key);
    const meta = await client.describeExecution({
      ...id,
      includedData: "METADATA_ONLY",
    });
    expect(meta).toMatchObject({
      ...id,
      stateMachineArn,
      status: "SUCCEEDED",
      startDate,
      stopDate: done.stopDate,
    });
    for (const key of ["input", "inputDetails", "output", "outputDetails"])
      expect(meta).not.toHaveProperty(key);
    expect(await client.stopExecution({ ...id, error: "late" })).toMatchObject({
      stopDate: done.stopDate,
    });
    expect(await client.describeExecution(id)).toMatchObject({
      status: "SUCCEEDED",
      output: "{}",
    });
    expectError(
      await failure(client.redriveExecution(id)),
      AwsPreconditionError,
      { code: "ExecutionNotRedrivable", status: 400 },
    );
    const { events } = await client.getExecutionHistory(id);
    expect(events.map((e) => e.type)).toEqual([
      "ExecutionStarted",
      "PassStateEntered",
      "PassStateExited",
      "ExecutionSucceeded",
    ]);
    expect(events.map((e) => e.id)).toEqual([1, 2, 3, 4]);
    expect(events[0]).toMatchObject({
      timestamp: startDate,
      previousEventId: 0,
      executionStartedEventDetails: {
        input: "{}",
        inputDetails: { truncated: false },
        roleArn,
      },
    });
    expect(events[1].stateEnteredEventDetails).toMatchObject({
      input: "{}",
      name: "Work",
    });
    expect(events[2].stateExitedEventDetails).toMatchObject({
      output: "{}",
      name: "Work",
    });
    expect(events[3].executionSucceededEventDetails).toMatchObject({
      output: "{}",
      outputDetails: { truncated: false },
    });
    const stripped = await client.getExecutionHistory({
      ...id,
      includeExecutionData: false,
    });
    expect(stripped.events.map((x) => x.type)).toEqual(
      events.map((x) => x.type),
    );
    expect(stripped.events[0].executionStartedEventDetails).toMatchObject({
      roleArn,
    });
    for (const event of stripped.events) {
      expect(JSON.stringify(event)).not.toMatch(
        /"(input|output|inputDetails|outputDetails)":/,
      );
    }
    const params = { ...id, reverseOrder: true, maxResults: 2 };
    const page = await client.getExecutionHistory(params);
    expect(page.events.map((x) => x.id)).toEqual([4, 3]);
    expect(page.nextToken).toEqual(expect.any(String));
    const end = await client.getExecutionHistory({
      ...params,
      nextToken: page.nextToken,
    });
    expect(end.events.map((x) => x.id)).toEqual([2, 1]);
    expect(end).not.toHaveProperty("nextToken");
    await invalid(
      client.getExecutionHistory({ ...id, nextToken: "invalid" }),
      "InvalidToken",
      "Invalid Token",
    );
    for (const maxResults of [-1, 1001])
      await invalid(
        client.getExecutionHistory({ ...id, maxResults }),
        "ValidationException",
      );
  },
);

test(
  "Stop preserves the first error, and redrive reopens the same attempt history and clears terminal data",
  { tags: ["cost"] },
  async () => {
    const { stateMachineArn } = await machine(await role(), {
      definition: wait,
    });
    const { executionArn, startDate } = await start({
      stateMachineArn,
      input: "[1,2]",
    });
    const id = { executionArn };
    await execution(executionArn, "RUNNING");
    expectError(
      await failure(client.redriveExecution(id)),
      AwsPreconditionError,
      {
        code: "ExecutionNotRedrivable",
        status: 400,
        message:
          "Execution {arn} invalid for redrive as: Execution is RUNNING and cannot be redriven",
      },
    );
    const reason = { error: "Stopped", cause: "worker requested cancellation" };
    const { stopDate } = await client.stopExecution({ ...id, ...reason });
    expect(stopDate).toBeInstanceOf(Date);
    expect(
      await client.stopExecution({ ...id, error: "later", cause: "ignored" }),
    ).toMatchObject({ stopDate });
    const aborted = await execution(executionArn, "ABORTED");
    expect(aborted).toMatchObject({
      ...id,
      ...reason,
      startDate,
      stopDate,
      redriveStatus: "REDRIVABLE",
      redriveCount: 0,
    });
    expect(aborted).not.toHaveProperty("redriveStatusReason");
    const request = { ...id, clientToken: name() };
    const { redriveDate } = await client.redriveExecution(request);
    expect(redriveDate).toBeInstanceOf(Date);
    expect((await client.redriveExecution(request)).redriveDate).toEqual(
      redriveDate,
    );
    const live = await execution(executionArn, "RUNNING");
    expect(live).toMatchObject({
      ...id,
      startDate,
      stateMachineArn,
      input: "[1,2]",
      redriveDate,
      redriveCount: 1,
    });
    for (const key of ["stopDate", "error", "cause"])
      expect(live).not.toHaveProperty(key);
    await client.stopExecution(id);
    const stopped = await execution(executionArn, "ABORTED");
    expect(stopped).not.toHaveProperty("error");
    expect(stopped).not.toHaveProperty("cause");
    const { events } = await client.getExecutionHistory(id);
    const initial = events.find((event) => event.type === "ExecutionAborted");
    expect(initial).toMatchObject({
      timestamp: stopDate,
      executionAbortedEventDetails: reason,
    });
    expect(events.filter((e) => e.type === "ExecutionRedriven")).toMatchObject([
      {
        previousEventId: initial!.id,
        timestamp: redriveDate,
        executionRedrivenEventDetails: { redriveCount: 1 },
      },
    ]);
  },
);

test(
  "Lists select the base machine, version or alias and paginate newest starts first",
  { tags: ["cost"] },
  async () => {
    const { stateMachineArn, stateMachineVersionArn } = await machine(
      await role(),
      { publish: true },
    );
    const { stateMachineAliasArn } = await alias({
      name: "prod",
      routingConfiguration: [route(stateMachineVersionArn!)],
    });
    const base = await start({ stateMachineArn });
    const direct = await start({ stateMachineArn: stateMachineVersionArn! });
    const indirect = await start({ stateMachineArn: stateMachineAliasArn });
    for (const { executionArn } of [base, direct, indirect])
      await execution(executionArn, "SUCCEEDED");
    const list = (stateMachineArn: string) =>
      client.listExecutions({
        stateMachineArn,
        maxResults: 0,
        statusFilter: "SUCCEEDED",
      });
    const { executions } = await until(
      () => list(stateMachineArn),
      (x) => x.executions.length === 3,
    );
    expect(executions.map((x) => x.executionArn)).toEqual([
      indirect.executionArn,
      direct.executionArn,
      base.executionArn,
    ]);
    for (const item of executions) {
      expect(item).toMatchObject({
        stateMachineArn,
        status: "SUCCEEDED",
        startDate: expect.any(Date),
        stopDate: expect.any(Date),
        redriveCount: 0,
      });
      for (const key of [
        "itemCount",
        "mapRunArn",
        "input",
        "output",
        "redriveDate",
      ])
        expect(item).not.toHaveProperty(key);
    }
    expect(executions[0]).toMatchObject({
      stateMachineVersionArn,
      stateMachineAliasArn,
    });
    expect(executions[1].stateMachineVersionArn).toBe(stateMachineVersionArn);
    expect(executions[1]).not.toHaveProperty("stateMachineAliasArn");
    expect(executions[2]).not.toHaveProperty("stateMachineVersionArn");
    expect((await list(stateMachineVersionArn!)).executions).toEqual(
      executions.slice(0, 2),
    );
    expect((await list(stateMachineAliasArn)).executions).toEqual(
      executions.slice(0, 1),
    );
    expect((await list(stateMachineArn + ":99")).executions).toEqual([]);
    expect(
      (await client.listExecutions({ stateMachineArn, statusFilter: "FAILED" }))
        .executions,
    ).toEqual([]);
    const params = { stateMachineArn, maxResults: 2 };
    const page = await client.listExecutions(params);
    expect(page.executions).toEqual(executions.slice(0, 2));
    expect(page.nextToken).toEqual(expect.any(String));
    const end = await client.listExecutions({
      ...params,
      nextToken: page.nextToken,
    });
    expect(end.executions).toEqual(executions.slice(2));
    expect(end).not.toHaveProperty("nextToken");
    await badToken(
      client.listExecutions({ stateMachineArn, nextToken: "invalid" }),
    );
    for (const maxResults of [-1, 1001])
      await invalid(
        client.listExecutions({ stateMachineArn, maxResults }),
        "ValidationException",
      );
    await invalid(
      client.listExecutions({
        stateMachineArn,
        statusFilter: "PENDING_REDRIVE",
      }),
      "ValidationException",
      "StatusFilter of PENDING_REDRIVE cannot be applied to ListExecutions call with StateMachine ARN",
    );
    for (const redriveFilter of ["REDRIVEN", "NOT_REDRIVEN"] as const)
      await invalid(
        client.listExecutions({ stateMachineArn, redriveFilter }),
        "ValidationException",
        "RedriveFilter cannot be applied to ListExecutions call with StateMachine ARN",
      );
    await client.deleteStateMachineAlias({ stateMachineAliasArn });
    await aliasGone(stateMachineAliasArn);
    await missing(
      start({ stateMachineArn: stateMachineAliasArn }),
      "StateMachineDoesNotExist",
    );
    expect(
      await client.describeExecution({ executionArn: indirect.executionArn }),
    ).toMatchObject({
      stateMachineAliasArn,
      stateMachineVersionArn,
      status: "SUCCEEDED",
    });
    expect((await list(stateMachineAliasArn)).executions).toEqual(
      executions.slice(0, 1),
    );
  },
);

test(
  "Workflow references identify the consuming state and history records assignments on the producing state",
  { tags: ["cost"] },
  async () => {
    const definition = JSON.stringify({
      StartAt: "Remember",
      States: {
        Remember: {
          Type: "Pass",
          Assign: { answer: 42 },
          Next: "Return",
        },
        Return: {
          Type: "Pass",
          Parameters: { "result.$": "$answer" },
          End: true,
        },
      },
    });
    const { stateMachineArn, stateMachineVersionArn } = await machine(
      await role(),
      {
        definition,
        publish: true,
      },
    );
    const { executionArn } = await start({ stateMachineArn });
    const id = { executionArn };
    const done = await execution(executionArn, "SUCCEEDED");
    expect(JSON.parse(done.output!)).toEqual({ result: 42 });
    for (const read of [
      await client.describeStateMachine({ stateMachineArn }),
      await client.describeStateMachine({
        stateMachineArn: stateMachineVersionArn!,
      }),
      await client.describeStateMachineForExecution(id),
    ]) {
      expect(read.variableReferences).toEqual({ Return: ["answer"] });
    }
    for (const read of [
      await client.describeStateMachine({
        stateMachineArn,
        includedData: "METADATA_ONLY",
      }),
      await client.describeStateMachineForExecution({
        ...id,
        includedData: "METADATA_ONLY",
      }),
    ]) {
      expect(read.definition).toBe("{}");
      expect(read).not.toHaveProperty("variableReferences");
    }
    const remember = async (includeExecutionData: boolean) => {
      const { events } = await client.getExecutionHistory({
        ...id,
        includeExecutionData,
      });
      return events.find(
        (event) => event.stateExitedEventDetails?.name === "Remember",
      )!.stateExitedEventDetails!;
    };
    expect(await remember(true)).toMatchObject({
      assignedVariables: { answer: "42" },
      assignedVariablesDetails: { truncated: false },
    });
    const stripped = await remember(false);
    expect(stripped.name).toBe("Remember");
    expect(stripped).not.toHaveProperty("assignedVariables");
    expect(stripped).not.toHaveProperty("assignedVariablesDetails");
  },
);
