import { expect, test } from "vitest";
import { cloudfront, policies, readConfig } from "./helpers.ts";

const create = policies();

test("CloudFront keeps SamplingRate to four decimal places, cutting off the rest: 33.3333 and 0.0001 are kept, 12.3456 is read back as 12.3455 and 0.00005 as 0", async () => {
  const created = await create({
    ServerTimingHeadersConfig: { Enabled: true, SamplingRate: 33.3333 },
  });
  const { Id } = created.ResponseHeadersPolicy;
  const { Name } = created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig;
  expect(
    created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig
      .ServerTimingHeadersConfig,
  ).toEqual({ Enabled: true, SamplingRate: 33.3333 });
  let etag = created.ETag;
  for (const [sent, kept] of [
    [0.0001, 0.0001],
    [12.3456, 12.3455],
    [0.00005, 0],
  ] as const) {
    const updated = await cloudfront.updateResponseHeadersPolicy({
      Id,
      IfMatch: etag,
      ResponseHeadersPolicyConfig: {
        Name,
        ServerTimingHeadersConfig: { Enabled: true, SamplingRate: sent },
      },
    });
    etag = updated.ETag;
    expect(
      updated.ResponseHeadersPolicy.ResponseHeadersPolicyConfig
        .ServerTimingHeadersConfig,
    ).toEqual({ Enabled: true, SamplingRate: kept });
    expect((await readConfig(Id)).ServerTimingHeadersConfig).toEqual({
      Enabled: true,
      SamplingRate: kept,
    });
  }
});

test("CloudFront drops the SamplingRate of a ServerTimingHeadersConfig whose Enabled is false, on create and on update", async () => {
  const created = await create({
    ServerTimingHeadersConfig: { Enabled: false, SamplingRate: 10 },
  });
  const { Id } = created.ResponseHeadersPolicy;
  const { Name } = created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig;
  expect(
    created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig
      .ServerTimingHeadersConfig,
  ).toEqual({ Enabled: false });
  expect((await readConfig(Id)).ServerTimingHeadersConfig).toEqual({
    Enabled: false,
  });
  const updated = await cloudfront.updateResponseHeadersPolicy({
    Id,
    IfMatch: created.ETag,
    ResponseHeadersPolicyConfig: {
      Name,
      ServerTimingHeadersConfig: { Enabled: false, SamplingRate: 20 },
    },
  });
  expect(
    updated.ResponseHeadersPolicy.ResponseHeadersPolicyConfig
      .ServerTimingHeadersConfig,
  ).toEqual({ Enabled: false });
  expect((await readConfig(Id)).ServerTimingHeadersConfig).toEqual({
    Enabled: false,
  });
});
