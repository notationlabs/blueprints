import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import { client, execution, fail, name, resources, until } from "../helpers.ts";

const { role, machine, start } = resources();

test(
  "Reusing the last token after the documented 15 minutes still returns the original redrive",
  { tags: ["cost"], timeout: 1_140_000 },
  async () => {
    const { stateMachineArn } = await machine(await role(), {
      definition: fail,
    });
    const { executionArn } = await start({ stateMachineArn });
    await execution(executionArn, "FAILED");
    const request = { executionArn, clientToken: name() };
    const read = () => client.describeExecution({ executionArn });
    const first = await client.redriveExecution(request);
    await until(read, (x) => x.status === "FAILED" && x.redriveCount === 1);
    expect((await client.redriveExecution(request)).redriveDate).toEqual(
      first.redriveDate,
    );

    await sleep(16 * 60_000);
    const repeated = await client.redriveExecution(request);
    expect(repeated.redriveDate).toEqual(first.redriveDate);
    expect(await read()).toMatchObject({
      status: "FAILED",
      redriveDate: first.redriveDate,
      redriveCount: 1,
    });
    const second = await client.redriveExecution({
      executionArn,
      clientToken: name(),
    });
    expect(
      second.redriveDate!.getTime() - first.redriveDate!.getTime(),
    ).toBeGreaterThan(15 * 60_000);
    const after = await until(
      read,
      (x) => x.status === "FAILED" && x.redriveCount === 2,
    );
    expect(after.redriveDate).toEqual(second.redriveDate);
  },
);
