import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import {
  functions,
  lambda,
  nodeZip,
  region,
  roles,
  waitReady,
  withoutMetadata,
} from "../helpers.ts";

const role = roles();
const createFunction = functions();
// One role for the file's functions, since a new role takes some seconds
// before Lambda can assume it.
let rolePromise: Promise<string> | undefined;
const getRole = () => (rolePromise ??= role("create-read"));

const keys = (value: object) => Object.keys(value).sort();

// The members of the configuration of a Node.js zip function created with
// only the required inputs, once it is Active. Environment, VpcConfig,
// Layers, KMSKeyArn, DeadLetterConfig and ImageConfigResponse are absent.
const ACTIVE_KEYS = [
  "Architectures",
  "CodeSha256",
  "CodeSize",
  "Description",
  "EphemeralStorage",
  "FunctionArn",
  "FunctionName",
  "Handler",
  "LastModified",
  "LastUpdateStatus",
  "LoggingConfig",
  "MemorySize",
  "PackageType",
  "RevisionId",
  "Role",
  "Runtime",
  "RuntimeVersionConfig",
  "SnapStart",
  "State",
  "Timeout",
  "TracingConfig",
  "Version",
];

test("CreateFunction answers with State Pending, StateReason 'The function is being created.', StateReasonCode Creating, no LastUpdateStatus, and the defaults", async () => {
  const Role = await getRole();
  const created = withoutMetadata(await createFunction("create-read", Role));
  const name = created.FunctionName!;
  expect(created.State).toBe("Pending");
  expect(created.StateReason).toBe("The function is being created.");
  expect(created.StateReasonCode).toBe("Creating");
  expect(keys(created)).toEqual(
    [
      ...ACTIVE_KEYS.filter((key) => key !== "LastUpdateStatus"),
      "StateReason",
      "StateReasonCode",
    ].sort(),
  );
  expect(created.Description).toBe("");
  expect(created.Timeout).toBe(3);
  expect(created.MemorySize).toBe(128);
  expect(created.Version).toBe("$LATEST");
  expect(created.FunctionArn).toMatch(
    new RegExp(`^arn:aws:lambda:${region}:\\d{12}:function:${name}$`),
  );

  // GetFunction reads the function at once, still Pending, with the same
  // RevisionId.
  const read = withoutMetadata(
    await lambda.getFunction({ FunctionName: name }),
  );
  expect(read.Configuration!.State).toBe("Pending");
  expect(read.Configuration!.StateReasonCode).toBe("Creating");
  expect(read.Configuration!.RevisionId).toBe(created.RevisionId);
});

test("GetFunction of an Active Node.js zip function created with only the required inputs reads the defaults, with no Environment, VpcConfig, Layers, KMSKeyArn, DeadLetterConfig, ImageConfigResponse, Tags or Concurrency", async () => {
  const Role = await getRole();
  const { FunctionName } = await createFunction("defaults", Role);
  const name = FunctionName!;
  await waitReady(name);

  const read = withoutMetadata(
    await lambda.getFunction({ FunctionName: name }),
  );
  // A function without tags has no Tags, and one without reserved
  // concurrency no Concurrency.
  expect(keys(read)).toEqual(["Code", "Configuration"]);
  const config = read.Configuration!;
  expect(keys(config)).toEqual(ACTIVE_KEYS);
  expect(config.State).toBe("Active");
  expect(config.LastUpdateStatus).toBe("Successful");
  expect(config.Description).toBe("");
  expect(config.Timeout).toBe(3);
  expect(config.MemorySize).toBe(128);
  expect(config.Architectures).toEqual(["x86_64"]);
  expect(config.EphemeralStorage).toEqual({ Size: 512 });
  expect(config.TracingConfig).toEqual({ Mode: "PassThrough" });
  expect(config.PackageType).toBe("Zip");
  expect(config.SnapStart).toEqual({
    ApplyOn: "None",
    OptimizationStatus: "Off",
  });
  expect(config.LoggingConfig).toEqual({
    LogFormat: "Text",
    LogGroup: `/aws/lambda/${name}`,
  });
  expect(config.Version).toBe("$LATEST");
  // RuntimeVersionConfig has no Error.
  expect(
    (config as { RuntimeVersionConfig?: unknown }).RuntimeVersionConfig,
  ).toEqual({
    RuntimeVersionArn: expect.stringMatching(
      new RegExp(`^arn:aws:lambda:${region}::runtime:[0-9a-f]{64}$`),
    ),
  });

  // The code is read from a presigned S3 URL.
  expect(read.Code!.RepositoryType).toBe("S3");
  const location = new URL(read.Code!.Location!);
  expect(location.protocol).toBe("https:");
  expect(location.hostname).toMatch(/\.s3\.[a-z0-9-]+\.amazonaws\.com$/);
  expect(location.searchParams.get("X-Amz-Algorithm")).toBe("AWS4-HMAC-SHA256");
  expect(location.searchParams.get("X-Amz-Signature")).toBeTruthy();

  // GetFunctionConfiguration answers with the same configuration.
  const config2 = withoutMetadata(
    await lambda.getFunctionConfiguration({ FunctionName: name }),
  );
  expect(config2).toEqual(config);
});

test("a function created without them reads RecursiveLoop Terminate, UpdateRuntimeOn Auto without a RuntimeVersionArn, and an empty answer from GetFunctionCodeSigningConfig", async () => {
  const Role = await getRole();
  const { FunctionName, FunctionArn } = await createFunction("settings", Role);
  const name = FunctionName!;

  expect(
    withoutMetadata(
      await lambda.getFunctionRecursionConfig({ FunctionName: name }),
    ),
  ).toEqual({ RecursiveLoop: "Terminate" });
  expect(
    withoutMetadata(
      await lambda.getRuntimeManagementConfig({ FunctionName: name }),
    ),
  ).toEqual({ UpdateRuntimeOn: "Auto", FunctionArn });
  // The model marks CodeSigningConfigArn and FunctionName as required, but
  // without a config the answer has neither.
  expect(
    withoutMetadata(
      await lambda.getFunctionCodeSigningConfig({ FunctionName: name }),
    ),
  ).toEqual({});
});

test("a new function goes from Pending to Active within a minute, and the change shows in GetFunctionConfiguration with a new RevisionId, LastUpdateStatus Successful and no StateReason", async () => {
  const Role = await getRole();
  const created = await createFunction("active", Role);
  const name = created.FunctionName!;
  const start = Date.now();
  const states = new Set<string>();
  let config;
  for (;;) {
    config = await lambda.getFunctionConfiguration({ FunctionName: name });
    states.add(config.State!);
    if (config.State !== "Pending") break;
    expect(Date.now() - start).toBeLessThan(60_000);
    await sleep(500);
  }
  expect([...states].every((s) => s === "Pending" || s === "Active")).toBe(
    true,
  );
  expect(config.State).toBe("Active");
  expect(config.LastUpdateStatus).toBe("Successful");
  expect(config.StateReason).toBeUndefined();
  expect(config.StateReasonCode).toBeUndefined();
  expect(config.RevisionId).not.toBe(created.RevisionId);
  console.log(`Pending to Active in ${Date.now() - start}ms`);
});

test("GetFunction and GetFunctionConfiguration leave LastUpdateStatus out while the function is Pending", async () => {
  const Role = await getRole();
  const created = await createFunction("pending-reads", Role);
  const name = created.FunctionName!;
  const got = await lambda.getFunction({ FunctionName: name });
  expect(got.Configuration!.State).toBe("Pending");
  expect(got.Configuration).not.toHaveProperty("LastUpdateStatus");
  let pending = 0;
  for (;;) {
    const config = await lambda.getFunctionConfiguration({
      FunctionName: name,
    });
    if (config.State !== "Pending") {
      expect(config.LastUpdateStatus).toBe("Successful");
      break;
    }
    pending++;
    expect(config).not.toHaveProperty("LastUpdateStatus");
    await sleep(250);
  }
  // At least one GetFunctionConfiguration read the function while Pending.
  expect(pending).toBeGreaterThan(0);
});

test("the answers of UpdateFunctionConfiguration, UpdateFunctionCode and ListFunctions leave ImageConfigResponse out for a Zip function", async () => {
  const Role = await getRole();
  const { FunctionName } = await createFunction("image-config", Role);
  const name = FunctionName!;
  await waitReady(name);

  const configured = withoutMetadata(
    await lambda.updateFunctionConfiguration({
      FunctionName: name,
      Description: "changed",
    }),
  );
  expect(configured.FunctionName).toBe(name);
  expect(configured).not.toHaveProperty("ImageConfigResponse");
  await waitReady(name);

  const coded = withoutMetadata(
    await lambda.updateFunctionCode({
      FunctionName: name,
      ZipFile: nodeZip("changed"),
    }),
  );
  expect(coded.FunctionName).toBe(name);
  expect(coded).not.toHaveProperty("ImageConfigResponse");
  await waitReady(name);

  let listed: object | undefined;
  let Marker: string | undefined;
  do {
    const page = await lambda.listFunctions({ Marker });
    listed ??= page.Functions?.find((f) => f.FunctionName === name);
    Marker = page.NextMarker;
  } while (Marker && !listed);
  expect(listed).toBeDefined();
  expect(listed).not.toHaveProperty("ImageConfigResponse");
});
