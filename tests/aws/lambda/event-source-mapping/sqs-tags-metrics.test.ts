import {
  CreateKeyCommand,
  KMSClient,
  ScheduleKeyDeletionCommand,
} from "@aws-sdk/client-kms";
import { GetCallerIdentityCommand, STSClient } from "@aws-sdk/client-sts";
import { afterAll, expect, test } from "vitest";
import { lambda, region, sdk, withoutMetadata } from "../helpers.ts";
import { fixtures } from "./sqs-helpers.ts";

const f = fixtures();

test("Tags on CreateEventSourceMapping aren't in the answer or GetEventSourceMapping, and ListTags of the EventSourceMappingArn reads them", async () => {
  const Role = await f.role("esm-tags");
  const { FunctionName } = await f.fn("esm-tags", Role);
  const queue = await f.queue("esm-tags");
  const created = withoutMetadata(
    await f.mapping({
      EventSourceArn: queue.arn,
      FunctionName: FunctionName!,
      Enabled: false,
      Tags: { team: "blueprints", empty: "" },
    }),
  );
  expect(created).not.toHaveProperty("Tags");
  const read = withoutMetadata(
    await sdk.getEventSourceMapping({ UUID: created.UUID! }),
  );
  expect(read).not.toHaveProperty("Tags");
  const { Tags } = await sdk.listTags({
    Resource: created.EventSourceMappingArn!,
  });
  expect(Tags).toEqual({ team: "blueprints", empty: "" });
});

test("MetricsConfig EventCount is set on create and read back, an update with an empty Metrics list reads as an empty list, and an empty MetricsConfig unsets it", async () => {
  const Role = await f.role("esm-metrics");
  const { FunctionName } = await f.fn("esm-metrics", Role);
  const queue = await f.queue("esm-metrics");
  const created = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
    Enabled: false,
    MetricsConfig: { Metrics: ["EventCount"] },
  });
  const UUID = created.UUID!;
  expect(created.MetricsConfig).toEqual({ Metrics: ["EventCount"] });
  expect((await lambda.getEventSourceMapping({ UUID })).MetricsConfig).toEqual({
    Metrics: ["EventCount"],
  });

  await lambda.updateEventSourceMapping({
    UUID,
    MetricsConfig: { Metrics: [] },
  });
  expect((await lambda.getEventSourceMapping({ UUID })).MetricsConfig).toEqual({
    Metrics: [],
  });
  await lambda.updateEventSourceMapping({ UUID, MetricsConfig: {} });
  expect(await lambda.getEventSourceMapping({ UUID })).not.toHaveProperty(
    "MetricsConfig",
  );
});

const kms = new KMSClient({ region });
const keys: string[] = [];
afterAll(async () => {
  for (const KeyId of keys) {
    await kms.send(
      new ScheduleKeyDeletionCommand({ KeyId, PendingWindowInDays: 7 }),
    );
  }
});

test("KMSKeyArn with FilterCriteria encrypts the filter with a customer managed key: the mapping reads the key's ARN and the filter", async () => {
  const Role = await f.role("esm-kms");
  const { FunctionName } = await f.fn("esm-kms", Role);
  const queue = await f.queue("esm-kms");
  const account = queue.arn.split(":")[4];
  // Lambda encrypts and decrypts the filter with the caller's credentials,
  // so the key policy lets the caller use the key, as the caller's own
  // policy doesn't, and lets Lambda decrypt with it.
  const { Arn: caller } = await new STSClient({ region }).send(
    new GetCallerIdentityCommand({}),
  );
  const { KeyMetadata } = await kms.send(
    new CreateKeyCommand({
      Description: "blueprints aws/lambda/event-source-mapping test",
      Policy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Effect: "Allow",
            Principal: { AWS: `arn:aws:iam::${account}:root` },
            Action: "kms:*",
            Resource: "*",
          },
          {
            Effect: "Allow",
            Principal: { AWS: caller },
            Action: ["kms:GenerateDataKey", "kms:Decrypt"],
            Resource: "*",
          },
          {
            Effect: "Allow",
            Principal: { Service: "lambda.amazonaws.com" },
            Action: "kms:Decrypt",
            Resource: "*",
          },
        ],
      }),
    }),
  );
  keys.push(KeyMetadata!.KeyId!);
  const Pattern = JSON.stringify({ body: { kind: ["a"] } });

  const created = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
    Enabled: false,
    KMSKeyArn: KeyMetadata!.Arn!,
    FilterCriteria: { Filters: [{ Pattern }] },
  });
  console.log("created with KMSKeyArn:", JSON.stringify(created, null, 1));
  expect(created.KMSKeyArn).toBe(KeyMetadata!.Arn);
  const read = withoutMetadata(
    await lambda.getEventSourceMapping({ UUID: created.UUID! }),
  );
  console.log("read with KMSKeyArn:", JSON.stringify(read, null, 1));
  expect(read.KMSKeyArn).toBe(KeyMetadata!.Arn);
  expect(read.FilterCriteria).toEqual({ Filters: [{ Pattern }] });
});
