import { expect, test } from "vitest";
import { functions, lambda, roles, waitReady } from "../helpers.ts";

const role = roles();
const createFunction = functions();

test("TracingConfig is PassThrough by default, and UpdateFunctionConfiguration sets it to Active and back to PassThrough", async () => {
  const created = await createFunction("tracing", await role("tracing"));
  const FunctionName = created.FunctionName!;
  expect(created.TracingConfig).toEqual({ Mode: "PassThrough" });
  for (const Mode of ["Active", "PassThrough"] as const) {
    await waitReady(FunctionName);
    const updated = await lambda.updateFunctionConfiguration({
      FunctionName,
      TracingConfig: { Mode },
    });
    expect(updated.TracingConfig).toEqual({ Mode });
    expect(
      (await lambda.getFunction({ FunctionName })).Configuration!.TracingConfig,
    ).toEqual({ Mode });
  }
});
