import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  lambda,
  name,
  nodeZip,
  region,
  roles,
  sdk,
  waitReady,
  zip,
} from "../helpers.ts";
import { accountId, cleanups } from "./helpers-resources.ts";

// Registered before `functions()`, so that the functions are deleted first.
const cleanup = cleanups();
const role = roles();
const createFunction = functions();

// Publishes `count` versions of a new layer, each a tiny zip, and deletes
// them after the file's tests. Returns the versions' ARNs.
async function publishLayer(label: string, count = 1): Promise<string[]> {
  const LayerName = name(label);
  const arns: string[] = [];
  for (let i = 0; i < count; i++) {
    const { LayerVersionArn, Version } = await sdk.publishLayerVersion({
      LayerName,
      Content: { ZipFile: zip({ [`nodejs/file${i}.txt`]: `layer ${i}` }) },
    });
    cleanup(() =>
      sdk.deleteLayerVersion({ LayerName, VersionNumber: Version! }),
    );
    arns.push(LayerVersionArn!);
  }
  return arns;
}

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "InvalidParameterValueException",
  status: 400,
  message,
});

const tooMany = invalid("Cannot reference more than 5 layers.");

test("a function created with a layer version reads it as Layers[].Arn with its CodeSize, every read answers Arn on each layer, and UpdateFunctionConfiguration with Layers [] removes the key Layers", async () => {
  const [arn] = await publishLayer("layer");
  const [second] = await publishLayer("layer-two");
  const Role = await role("layers");
  const created = await createFunction("layers", Role, { Layers: [arn!] });
  expect(created.Layers).toEqual([{ Arn: arn, CodeSize: expect.any(Number) }]);
  const FunctionName = created.FunctionName!;
  const config = await waitReady(FunctionName);
  expect(config.Layers).toEqual(created.Layers);
  const read = await lambda.getFunction({ FunctionName });
  expect(read.Configuration?.Layers).toEqual(created.Layers);

  // Two layers, so that each read shows Arn on every entry.
  const two = [
    { Arn: arn, CodeSize: expect.any(Number) },
    { Arn: second, CodeSize: expect.any(Number) },
  ];
  const updated = await lambda.updateFunctionConfiguration({
    FunctionName,
    Layers: [arn!, second!],
  });
  expect(updated.Layers).toEqual(two);
  await waitReady(FunctionName);
  const code = await lambda.updateFunctionCode({
    FunctionName,
    ZipFile: nodeZip("layers"),
  });
  expect(code.Layers).toEqual(two);
  const ready = await waitReady(FunctionName);
  expect(ready.Layers).toEqual(two);
  expect(
    (await lambda.getFunction({ FunctionName })).Configuration?.Layers,
  ).toEqual(two);
  let listed;
  let Marker: string | undefined;
  do {
    const page = await lambda.listFunctions({ Marker });
    listed ??= page.Functions?.find((f) => f.FunctionName === FunctionName);
    Marker = page.NextMarker;
  } while (Marker && !listed);
  expect(listed?.Layers).toEqual(two);

  await lambda.updateFunctionConfiguration({ FunctionName, Layers: [] });
  const after = await waitReady(FunctionName);
  expect(after).not.toHaveProperty("Layers");
});

test("deleting a layer version that a function uses is allowed, and the function keeps the version and still runs", async () => {
  const LayerName = name("layer-del");
  const { LayerVersionArn, Version } = await sdk.publishLayerVersion({
    LayerName,
    Content: { ZipFile: zip({ "nodejs/file.txt": "layer" }) },
  });
  cleanup(() => sdk.deleteLayerVersion({ LayerName, VersionNumber: Version! }));
  const Role = await role("layers-del");
  const { FunctionName } = await createFunction("layers-del", Role, {
    Layers: [LayerVersionArn!],
  });
  await waitReady(FunctionName!);
  await sdk.deleteLayerVersion({ LayerName, VersionNumber: Version! });
  const gone = await sdk
    .getLayerVersion({ LayerName, VersionNumber: Version! })
    .catch((error: Error) => error);
  expect((gone as Error).name).toBe("ResourceNotFoundException");
  const config = await lambda.getFunctionConfiguration({
    FunctionName: FunctionName!,
  });
  expect(config.Layers?.map((layer) => layer.Arn)).toEqual([LayerVersionArn]);
  const invoked = await sdk.invoke({ FunctionName: FunctionName! });
  expect(invoked.StatusCode).toBe(200);
  expect(invoked.FunctionError).toBeUndefined();
});

test("CreateFunction refuses a layer version that doesn't exist with InvalidParameterValueException (400) 'Layer version <arn> does not exist.'", async () => {
  const account = await accountId();
  const arn = `arn:aws:lambda:${region}:${account}:layer:${name("missing")}:1`;
  const Role = await role("layers-missing");
  const error = await failure(
    createFunction("layers-missing", Role, { Layers: [arn] }),
  );
  expectError(
    error,
    AwsInvalidInputError,
    invalid("Layer version {arn} does not exist."),
  );
  expect(error.message).toBe(`Layer version ${arn} does not exist.`);
});

test("CreateFunction refuses six versions of a layer with InvalidParameterValueException (400) 'Cannot reference more than 5 layers.'", async () => {
  const arns = await publishLayer("layers-six", 6);
  const Role = await role("layers-six");
  const error = await failure(
    createFunction("layers-six", Role, { Layers: arns }),
  );
  expectError(error, AwsInvalidInputError, tooMany);
});

// Lambda checks the count before it checks for two versions of one layer,
// so six copies of one ARN get the count's message.
test("CreateFunction refuses one layer version given twice as two versions of the same layer, and given six times as more than 5 layers, both with InvalidParameterValueException (400)", async () => {
  const [arn] = await publishLayer("layers-dup");
  const Role = await role("layers-dup");
  const twice = await failure(
    createFunction("layers-dup", Role, { Layers: [arn!, arn!] }),
  );
  expectError(
    twice,
    AwsInvalidInputError,
    invalid(
      "Two different versions of the same layer are not allowed to be referenced in the same function. {first} and {second} are versions of the same layer.",
    ),
  );
  expect(twice.message).toContain(`${arn} and ${arn} are versions`);
  expectError(
    await failure(
      createFunction("layers-dup", Role, { Layers: Array(6).fill(arn!) }),
    ),
    AwsInvalidInputError,
    tooMany,
  );
});
