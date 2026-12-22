import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import {
  CloudFront as Sdk,
  EntityNotFound,
  type FunctionConfig,
} from "@aws-sdk/client-cloudfront";
import { IAM, NoSuchEntityException } from "@aws-sdk/client-iam";
import { S3 } from "@aws-sdk/client-s3";
import { STS } from "@aws-sdk/client-sts";
import {
  AwsError,
  AwsNetworkError,
  CloudFront,
  type CreateKeyValueStoreInput,
  type ListKeyValueStoresInput,
} from "../../../blueprints/aws/cloudfront/index.ts";
import { CloudFrontKeyValueStore } from "../../../blueprints/aws/cloudfront-keyvaluestore/index.ts";
import { fixtures } from "../fixtures.ts";

export const region = process.env.AWS_REGION!;
export const client = new CloudFront({ region });
export const keys = new CloudFrontKeyValueStore({ region });
/** For the function calls, which have no blueprint, and for cleanup. */
export const sdk = new Sdk({ region, maxAttempts: 8 });
const s3 = new S3({ region });
const iam = new IAM({ region });
const sts = new STS({ region });

/** The ID of a store that doesn't exist. */
export const absentId = "00000000-0000-4000-8000-000000000000";

export const name = (label = "kvs") =>
  `bp-${label}-${randomUUID().slice(0, 18)}`;

/** Replaces the last part of a store's ARN. */
export const withSuffix = (arn: string, suffix: string) =>
  arn.replace(/[^/]+$/, suffix);

export async function failure(call: Promise<unknown>): Promise<AwsError> {
  try {
    await call;
  } catch (error) {
    // Each service's package has classes of its own, so the name is compared.
    const { name } = error as Error;
    if (/^Aws.*Error$/.test(name) && name !== AwsNetworkError.name)
      return error as AwsError;
    throw error;
  }
  throw new Error("AWS accepted the request");
}

export async function until<T>(
  read: () => Promise<T>,
  done: (value: T) => boolean,
  { timeout = 180_000, interval = 2000 } = {},
) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await read();
    if (done(value)) return value;
    if (Date.now() >= end)
      throw new Error("Last read before timeout was " + JSON.stringify(value));
    await sleep(interval);
  }
}

/**
 * Repeats a call until the policy of a new role allows it, and returns its
 * answer. An error whose name isn't in `pending` is thrown at once.
 */
export async function permitted<T>(
  call: () => Promise<T>,
  pending = ["AwsPermissionError"],
) {
  const end = Date.now() + 300_000;
  for (;;) {
    try {
      return await call();
    } catch (error) {
      if (!pending.includes((error as Error).name) || Date.now() >= end)
        throw error;
      await sleep(2000);
    }
  }
}

export const describe = (Name: string) =>
  client.describeKeyValueStore({ Name });

/** Lists the stores of every page. */
export async function listed(input: ListKeyValueStoresInput = {}) {
  const items = [];
  let Marker: string | undefined;
  do {
    const { KeyValueStoreList } = await client.listKeyValueStores({
      ...input,
      Marker,
    });
    items.push(...KeyValueStoreList.Items);
    Marker = KeyValueStoreList.NextMarker;
  } while (Marker);
  return items;
}

/** Waits until the store is READY or its import has failed. */
export const settled = (Name: string) =>
  until(
    () => describe(Name),
    ({ KeyValueStore }) => KeyValueStore.Status !== "PROVISIONING",
  );

/** Deletes the store with this ID, and no other store that took its name. */
async function removeStore(Name: string, Id: string) {
  await until(
    async () => {
      try {
        const { KeyValueStore, ETag } = await sdk.describeKeyValueStore({
          Name,
        });
        if (KeyValueStore!.Id !== Id) return true;
        await sdk.deleteKeyValueStore({ Name, IfMatch: ETag });
        return true;
      } catch (error) {
        if (error instanceof EntityNotFound) return true;
        const { name } = error as Error;
        if (name === "CannotDeleteEntityWhileInUse") return false;
        if (name === "PreconditionFailed") return false;
        throw error;
      }
    },
    (gone) => gone,
  );
}

export type Store = { Name: string; Id: string; ARN: string; ETag: string };

export function resources() {
  const register = fixtures();

  /** Creates a store as the identity of `creator`, without waiting for it. */
  async function create(
    input: Partial<CreateKeyValueStoreInput> = {},
    creator = client,
  ) {
    const sent = { Name: name(), ...input };
    const answer = await creator.createKeyValueStore(sent);
    const { Name, Id } = answer.KeyValueStore;
    register(answer.KeyValueStore.ARN, () => removeStore(Name, Id));
    return answer;
  }

  /** Creates a store and waits until it is provisioned. */
  async function store(
    input: Partial<CreateKeyValueStoreInput> = {},
  ): Promise<Store> {
    const { Name } = (await create(input)).KeyValueStore;
    const { KeyValueStore, ETag } = await settled(Name);
    return { Name, Id: KeyValueStore.Id, ARN: KeyValueStore.ARN, ETag };
  }

  /** Uploads objects to a new bucket, and returns the ARN of each. */
  async function objects<Key extends string>(
    bodies: Record<Key, string | Uint8Array>,
  ) {
    const Bucket = name("kvs-source");
    await s3.createBucket({
      Bucket,
      ...(region !== "us-east-1" && {
        CreateBucketConfiguration: { LocationConstraint: region as never },
      }),
    });
    const names = Object.keys(bodies) as Key[];
    register(Bucket, async () => {
      for (const Key of names) await s3.deleteObject({ Bucket, Key });
      await s3.deleteBucket({ Bucket });
    });
    await Promise.all(
      names.map((Key) => s3.putObject({ Bucket, Key, Body: bodies[Key] })),
    );
    const arns = Object.fromEntries(
      names.map((Key) => [Key, `arn:aws:s3:::${Bucket}/${Key}`]),
    ) as Record<Key, string>;
    return {
      Bucket,
      arns,
      remove: (Key: Key) => s3.deleteObject({ Bucket, Key }),
    };
  }

  /** Creates a CloudFront function associated with the stores. */
  async function createFunction(
    arns: string[],
    code = "function handler(event) { return event.request; }",
    config: Partial<FunctionConfig> = {},
  ) {
    const Name = name("kvs-fn");
    await sdk.createFunction({
      Name,
      FunctionConfig: { ...associated(...arns), ...config },
      FunctionCode: Buffer.from(code),
    });
    register(Name, async () => {
      try {
        const { ETag } = await sdk.describeFunction({ Name });
        await sdk.deleteFunction({ Name, IfMatch: ETag });
      } catch (error) {
        if ((error as Error).name !== "NoSuchFunctionExists") throw error;
      }
    });
    return Name;
  }

  /** Makes a role with these statements and returns clients that call as it. */
  async function role(...Statement: object[]) {
    const caller = await sts.getCallerIdentity({});
    const RoleName = name("kvs-role");
    await iam.createRole({
      RoleName,
      AssumeRolePolicyDocument: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Effect: "Allow",
            Principal: { AWS: caller.Arn },
            Action: "sts:AssumeRole",
          },
        ],
      }),
    });
    const PolicyName = "allow";
    register(RoleName, async () => {
      try {
        await iam.deleteRolePolicy({ RoleName, PolicyName });
      } catch (error) {
        if (!(error instanceof NoSuchEntityException)) throw error;
      }
      await iam.deleteRole({ RoleName });
    });
    const grant = (...Statement: object[]) =>
      iam.putRolePolicy({
        RoleName,
        PolicyName,
        PolicyDocument: JSON.stringify({ Version: "2012-10-17", Statement }),
      });
    if (Statement.length) await grant(...Statement);
    const assume = async () => {
      try {
        return await sts.assumeRole({
          RoleArn: `arn:aws:iam::${caller.Account}:role/${RoleName}`,
          RoleSessionName: "bp-kvs",
        });
      } catch (error) {
        // A new role can't be assumed for a few seconds.
        if ((error as Error).name === "AccessDenied") return;
        throw error;
      }
    };
    const { Credentials } = (await until(assume, Boolean))!;
    const credentials = {
      accessKeyId: Credentials!.AccessKeyId!,
      secretAccessKey: Credentials!.SecretAccessKey!,
      sessionToken: Credentials!.SessionToken!,
    };
    return {
      /** Replaces the statements of the role. */
      grant,
      client: new CloudFront({ region, credentials }),
      keys: new CloudFrontKeyValueStore({ region, credentials }),
    };
  }

  return { create, store, objects, createFunction, role };
}

export const allow = (
  Action: string | string[],
  Resource: string | string[] = "*",
  Condition?: object,
) => ({ Effect: "Allow", Action, Resource, ...(Condition && { Condition }) });

/** A function configuration that associates the stores. */
export const associated = (...arns: string[]) => ({
  Comment: "",
  Runtime: "cloudfront-js-2.0" as const,
  KeyValueStoreAssociations: {
    Quantity: arns.length,
    Items: arns.map((KeyValueStoreARN) => ({ KeyValueStoreARN })),
  },
});

/** The message for the member that breaks a constraint of the API model. */
export const violates = (constraint: string) =>
  `1 validation error detected: ${constraint}`;

export const missingMember = (member: string) =>
  violates(
    `Value null at '${member}' failed to satisfy constraint: Member must not be null`,
  );

export const accessDenied = {
  code: "AccessDenied",
  status: 403,
  message:
    "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
};
