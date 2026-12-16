import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  configName,
  configs,
  endpoint,
  failure,
  invalidArgument,
} from "./helpers.ts";

const create = configs();

test("GetRealtimeLogConfig, UpdateRealtimeLogConfig and DeleteRealtimeLogConfig without Name and ARN are refused with InvalidArgument", async () => {
  expectError(
    await failure(cloudfront.getRealtimeLogConfig({})),
    AwsInvalidInputError,
    invalidArgument("The parameter Name/ARN must be provided."),
  );
  expectError(
    await failure(cloudfront.deleteRealtimeLogConfig({})),
    AwsInvalidInputError,
    invalidArgument("The parameter Name/ARN must be provided."),
  );
  expectError(
    await failure(cloudfront.updateRealtimeLogConfig({ SamplingRate: 5 })),
    AwsInvalidInputError,
    invalidArgument("Invalid parameter received. Name/ARN"),
  );
});

test("GetRealtimeLogConfig and DeleteRealtimeLogConfig with a Name and an ARN of different configurations, or a Name that no configuration has, are refused with InvalidArgument 'The parameter Name/ARN must refer to the same realtime log config.', UpdateRealtimeLogConfig with 'Invalid parameter received. Name/ARN', and nothing changes", async () => {
  const a = (await create()).RealtimeLogConfig!;
  const b = (await create()).RealtimeLogConfig!;
  const message =
    "The parameter Name/ARN must refer to the same realtime log config.";
  expectError(
    await failure(
      cloudfront.getRealtimeLogConfig({ Name: a.Name, ARN: b.ARN }),
    ),
    AwsInvalidInputError,
    invalidArgument(message),
  );
  // A name that no configuration has, with the ARN of one that exists.
  expectError(
    await failure(
      cloudfront.getRealtimeLogConfig({ Name: configName(), ARN: a.ARN }),
    ),
    AwsInvalidInputError,
    invalidArgument(message),
  );
  expectError(
    await failure(
      cloudfront.deleteRealtimeLogConfig({ Name: a.Name, ARN: b.ARN }),
    ),
    AwsInvalidInputError,
    invalidArgument(message),
  );
  expectError(
    await failure(
      cloudfront.deleteRealtimeLogConfig({ Name: configName(), ARN: a.ARN }),
    ),
    AwsInvalidInputError,
    invalidArgument(message),
  );
  // UpdateRealtimeLogConfig answers with its own message.
  expectError(
    await failure(
      cloudfront.updateRealtimeLogConfig({
        Name: b.Name,
        ARN: a.ARN,
        SamplingRate: 9,
      }),
    ),
    AwsInvalidInputError,
    invalidArgument("Invalid parameter received. Name/ARN"),
  );
  const readA = await cloudfront.getRealtimeLogConfig({ Name: a.Name });
  const readB = await cloudfront.getRealtimeLogConfig({ Name: b.Name });
  expect(readA.RealtimeLogConfig).toEqual(a);
  expect(readB.RealtimeLogConfig).toEqual(b);
});

test("GetRealtimeLogConfig with the ARN of another resource type is refused with InvalidArgument 'The parameter ARN must be a realtime log config ARN.', and one that isn't an ARN with 'ARNs must start with 'arn:''", async () => {
  const { ARN } = (await create()).RealtimeLogConfig!;
  expectError(
    await failure(
      cloudfront.getRealtimeLogConfig({
        ARN: ARN!.replace("realtime-log-config/", "distribution/"),
      }),
    ),
    AwsInvalidInputError,
    invalidArgument("The parameter ARN must be a realtime log config ARN."),
  );
  expectError(
    await failure(cloudfront.getRealtimeLogConfig({ ARN: "nonsense" })),
    AwsInvalidInputError,
    invalidArgument("ARNs must start with 'arn:'"),
  );
});

test("names are case-sensitive: a name in another letter case finds nothing, and can name another configuration", async () => {
  const Name = configName("rlc-case");
  await create({ Name, SamplingRate: 5 });
  expectError(
    await failure(
      cloudfront.getRealtimeLogConfig({ Name: Name.toUpperCase() }),
    ),
    AwsNotFoundError,
    {
      kind: "not found",
      code: "NoSuchRealtimeLogConfig",
      status: 404,
      message: "The specified real-time log configuration does not exist.",
    },
  );
  await create({ Name: Name.toUpperCase(), SamplingRate: 6 });
  const lower = await cloudfront.getRealtimeLogConfig({ Name });
  const upper = await cloudfront.getRealtimeLogConfig({
    Name: Name.toUpperCase(),
  });
  expect(lower.RealtimeLogConfig!.SamplingRate).toBe(5);
  expect(upper.RealtimeLogConfig!.SamplingRate).toBe(6);
  expect(upper.RealtimeLogConfig!.ARN).toBe(
    lower.RealtimeLogConfig!.ARN!.replace(Name, Name.toUpperCase()),
  );
});

test("UpdateRealtimeLogConfig with the ARN and another Name is refused with InvalidArgument 'Invalid parameter received. Name/ARN', and the name and ARN stay the same", async () => {
  const { Name, ARN } = (await create()).RealtimeLogConfig!;
  const other = configName();
  expectError(
    await failure(
      cloudfront.updateRealtimeLogConfig({
        ARN,
        Name: other,
        SamplingRate: 9,
        Fields: ["timestamp"],
        EndPoints: await endpoint(),
      }),
    ),
    AwsInvalidInputError,
    invalidArgument("Invalid parameter received. Name/ARN"),
  );
  const read = await cloudfront.getRealtimeLogConfig({ ARN });
  expect(read.RealtimeLogConfig!.Name).toBe(Name);
  expect(read.RealtimeLogConfig!.SamplingRate).toBe(5);
  expectError(
    await failure(cloudfront.getRealtimeLogConfig({ Name: other })),
    AwsNotFoundError,
    { kind: "not found", code: "NoSuchRealtimeLogConfig", status: 404 },
  );
});

test("CreateRealtimeLogConfig with an existing name, with the same or another configuration, is refused with RealtimeLogConfigAlreadyExists 409, and the configuration is unchanged", async () => {
  const Name = configName();
  const EndPoints = await endpoint();
  const first = await create({
    Name,
    SamplingRate: 5,
    Fields: ["timestamp"],
    EndPoints,
  });
  const entry = {
    kind: "already exists",
    code: "RealtimeLogConfigAlreadyExists",
    status: 409,
    message: "A real-time log configuration with this name already exists.",
  };
  expectError(
    await failure(
      cloudfront.createRealtimeLogConfig({
        Name,
        SamplingRate: 5,
        Fields: ["timestamp"],
        EndPoints,
      }),
    ),
    AwsAlreadyExistsError,
    entry,
  );
  expectError(
    await failure(
      cloudfront.createRealtimeLogConfig({
        Name,
        SamplingRate: 50,
        Fields: ["asn"],
        EndPoints: await endpoint("bp-rlc-other-stream"),
      }),
    ),
    AwsAlreadyExistsError,
    entry,
  );
  const read = await cloudfront.getRealtimeLogConfig({ Name });
  expect(read.RealtimeLogConfig).toEqual(first.RealtimeLogConfig);
});
