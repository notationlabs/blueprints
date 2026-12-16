import { test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  configName,
  configs,
  endpoint,
  failure,
} from "./helpers.ts";

const create = configs();

const malformed = (member: string) => ({
  kind: "invalid input",
  code: "MalformedXML",
  status: 400,
  message: `1 validation error detected: Value null at '${member}' failed to satisfy constraint: Member must not be null`,
});

test("CreateRealtimeLogConfig without Name, SamplingRate, Fields or EndPoints is sent by the SDK and refused with MalformedXML 400", async () => {
  const input = {
    Name: configName(),
    SamplingRate: 5,
    Fields: ["timestamp"],
    EndPoints: await endpoint(),
  };
  const members = {
    Name: "name",
    SamplingRate: "samplingRate",
    Fields: "fields",
    EndPoints: "endPoints",
  } as const;
  for (const [key, member] of Object.entries(members)) {
    const { [key as keyof typeof input]: _, ...rest } = input;
    expectError(
      await failure(cloudfront.createRealtimeLogConfig(rest as never)),
      AwsInvalidInputError,
      malformed(member),
    );
  }
});

test("an EndPoint without StreamType is refused with MalformedXML 400 by CreateRealtimeLogConfig and UpdateRealtimeLogConfig", async () => {
  const [{ KinesisStreamConfig }] = (await endpoint()) as never as [
    { KinesisStreamConfig: object },
  ];
  const EndPoints = [{ KinesisStreamConfig }] as never;
  const entry = malformed("endPoints.1.member.streamType");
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
