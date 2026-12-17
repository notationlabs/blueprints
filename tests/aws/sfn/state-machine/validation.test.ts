import { expect, test } from "vitest";
import { client, definition, invalid, pass, required } from "../helpers.ts";

test("Validation reports ASL errors as diagnostics and distinguishes optional warnings and truncation", async () => {
  const validate = (definition: string) =>
    client.validateStateMachineDefinition({ definition });
  expect(await validate(pass)).toMatchObject({
    result: "OK",
    diagnostics: [],
    truncated: false,
  });
  const bad = await validate("{}");
  expect(bad.result).toBe("FAIL");
  expect(bad.diagnostics).toContainEqual(
    expect.objectContaining({
      severity: "ERROR",
      code: expect.any(String),
      message: expect.any(String),
    }),
  );
  const warning = definition({
    Type: "Fail",
    Error: "$.error",
    Cause: "$.cause",
  });
  expect(await validate(warning)).toMatchObject({
    result: "OK",
    diagnostics: [],
  });
  const warnings = await client.validateStateMachineDefinition({
    definition: warning,
    severity: "WARNING",
  });
  expect(warnings).toMatchObject({ result: "OK", truncated: false });
  expect(warnings.diagnostics.length).toBeGreaterThan(1);
  const page = await client.validateStateMachineDefinition({
    definition: warning,
    severity: "WARNING",
    maxResults: 1,
  });
  expect(page).toMatchObject({
    result: "OK",
    diagnostics: [{ severity: "WARNING", location: expect.any(String) }],
    truncated: true,
  });
  await required(
    client.validateStateMachineDefinition({} as never),
    "definition",
  );
  for (const maxResults of [-1, 101])
    await invalid(
      client.validateStateMachineDefinition({ definition: pass, maxResults }),
      "ValidationException",
    );
});

test(
  "TestState accepts a single state or a selected state and returns the data processing steps on request",
  { tags: ["cost"] },
  async () => {
    const input = '{"order":{"total":2}}';
    const state = { Type: "Pass", InputPath: "$.order", Next: "Done" };
    const direct = await client.testState({
      definition: JSON.stringify(state),
      input,
    });
    expect(direct).toMatchObject({
      status: "SUCCEEDED",
      output: '{"total":2}',
      nextState: "Done",
    });
    expect(direct).not.toHaveProperty("inspectionData");
    const whole = JSON.stringify({
      StartAt: "Read",
      States: { Read: state, Done: { Type: "Succeed" } },
    });
    const inspected = await client.testState({
      definition: whole,
      input,
      stateName: "Read",
      inspectionLevel: "DEBUG",
    });
    expect(inspected).toMatchObject({
      status: "SUCCEEDED",
      nextState: "Done",
      output: direct.output,
      inspectionData: { input, afterInputPath: direct.output },
    });
    const failed = await client.testState({
      definition: JSON.stringify({
        Type: "Fail",
        Error: "BadInput",
        Cause: "missing",
      }),
    });
    expect(failed).toMatchObject({
      status: "FAILED",
      error: "BadInput",
      cause: "missing",
    });
    expect(failed).not.toHaveProperty("output");
    await invalid(client.testState({ definition: "{}" }), "InvalidDefinition");
    await invalid(
      client.testState({
        definition: JSON.stringify(state),
        input: "not JSON",
      }),
      "InvalidExecutionInput",
    );
    await required(client.testState({} as never), "definition");
  },
);

test(
  "A mock supplies a task result or exercises its retrier and catcher without invoking the integration",
  { tags: ["cost"] },
  async () => {
    const task = {
      Type: "Task",
      Resource: "arn:aws:states:::lambda:invoke",
      Parameters: { FunctionName: "unused" },
      Retry: [{ ErrorEquals: ["Busy"], MaxAttempts: 1 }],
      Catch: [{ ErrorEquals: ["States.ALL"], Next: "Recover" }],
      End: true,
    };
    const definition = JSON.stringify(task);
    const input = '{"attempt":1}';
    const result = '{"Payload":"ready"}';
    const mocked = await client.testState({
      definition,
      input,
      mock: { result, fieldValidationMode: "NONE" },
    });
    expect(mocked).toMatchObject({ status: "SUCCEEDED", output: result });
    const errorOutput = { error: "Busy", cause: "retry" };
    const request = {
      definition,
      input,
      inspectionLevel: "DEBUG" as const,
      mock: { errorOutput },
    };
    const retry = await client.testState(request);
    expect(retry).toMatchObject({
      status: "RETRIABLE",
      inspectionData: { errorDetails: { retryIndex: 0 } },
    });
    const caught = await client.testState({
      ...request,
      stateConfiguration: { retrierRetryCount: 1 },
    });
    expect(caught).toMatchObject({
      status: "CAUGHT_ERROR",
      nextState: "Recover",
      inspectionData: { errorDetails: { catchIndex: 0 } },
    });
  },
);

test(
  "TestState requires a mock for Parallel and only accepts a context with a mock",
  { tags: ["cost"] },
  async () => {
    const parallel = JSON.stringify({
      Type: "Parallel",
      Branches: [JSON.parse(pass)],
      End: true,
    });
    const result = '[{"ok":true}]';
    const mocked = await client.testState({
      definition: parallel,
      mock: { result },
      context: "{}",
      inspectionLevel: "TRACE",
      input: '{"ok":false}',
    });
    expect(mocked).toMatchObject({
      status: "SUCCEEDED",
      output: result,
      inspectionData: { input: '{"ok":false}' },
    });
    const state = JSON.stringify({ Type: "Pass", End: true });
    await invalid(
      client.testState({ definition: parallel }),
      "InvalidDefinition",
    );
    await invalid(
      client.testState({ definition: state, mock: { result } }),
      "ValidationException",
    );
    await invalid(
      client.testState({ definition: state, context: "{}" }),
      "ValidationException",
    );
  },
);
