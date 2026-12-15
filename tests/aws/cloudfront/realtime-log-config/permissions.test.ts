import { expect, test } from "vitest";
import {
  AwsPermissionError,
  type CreateRealtimeLogConfigInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { clientAllowing } from "../permissions.ts";
import {
  accountId,
  cloudfront,
  configName,
  configs,
  endpoint,
  failure,
} from "./helpers.ts";

const create = configs();

const denied = {
  kind: "permission",
  code: "AccessDenied",
  status: 403,
};

test("each call made by a user without CloudFront permissions is refused with AccessDenied 403 that names the call's action", async () => {
  const plain = clientAllowing();
  const { Name, ARN } = (await create()).RealtimeLogConfig!;
  const EndPoints = await endpoint();
  const calls = {
    CreateRealtimeLogConfig: () =>
      plain.createRealtimeLogConfig({
        Name: configName(),
        SamplingRate: 5,
        Fields: ["timestamp"],
        EndPoints,
      }),
    GetRealtimeLogConfig: () => plain.getRealtimeLogConfig({ Name }),
    UpdateRealtimeLogConfig: () =>
      plain.updateRealtimeLogConfig({ ARN, SamplingRate: 6 }),
    DeleteRealtimeLogConfig: () => plain.deleteRealtimeLogConfig({ ARN }),
    ListRealtimeLogConfigs: () => plain.listRealtimeLogConfigs({}),
  };
  for (const [action, call] of Object.entries(calls)) {
    const error = await failure(call());
    expectError(error, AwsPermissionError, denied);
    expect(error.message).toContain(
      `is not authorized to perform: cloudfront:${action}`,
    );
  }
  const read = await cloudfront.getRealtimeLogConfig({ Name });
  expect(read.RealtimeLogConfig!.SamplingRate).toBe(5);
});

test("CreateRealtimeLogConfig and UpdateRealtimeLogConfig need iam:PassRole on the endpoint's role", async () => {
  const actions = [
    "cloudfront:CreateRealtimeLogConfig",
    "cloudfront:UpdateRealtimeLogConfig",
    "cloudfront:GetRealtimeLogConfig",
  ];
  const without = clientAllowing(actions);
  const withPassRole = clientAllowing([...actions, "iam:PassRole"]);
  const account = await accountId();
  const role = `arn:aws:iam::${account}:role/bp-rlc-role`;
  const EndPoints = await endpoint();
  const Name = configName();
  create.track(Name);
  const input: CreateRealtimeLogConfigInput = {
    Name,
    SamplingRate: 5,
    Fields: ["timestamp"],
    EndPoints,
  };
  const refusedCreate = await failure(without.createRealtimeLogConfig(input));
  expectError(refusedCreate, AwsPermissionError, denied);
  expect(refusedCreate.message).toContain(`iam:PassRole on resource: ${role}`);
  await withPassRole.createRealtimeLogConfig(input);
  const refusedUpdate = await failure(
    without.updateRealtimeLogConfig({ Name, EndPoints }),
  );
  expectError(refusedUpdate, AwsPermissionError, denied);
  expect(refusedUpdate.message).toContain(`iam:PassRole on resource: ${role}`);
  // An update that leaves EndPoints out doesn't pass the role.
  const updated = await without.updateRealtimeLogConfig({
    Name,
    SamplingRate: 6,
  });
  expect(updated.RealtimeLogConfig!.SamplingRate).toBe(6);
});
