import { setTimeout as sleep } from "node:timers/promises";
import { stateMachineArn as arn } from "../../../blueprints/aws/sfn/index.ts";
import { account, client, name, region, resources, until } from "./helpers.ts";

export function distributed(
  child: object,
  settings: object = {},
  executionType = "STANDARD",
) {
  return {
    Type: "Map",
    Label: "Orders",
    ItemProcessor: {
      ProcessorConfig: { Mode: "DISTRIBUTED", ExecutionType: executionType },
      StartAt: "Run",
      States: { Run: child },
    },
    ...settings,
    End: true,
  };
}

export function maps() {
  const { role, create, start } = resources();
  return async function launch(definition: string, input = "[1,2,3,4]") {
    const n = name();
    const stateMachineArn = arn({ region, name: n, account: await account() });
    const roleArn = await role([
      {
        Effect: "Allow",
        Action: "states:StartExecution",
        Resource: stateMachineArn,
      },
      {
        Effect: "Allow",
        Action: [
          "states:DescribeExecution",
          "states:StopExecution",
          "states:RedriveExecution",
        ],
        Resource:
          stateMachineArn.replace(":stateMachine:", ":execution:") + "/*",
      },
    ]);
    await create({ roleArn, name: n, definition });
    // Give Step Functions time to see the new role and its inline policy.
    await sleep(10000);
    const { executionArn } = await start({ stateMachineArn, input });
    const list = () => client.listMapRuns({ executionArn });
    const first = await until(list, (x) => x.mapRuns.length > 0);
    const { mapRunArn } = first.mapRuns[0];
    const read = () => client.describeMapRun({ mapRunArn });
    return { stateMachineArn, executionArn, mapRunArn, roleArn, list, read };
  };
}
