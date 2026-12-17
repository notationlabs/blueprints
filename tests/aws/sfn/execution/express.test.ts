import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/sfn/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  client,
  fail,
  failure,
  invalid,
  name,
  resources,
  route,
} from "../helpers.ts";

const { machine, role, start, alias } = resources();

test(
  "Asynchronous Express starts with the same name return distinct ARNs which Standard APIs reject",
  { tags: ["cost"] },
  async () => {
    const roleArn = await role();
    const { stateMachineArn } = await machine(roleArn, { type: "EXPRESS" });
    const input = { stateMachineArn, name: name() };
    const { executionArn } = await start(input);
    const duplicate = await start(input);
    expect(duplicate.executionArn).not.toBe(executionArn);
    for (const value of [executionArn, duplicate.executionArn]) {
      expect(
        value.startsWith(
          stateMachineArn.replace(":stateMachine:", ":express:") +
            ":" +
            input.name +
            ":",
        ),
      ).toBe(true);
    }
    const id = { executionArn };
    for (const call of [
      () => client.describeExecution(id),
      () => client.describeStateMachineForExecution(id),
      () => client.stopExecution(id),
      () => client.redriveExecution(id),
      () => client.getExecutionHistory(id),
      () => client.listMapRuns(id),
    ]) {
      await invalid(
        call(),
        "InvalidArn",
        "Invalid Arn: 'Resource type not valid in this context: express'",
      );
    }
    const unsupported = {
      code: "StateMachineTypeNotSupported",
      status: 400,
      message: "This operation is not supported by this type of state machine",
    };
    expectError(
      await failure(client.listExecutions({ stateMachineArn })),
      AwsPreconditionError,
      unsupported,
    );
    const standard = await machine(roleArn);
    expectError(
      await failure(
        client.startSyncExecution({
          stateMachineArn: standard.stateMachineArn,
        }),
      ),
      AwsPreconditionError,
      unsupported,
    );
  },
);

test(
  "Synchronous Express runs return billing, data and the requested qualifier in the response",
  { tags: ["cost"] },
  async () => {
    const parent = await machine(await role(), {
      type: "EXPRESS",
      publish: true,
    });
    const { stateMachineAliasArn } = await alias({
      name: "live",
      routingConfiguration: [route(parent.stateMachineVersionArn!)],
    });
    const input = '{"n":2}';
    const traceHeader = "Root=1-65a12345-1234567890ab1234567890ab;Sampled=0";
    const request = {
      stateMachineArn: parent.stateMachineArn,
      name: name(),
      input,
      traceHeader,
    };
    const result = await client.startSyncExecution(request);
    expect(result).toMatchObject({
      ...request,
      status: "SUCCEEDED",
      output: input,
      inputDetails: { included: true },
      outputDetails: { included: true },
      startDate: expect.any(Date),
      stopDate: expect.any(Date),
    });
    expect(result.stopDate!.getTime()).toBeGreaterThanOrEqual(
      result.startDate.getTime(),
    );
    expect(result.billingDetails!.billedDurationInMilliseconds).toBeGreaterThan(
      0,
    );
    expect(result.billingDetails!.billedMemoryUsedInMB).toBeGreaterThan(0);
    expect(result).not.toHaveProperty("error");
    expect(result).not.toHaveProperty("cause");
    const meta = await client.startSyncExecution({
      ...request,
      includedData: "METADATA_ONLY",
    });
    expect(meta.executionArn).not.toBe(result.executionArn);
    expect(meta).toMatchObject({
      status: "SUCCEEDED",
      name: request.name,
      billingDetails: expect.any(Object),
    });
    for (const key of ["input", "inputDetails", "output", "outputDetails"])
      expect(meta).not.toHaveProperty(key);
    for (const stateMachineArn of [
      parent.stateMachineVersionArn!,
      stateMachineAliasArn,
    ]) {
      const qualified = await client.startSyncExecution({ stateMachineArn });
      expect(qualified).toMatchObject({
        stateMachineArn,
        name: expect.any(String),
        status: "SUCCEEDED",
        input: "{}",
        output: "{}",
      });
      expect(
        qualified.executionArn.startsWith(
          parent.stateMachineArn.replace(":stateMachine:", ":express:") +
            ":" +
            qualified.name +
            ":",
        ),
      ).toBe(true);
    }
  },
);

test(
  "A failed synchronous execution resolves with an error and cause and no output",
  { tags: ["cost"] },
  async () => {
    const { stateMachineArn } = await machine(await role(), {
      type: "EXPRESS",
      definition: fail,
    });
    const result = await client.startSyncExecution({ stateMachineArn });
    expect(result).toMatchObject({
      stateMachineArn,
      status: "FAILED",
      error: "TestError",
      cause: "Test failure",
      input: "{}",
      outputDetails: { included: true },
      stopDate: expect.any(Date),
    });
    expect(result).not.toHaveProperty("output");
    expect(result).not.toHaveProperty("traceHeader");
    const meta = await client.startSyncExecution({
      stateMachineArn,
      includedData: "METADATA_ONLY",
    });
    expect(meta.status).toBe("FAILED");
    for (const key of [
      "input",
      "output",
      "inputDetails",
      "outputDetails",
      "error",
      "cause",
    ])
      expect(meta).not.toHaveProperty(key);
  },
);
