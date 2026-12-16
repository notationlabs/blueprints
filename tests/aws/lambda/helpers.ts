import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { crc32 } from "node:zlib";
import { Lambda as AwsLambda } from "@aws-sdk/client-lambda";
import { afterAll } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  AwsNotFoundError,
  Lambda,
  type CreateFunctionInput,
} from "../../../blueprints/aws/lambda/index.ts";
import { destroyRole, iam, roleName, trustPolicy } from "../iam/helpers.ts";

export const region = process.env.AWS_REGION!;
export const lambda = new Lambda({ region });
// The AWS SDK client, for the calls that no blueprint describes.
export const sdk = new AwsLambda({ region });

// A name that no other run uses.
export function name(label: string): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}`;
}

// A zip archive of the files, stored without compression.
export function zip(files: Record<string, string>): Uint8Array {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [path, text] of Object.entries(files)) {
    const fileName = Buffer.from(path);
    const data = Buffer.from(text);
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(fileName.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(fileName.length, 28);
    // Readable by everyone, so that the runtime can load the file.
    central.writeUInt32LE((0o100644 << 16) >>> 0, 38);
    central.writeUInt32LE(offset, 42);
    locals.push(local, fileName, data);
    centrals.push(central, fileName);
    offset += local.length + fileName.length + data.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...locals, directory, end]));
}

// A Node.js handler that returns `body`, as a zip archive with index.mjs.
export function nodeZip(body = "ok"): Uint8Array {
  return zip({
    "index.mjs": `export const handler = async () => ${JSON.stringify(body)};\n`,
  });
}

export const RUNTIME = "nodejs22.x";
export const HANDLER = "index.handler";

// Creates a role that Lambda can assume, with an inline policy when
// `statements` are given, and deletes it after the file's tests. Returns the
// role's ARN. A new role can't be assumed by Lambda for some seconds, so
// `createFunction` below retries until it can.
export function roles(): (
  label: string,
  statements?: Array<Record<string, unknown>>,
) => Promise<string> {
  const names: string[] = [];
  afterAll(async () => {
    for (const roleName of names) await destroyRole(roleName);
  });
  return async (label, statements) => {
    const RoleName = roleName(label);
    names.push(RoleName);
    const { Role } = await iam.createRole({
      RoleName,
      AssumeRolePolicyDocument: trustPolicy(),
    });
    if (statements) {
      await iam.putRolePolicy({
        RoleName,
        PolicyName: "inline",
        PolicyDocument: JSON.stringify({
          Version: "2012-10-17",
          Statement: statements,
        }),
      });
    }
    return Role!.Arn!;
  };
}

// Registers an afterAll that deletes every function that the returned
// function creates. The returned function creates a Node.js function with
// the given role and the input's other values, retrying while Lambda can't
// yet assume a new role, and returns CreateFunction's answer.
export function functions() {
  const names = new Set<string>();
  afterAll(async () => {
    // A failed delete must not strand other functions sharing the VPC.
    const errors: unknown[] = [];
    for (const FunctionName of names) {
      await destroyFunction(FunctionName).catch((error) => errors.push(error));
    }
    if (errors.length)
      throw new AggregateError(errors, "Lambda cleanup failed");
  });
  const create = async (
    label: string,
    Role: string,
    input: Partial<CreateFunctionInput> = {},
  ) => {
    const FunctionName = input.FunctionName ?? name(label);
    names.add(FunctionName);
    return createFunction({
      FunctionName,
      Role,
      Runtime: RUNTIME,
      Handler: HANDLER,
      Code: { ZipFile: nodeZip() },
      ...input,
    } as CreateFunctionInput);
  };
  // Deletes the function after the file's tests, for a function that a test
  // creates itself.
  create.track = (FunctionName: string) => names.add(FunctionName);
  return create;
}

const ROLE_NOT_READY =
  "The role defined for the function cannot be assumed by Lambda.";

// CreateFunction, retried for up to a minute while Lambda can't yet assume
// the role.
export async function createFunction(input: CreateFunctionInput) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await lambda.createFunction(input);
    } catch (error) {
      if (
        attempt < 20 &&
        error instanceof AwsError &&
        error.message === ROLE_NOT_READY
      ) {
        await sleep(3000);
        continue;
      }
      throw error;
    }
  }
}

// Waits until the function is Active and no update is in progress.
export async function waitReady(FunctionName: string, timeoutMs = 300_000) {
  const start = Date.now();
  for (;;) {
    const config = await lambda.getFunctionConfiguration({ FunctionName });
    if (config.State === "Failed") {
      throw new Error(`function failed: ${config.StateReason}`);
    }
    if (config.State === "Active" && config.LastUpdateStatus !== "InProgress") {
      return config;
    }
    if (Date.now() - start > timeoutMs) {
      throw new Error(
        `function not ready: ${config.State} ${config.LastUpdateStatus}`,
      );
    }
    await sleep(1000);
  }
}

// Deletes a function, ignoring one that doesn't exist, and retrying while an
// update is in progress.
export async function destroyFunction(FunctionName: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await sdk.deleteFunction({ FunctionName });
      return;
    } catch (error) {
      const code = (error as { name?: string }).name;
      if (code === "ResourceNotFoundException") return;
      if (
        (code === "ResourceConflictException" ||
          code === "TooManyRequestsException") &&
        attempt < 30
      ) {
        await sleep(2000);
        continue;
      }
      throw error;
    }
  }
}

// Awaits a call that must fail and returns the error that AWS answered with,
// as the call threw it: an AwsError, of the class of the kind of the
// blueprint error that it matched. Throws any other error, such as an
// AwsNetworkError, and fails when the call succeeds.
export async function failure(promise: Promise<unknown>): Promise<AwsError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError)) {
      return error;
    }
    throw error;
  }
  throw new Error("expected the call to fail, but it succeeded");
}

// The client returns the SDK's response as it is. Its output types leave out
// the SDK's `$metadata`, which these read.
export function withoutMetadata<T extends object>(response: T): T {
  const { $metadata, ...rest } = response as T & { $metadata?: unknown };
  return rest as T;
}

export { AwsNotFoundError };
