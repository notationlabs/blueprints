import { beforeAll, expect, test } from "vitest";
import { functions, lambda, roles, waitReady } from "../helpers.ts";
import { repository } from "./image.ts";

// The afterAll hooks run last registered first: the functions are deleted,
// then the repository, then the roles.
const role = roles();
const repo = repository();
const createFunction = functions();
let Role: string;

beforeAll(async () => {
  Role = await role("image-snapstart");
});

// An Image function's input: the helper's Runtime and Handler are for a Zip
// function, and are left out.
const image = () => ({
  PackageType: "Image" as const,
  Code: { ImageUri: repo.imageUri },
  Runtime: undefined,
  Handler: undefined,
});

const OFF = { ApplyOn: "None", OptimizationStatus: "Off" };
const ON = { ApplyOn: "PublishedVersions", OptimizationStatus: "Off" };

async function listed(FunctionName: string) {
  let Marker: string | undefined;
  do {
    const page = await lambda.listFunctions({ Marker });
    const entry = page.Functions?.find((f) => f.FunctionName === FunctionName);
    if (entry) return entry;
    Marker = page.NextMarker;
  } while (Marker);
  throw new Error(`ListFunctions has no ${FunctionName}`);
}

test("every read of an Image function answers SnapStart ApplyOn None and OptimizationStatus Off: CreateFunction's answer, GetFunction, GetFunctionConfiguration and ListFunctions", async () => {
  const created = await createFunction("image-snapstart", Role, image());
  const FunctionName = created.FunctionName!;
  expect(created.PackageType).toBe("Image");
  expect(created.State).toBe("Pending");
  expect(created.SnapStart).toEqual(OFF);
  await waitReady(FunctionName);
  const { Configuration } = await lambda.getFunction({ FunctionName });
  expect(Configuration!.State).toBe("Active");
  expect(Configuration!.SnapStart).toEqual(OFF);
  expect(
    (await lambda.getFunctionConfiguration({ FunctionName })).SnapStart,
  ).toEqual(OFF);
  expect((await listed(FunctionName)).SnapStart).toEqual(OFF);
});

test("an Image function accepts SnapStart ApplyOn PublishedVersions from CreateFunction and UpdateFunctionConfiguration, and reads it back with OptimizationStatus Off", async () => {
  const SnapStart = { ApplyOn: "PublishedVersions" } as const;
  const created = await createFunction("image-snapstart-on", Role, {
    ...image(),
    SnapStart,
  });
  expect(created.SnapStart).toEqual(ON);
  const active = await waitReady(created.FunctionName!);
  expect(active.SnapStart).toEqual(ON);

  const plain = await createFunction("image-snapstart-update", Role, image());
  const FunctionName = plain.FunctionName!;
  await waitReady(FunctionName);
  const updated = await lambda.updateFunctionConfiguration({
    FunctionName,
    SnapStart,
  });
  expect(updated.SnapStart).toEqual(ON);
  expect((await waitReady(FunctionName)).SnapStart).toEqual(ON);
});
