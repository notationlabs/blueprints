import { expect, test } from "vitest";
import { client, iam, resources, roleGone, until } from "../helpers.ts";

const { role, machine, start } = resources();

test(
  "A Pass workflow retains its role ARN after IAM deletes the role",
  { tags: ["cost"] },
  async () => {
    const roleArn = await role();
    const { stateMachineArn } = await machine(roleArn);
    const id = { stateMachineArn };
    const RoleName = roleArn.split("/").at(-1)!;
    await iam.deleteRole({ RoleName });
    await roleGone(RoleName);
    expect(await client.describeStateMachine(id)).toMatchObject({
      roleArn,
      status: "ACTIVE",
    });
    const { executionArn } = await start(id);
    const done = await until(
      () => client.describeExecution({ executionArn }),
      (run) => run.status !== "RUNNING",
    );
    expect(done.status).toBe("SUCCEEDED");
    expect(
      await client.describeStateMachineForExecution({ executionArn }),
    ).toMatchObject({
      stateMachineArn,
      roleArn,
    });
  },
);
