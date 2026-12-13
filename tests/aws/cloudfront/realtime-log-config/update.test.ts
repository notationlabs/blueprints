import { expect, test } from "vitest";
import { cloudfront, configs, endpoint } from "./helpers.ts";

const create = configs();

test("UpdateRealtimeLogConfig changes SamplingRate, Fields and EndPoints, answers with the new configuration, and GetRealtimeLogConfig returns it at once", async () => {
  const { Name, ARN } = (await create()).RealtimeLogConfig!;
  const EndPoints = await endpoint("bp-rlc-other-stream", "bp-rlc-other-role");
  const config = {
    ARN,
    Name,
    SamplingRate: 99,
    Fields: ["c-ip", "asn"],
    EndPoints,
  };
  const updated = await cloudfront.updateRealtimeLogConfig({
    Name,
    SamplingRate: 99,
    Fields: ["c-ip", "asn"],
    EndPoints,
  });
  expect(updated.RealtimeLogConfig).toEqual(config);
  expect(
    (await cloudfront.getRealtimeLogConfig({ Name })).RealtimeLogConfig,
  ).toEqual(config);
});

test("UpdateRealtimeLogConfig keeps SamplingRate, Fields and EndPoints when it leaves them out or sends them as empty lists", async () => {
  const created = (
    await create({ SamplingRate: 12, Fields: ["timestamp", "sc-status"] })
  ).RealtimeLogConfig!;
  const { Name, ARN } = created;
  const EndPoints = await endpoint("bp-rlc-other-stream");

  // Only SamplingRate: Fields and EndPoints are kept.
  await cloudfront.updateRealtimeLogConfig({ Name, SamplingRate: 13 });
  expect(
    (await cloudfront.getRealtimeLogConfig({ Name })).RealtimeLogConfig,
  ).toEqual({ ...created, SamplingRate: 13 });

  // Only Fields: SamplingRate and EndPoints are kept.
  await cloudfront.updateRealtimeLogConfig({ ARN, Fields: ["asn"] });
  expect(
    (await cloudfront.getRealtimeLogConfig({ Name })).RealtimeLogConfig,
  ).toEqual({ ...created, SamplingRate: 13, Fields: ["asn"] });

  // Only EndPoints: SamplingRate and Fields are kept.
  await cloudfront.updateRealtimeLogConfig({ Name, EndPoints });
  const changed = { ...created, SamplingRate: 13, Fields: ["asn"], EndPoints };
  expect(
    (await cloudfront.getRealtimeLogConfig({ Name })).RealtimeLogConfig,
  ).toEqual(changed);

  // Empty lists of Fields and EndPoints keep them.
  await cloudfront.updateRealtimeLogConfig({ Name, Fields: [], EndPoints: [] });
  expect(
    (await cloudfront.getRealtimeLogConfig({ Name })).RealtimeLogConfig,
  ).toEqual(changed);

  // Nothing but the name: everything is kept.
  await cloudfront.updateRealtimeLogConfig({ Name });
  expect(
    (await cloudfront.getRealtimeLogConfig({ Name })).RealtimeLogConfig,
  ).toEqual(changed);
});
