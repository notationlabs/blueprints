import { expect } from "vitest";
import type { CreateFunctionInput } from "../../../../blueprints/aws/lambda/index.ts";
import {
  failure,
  HANDLER,
  lambda,
  name,
  nodeZip,
  RUNTIME,
  sdk,
} from "../helpers.ts";

/** Whether GetFunction finds the function. */
export async function exists(FunctionName: string): Promise<boolean> {
  try {
    await sdk.getFunction({ FunctionName });
    return true;
  } catch (error) {
    if ((error as { name?: string }).name === "ResourceNotFoundException") {
      return false;
    }
    throw error;
  }
}

/**
 * Sends a CreateFunction that must be refused, with a Node.js function's
 * values overridden by `input`, checks that no function was created, and
 * returns the error. `track` deletes the function after the file's tests in
 * case the call creates one.
 */
export async function refusedCreate(
  Role: string,
  input: Record<string, unknown>,
  track: (FunctionName: string) => void,
) {
  const FunctionName = name("refused");
  track(FunctionName);
  const error = await failure(
    lambda.createFunction({
      FunctionName,
      Role,
      Runtime: RUNTIME,
      Handler: HANDLER,
      Code: { ZipFile: nodeZip() },
      ...input,
    } as CreateFunctionInput),
  );
  expect(await exists(FunctionName)).toBe(false);
  return error;
}
