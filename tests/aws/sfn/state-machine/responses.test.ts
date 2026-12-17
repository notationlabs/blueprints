import { SFN } from "@aws-sdk/client-sfn";
import { expect, test } from "vitest";
import { fail, name, pass, region, resources } from "../helpers.ts";
import { captureBody } from "../wire.ts";

const { role, trackMachine } = resources();

test("Unpublished writes omit the version ARN from the JSON response", async () => {
  const sdk = new SFN({ region });
  const body = captureBody(sdk);
  try {
    const created = await sdk.createStateMachine({
      name: name(),
      roleArn: await role(),
      definition: pass,
    });
    const stateMachineArn = created.stateMachineArn!;
    trackMachine(stateMachineArn, created.stateMachineVersionArn);
    expect(body()).toMatchObject({ stateMachineArn });
    expect(body()).not.toHaveProperty("stateMachineVersionArn");
    await sdk.describeStateMachine({ stateMachineArn });
    expect(body()).not.toHaveProperty("revisionId");
    const changed = await sdk.updateStateMachine({
      stateMachineArn,
      definition: fail,
      publish: false,
    });
    trackMachine(stateMachineArn, changed.stateMachineVersionArn);
    expect(body()).toMatchObject({ revisionId: expect.any(String) });
    expect(body()).not.toHaveProperty("stateMachineVersionArn");
  } finally {
    sdk.destroy();
  }
});
