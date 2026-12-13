import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  cloudfront,
  configs,
  endpoint,
  failure,
  invalidArgument,
} from "./helpers.ts";

const create = configs();

const config = (RoleARN?: string, StreamARN?: string, StreamType = "Kinesis") =>
  [{ StreamType, KinesisStreamConfig: { RoleARN, StreamARN } }] as never;

test("CreateRealtimeLogConfig and UpdateRealtimeLogConfig accept a role and a stream that don't exist, a role with a path, and a stream in another region", async () => {
  const account = await accountId();
  const role = `arn:aws:iam::${account}:role/bp-rlc-missing-role`;
  const stream = `arn:aws:kinesis:us-east-1:${account}:stream/bp-rlc-missing-stream`;
  const created = await create({ EndPoints: config(role, stream) });
  expect(created.RealtimeLogConfig!.EndPoints).toEqual(config(role, stream));
  const { Name } = created.RealtimeLogConfig!;
  for (const EndPoints of [
    config(`arn:aws:iam::${account}:role/a/b/bp-rlc-missing-role`, stream),
    config(role, `arn:aws:kinesis:eu-west-1:${account}:stream/bp-rlc-missing`),
  ]) {
    const updated = await cloudfront.updateRealtimeLogConfig({
      Name,
      EndPoints,
    });
    expect(updated.RealtimeLogConfig!.EndPoints).toEqual(EndPoints);
  }
  const elsewhere = config(
    role,
    `arn:aws:kinesis:eu-west-1:${account}:stream/bp-rlc-missing`,
  );
  const second = await create({ EndPoints: elsewhere });
  expect(second.RealtimeLogConfig!.EndPoints).toEqual(elsewhere);
});

test("two endpoints are refused by CreateRealtimeLogConfig and UpdateRealtimeLogConfig, and none by CreateRealtimeLogConfig, with InvalidArgument", async () => {
  const one = await endpoint();
  const two = [...one, ...(await endpoint("bp-rlc-other-stream"))];
  expectError(
    await failure(create({ EndPoints: two })),
    AwsInvalidInputError,
    invalidArgument(
      "The parameter EndPoints cannot have more than one endpoint configuration.",
    ),
  );
  expectError(
    await failure(create({ EndPoints: [] })),
    AwsInvalidInputError,
    invalidArgument("The parameter EndPoints must be provided."),
  );
  const { Name } = (await create()).RealtimeLogConfig!;
  expectError(
    await failure(cloudfront.updateRealtimeLogConfig({ Name, EndPoints: two })),
    AwsInvalidInputError,
    invalidArgument(
      "The real-time log configuration must include exactly one endpoint. Specify a single endpoint configuration and try again.",
    ),
  );
  const read = await cloudfront.getRealtimeLogConfig({ Name });
  expect(read.RealtimeLogConfig!.EndPoints).toEqual(one);
});

test("a StreamType other than Kinesis, such as kinesis or Firehose, is refused with InvalidArgument by CreateRealtimeLogConfig and UpdateRealtimeLogConfig", async () => {
  const [{ KinesisStreamConfig }] = (await endpoint()) as never as [
    { KinesisStreamConfig: { RoleARN: string; StreamARN: string } },
  ];
  const { Name } = (await create()).RealtimeLogConfig!;
  for (const type of ["kinesis", "Firehose"]) {
    const EndPoints = config(
      KinesisStreamConfig.RoleARN,
      KinesisStreamConfig.StreamARN,
      type,
    );
    expectError(
      await failure(create({ EndPoints })),
      AwsInvalidInputError,
      invalidArgument(
        `The parameter EndPoint ${type} is not a supported stream type.`,
      ),
    );
    expectError(
      await failure(cloudfront.updateRealtimeLogConfig({ Name, EndPoints })),
      AwsInvalidInputError,
      invalidArgument("Invalid parameter received. EndPoint"),
    );
  }
});

test("an EndPoint without KinesisStreamConfig, RoleARN or StreamARN is refused with InvalidArgument by CreateRealtimeLogConfig and UpdateRealtimeLogConfig", async () => {
  const account = await accountId();
  const role = `arn:aws:iam::${account}:role/bp-rlc-role`;
  const stream = `arn:aws:kinesis:us-east-1:${account}:stream/bp-rlc-stream`;
  const { Name } = (await create()).RealtimeLogConfig!;
  const cases = [
    {
      EndPoints: [{ StreamType: "Kinesis" }] as never,
      message:
        "Your request is missing the KinesisStreamConfig. Add the KinesisStreamConfig, and try again.",
    },
    {
      EndPoints: config(undefined, stream),
      message: "The IAM role ARN is missing. Add the ARN, and try again.",
    },
    {
      EndPoints: config(role, undefined),
      message:
        "The Kinesis data stream ARN is missing. Add the ARN, and try again.",
    },
  ];
  for (const { EndPoints, message } of cases) {
    expectError(
      await failure(create({ EndPoints })),
      AwsInvalidInputError,
      invalidArgument(message),
    );
    expectError(
      await failure(cloudfront.updateRealtimeLogConfig({ Name, EndPoints })),
      AwsInvalidInputError,
      invalidArgument(message),
    );
  }
});

test("a RoleARN that isn't an ARN, or is the ARN of a user, is refused with InvalidArgument by CreateRealtimeLogConfig and UpdateRealtimeLogConfig", async () => {
  const account = await accountId();
  const stream = `arn:aws:kinesis:us-east-1:${account}:stream/bp-rlc-stream`;
  const user = `arn:aws:iam::${account}:user/bp-rlc-user`;
  const { Name } = (await create()).RealtimeLogConfig!;
  const notArn =
    "The specified IAM role ARN isn't valid. Verify that the ARN is in the format arn:aws:iam::account-id:role/role-name.";
  expectError(
    await failure(create({ EndPoints: config("bp-rlc-role", stream) })),
    AwsInvalidInputError,
    invalidArgument(notArn),
  );
  expectError(
    await failure(
      cloudfront.updateRealtimeLogConfig({
        Name,
        EndPoints: config("bp-rlc-role", stream),
      }),
    ),
    AwsInvalidInputError,
    invalidArgument(notArn),
  );
  expectError(
    await failure(create({ EndPoints: config(user, stream) })),
    AwsInvalidInputError,
    invalidArgument(
      `The parameter EndPoint ${user} is not a valid IAM role ARN.`,
    ),
  );
  expectError(
    await failure(
      cloudfront.updateRealtimeLogConfig({
        Name,
        EndPoints: config(user, stream),
      }),
    ),
    AwsInvalidInputError,
    invalidArgument("Invalid parameter received. EndPoint"),
  );
});

test("a RoleARN of another account is refused with AccessDenied 403 'Cross-account pass role is not allowed.' by CreateRealtimeLogConfig and UpdateRealtimeLogConfig", async () => {
  const account = await accountId();
  const stream = `arn:aws:kinesis:us-east-1:${account}:stream/bp-rlc-stream`;
  const EndPoints = config(
    "arn:aws:iam::123456789012:role/bp-rlc-role",
    stream,
  );
  const entry = {
    kind: "invalid input",
    code: "AccessDenied",
    status: 403,
    message: "Cross-account pass role is not allowed.",
  };
  expectError(
    await failure(create({ EndPoints })),
    AwsInvalidInputError,
    entry,
  );
  const { Name } = (await create()).RealtimeLogConfig!;
  expectError(
    await failure(cloudfront.updateRealtimeLogConfig({ Name, EndPoints })),
    AwsInvalidInputError,
    entry,
  );
});

test("a StreamARN that isn't an ARN, isn't a Kinesis stream's, or is of another account is refused with InvalidArgument by CreateRealtimeLogConfig and UpdateRealtimeLogConfig", async () => {
  const account = await accountId();
  const role = `arn:aws:iam::${account}:role/bp-rlc-role`;
  const { Name } = (await create()).RealtimeLogConfig!;
  const queue = `arn:aws:sqs:us-east-1:${account}:bp-rlc-queue`;
  const foreign = "arn:aws:kinesis:us-east-1:123456789012:stream/bp-rlc-stream";
  const notArn =
    "The specified Kinesis data stream ARN isn't valid. Verify that the ARN is in the format arn:aws:kinesis:region:account-id:stream/stream-name.";
  const cases = [
    { stream: "bp-rlc-stream", create: notArn, update: notArn },
    {
      stream: queue,
      create: `The parameter EndPoint ${queue} is not a valid stream ARN.`,
      update: "Invalid parameter received. EndPoint",
    },
    {
      stream: foreign,
      create: `The parameter EndPoint ${foreign} is not valid because it is in a different AWS account.`,
      update: "Invalid parameter received. EndPoint",
    },
  ];
  for (const c of cases) {
    expectError(
      await failure(create({ EndPoints: config(role, c.stream) })),
      AwsInvalidInputError,
      invalidArgument(c.create),
    );
    expectError(
      await failure(
        cloudfront.updateRealtimeLogConfig({
          Name,
          EndPoints: config(role, c.stream),
        }),
      ),
      AwsInvalidInputError,
      invalidArgument(c.update),
    );
  }
});
