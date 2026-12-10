import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, functions, lambda, roles, waitReady } from "../helpers.ts";

const role = roles();
const createFunction = functions();
let rolePromise: Promise<string> | undefined;
const getRole = () => (rolePromise ??= role("list"));

// Every function of the account, paged with MaxItems. The account may have
// other functions; the tests only look for their own.
async function listAll(MaxItems?: number) {
  const pages: Awaited<ReturnType<typeof lambda.listFunctions>>[] = [];
  let Marker: string | undefined;
  do {
    const page = await lambda.listFunctions({ MaxItems, Marker });
    pages.push(page);
    Marker = page.NextMarker;
  } while (Marker);
  return pages;
}

test("ListFunctions with MaxItems 1 answers with one function a page and a NextMarker until the last page, and lists a function at once after CreateFunction", async () => {
  const Role = await getRole();
  const a = await createFunction("list", Role);
  const b = await createFunction("list", Role);

  const pages = await listAll(1);
  for (const page of pages)
    expect(page.Functions!.length).toBeLessThanOrEqual(1);
  for (const page of pages.slice(0, -1)) {
    expect(page.Functions).toHaveLength(1);
    expect(page.NextMarker).toBeTruthy();
  }
  expect(pages.at(-1)!.NextMarker).toBeUndefined();
  const names = pages.flatMap((page) =>
    page.Functions!.map((f) => f.FunctionName),
  );
  expect(names).toContain(a.FunctionName);
  expect(names).toContain(b.FunctionName);
  expect(pages.length).toBeGreaterThanOrEqual(2);
  // Each function appears once.
  expect(new Set(names).size).toBe(names.length);
});

test("an entry of ListFunctions is the function's configuration without State, StateReason, StateReasonCode, LastUpdateStatus and RuntimeVersionConfig", async () => {
  const created = await createFunction("list-entry", await getRole());
  const name = created.FunctionName!;
  const config = await waitReady(name);
  const entry = (await listAll())
    .flatMap((page) => page.Functions!)
    .find((f) => f.FunctionName === name)!;
  const { $metadata, ...expected } = config as typeof config & {
    $metadata?: unknown;
  };
  for (const key of [
    "State",
    "StateReason",
    "StateReasonCode",
    "LastUpdateStatus",
    "LastUpdateStatusReason",
    "LastUpdateStatusReasonCode",
    "RuntimeVersionConfig",
  ]) {
    delete (expected as Record<string, unknown>)[key];
  }
  expect(entry).toEqual(expected);
});

test("ListFunctions with MaxItems 0 or 10001 is refused with ValidationException 400", async () => {
  const entry = {
    kind: "invalid input",
    code: "ValidationException",
    status: 400,
    message:
      "1 validation error detected: Value '{value}' at 'maxItems' failed to satisfy constraint: {constraint}",
  };
  const zero = await failure(lambda.listFunctions({ MaxItems: 0 }));
  expect(zero.message).toBe(
    "1 validation error detected: Value '0' at 'maxItems' failed to satisfy constraint: Member must have value greater than or equal to 1",
  );
  const over = await failure(lambda.listFunctions({ MaxItems: 10001 }));
  expect(over.message).toBe(
    "1 validation error detected: Value '10001' at 'maxItems' failed to satisfy constraint: Member must have value less than or equal to 10000",
  );
  for (const error of [zero, over]) {
    expect(error.code).toBe("ValidationException");
    expect(error.status).toBe(400);
  }
  expectError(zero, AwsInvalidInputError, entry);
  expectError(over, AwsInvalidInputError, entry);
});

test("ListFunctions with a Marker that it didn't give is refused with InvalidParameterValueException 400 'Invalid marker value: {Marker}'", async () => {
  const error = await failure(lambda.listFunctions({ Marker: "garbage" }));
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message: "Invalid marker value: {Marker}",
  });
  expect(error.message).toBe("Invalid marker value: garbage");
});
