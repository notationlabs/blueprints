import { expect, test } from "vitest";
import {
  accountId,
  cloudfront,
  configName,
  configs,
  endpoint,
  withoutMetadata,
} from "./helpers.ts";

const create = configs();

test("CreateRealtimeLogConfig answers 201 with the configuration and its ARN, built from the account and the name, and GetRealtimeLogConfig by Name or by ARN and ListRealtimeLogConfigs return the same at once", async () => {
  const Name = configName();
  const EndPoints = await endpoint();
  const created = await create({
    Name,
    SamplingRate: 42,
    Fields: ["timestamp", "sc-status"],
    EndPoints,
  });
  expect(
    (created as { $metadata?: { httpStatusCode?: number } }).$metadata
      ?.httpStatusCode,
  ).toBe(201);
  const ARN = `arn:aws:cloudfront::${await accountId()}:realtime-log-config/${Name}`;
  const config = {
    ARN,
    Name,
    SamplingRate: 42,
    EndPoints,
    Fields: ["timestamp", "sc-status"],
  };
  expect(withoutMetadata(created)).toEqual({ RealtimeLogConfig: config });
  expect(
    withoutMetadata(await cloudfront.getRealtimeLogConfig({ Name })),
  ).toEqual({
    RealtimeLogConfig: config,
  });
  expect(
    withoutMetadata(await cloudfront.getRealtimeLogConfig({ ARN })),
  ).toEqual({
    RealtimeLogConfig: config,
  });
  expect(
    withoutMetadata(await cloudfront.getRealtimeLogConfig({ Name, ARN })),
  ).toEqual({ RealtimeLogConfig: config });
  const listed = [];
  let Marker: string | undefined;
  do {
    const page = await cloudfront.listRealtimeLogConfigs({ Marker });
    listed.push(...(page.RealtimeLogConfigs!.Items ?? []));
    Marker = page.RealtimeLogConfigs!.NextMarker;
  } while (Marker);
  expect(listed.find((item) => item.Name === Name)).toEqual(config);
});
