import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  config,
  cors,
  failure,
  FIRST_ETAG,
  noHeaderConfig,
  policies,
  readConfig,
} from "./helpers.ts";

const create = policies();

test("UpdateResponseHeadersPolicy replaces the config: it removes each header config that the request leaves out, keeps Comment when the request leaves it out, and answers with the new config, which the reads return at once", async () => {
  const created = await create({
    Comment: "kept",
    CorsConfig: cors(),
    SecurityHeadersConfig: { ContentTypeOptions: { Override: true } },
    CustomHeadersConfig: {
      Quantity: 1,
      Items: [{ Header: "x-a", Value: "a", Override: true }],
    },
    RemoveHeadersConfig: { Quantity: 1, Items: [{ Header: "Server" }] },
  });
  const { Id } = created.ResponseHeadersPolicy;
  const { Name } = created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig;
  const updated = await cloudfront.updateResponseHeadersPolicy({
    Id,
    IfMatch: created.ETag,
    ResponseHeadersPolicyConfig: {
      Name,
      ServerTimingHeadersConfig: { Enabled: true, SamplingRate: 10 },
    },
  });
  const expected = {
    Name,
    Comment: "kept",
    ServerTimingHeadersConfig: { Enabled: true, SamplingRate: 10 },
  };
  expect(updated.ResponseHeadersPolicy.ResponseHeadersPolicyConfig).toEqual(
    expected,
  );
  expect(await readConfig(Id)).toEqual(expected);
  expect(
    (await cloudfront.getResponseHeadersPolicy({ Id })).ResponseHeadersPolicy
      .ResponseHeadersPolicyConfig,
  ).toEqual(expected);

  // A second update that leaves out ServerTimingHeadersConfig removes it too.
  const again = await cloudfront.updateResponseHeadersPolicy({
    Id,
    IfMatch: updated.ETag,
    ResponseHeadersPolicyConfig: { Name, RemoveHeadersConfig: { Quantity: 0 } },
  });
  const last = {
    Name,
    Comment: "kept",
    RemoveHeadersConfig: { Quantity: 0, Items: [] },
  };
  expect(again.ResponseHeadersPolicy.ResponseHeadersPolicyConfig).toEqual(last);
  expect(await readConfig(Id)).toEqual(last);
});

test("UpdateResponseHeadersPolicy with an empty Comment sets Comment to an empty string, which the reads return", async () => {
  const created = await create({ Comment: "a comment" });
  const { Id } = created.ResponseHeadersPolicy;
  const { Name } = created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig;
  const updated = await cloudfront.updateResponseHeadersPolicy({
    Id,
    IfMatch: created.ETag,
    ResponseHeadersPolicyConfig: config({ Name, Comment: "" }),
  });
  expect(
    updated.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Comment,
  ).toBe("");
  expect((await readConfig(Id)).Comment).toBe("");
});

test("UpdateResponseHeadersPolicy changes Name, and the policy keeps its Id", async () => {
  const created = await create();
  const { Id } = created.ResponseHeadersPolicy;
  const Name = name("renamed");
  const updated = await cloudfront.updateResponseHeadersPolicy({
    Id,
    IfMatch: created.ETag,
    ResponseHeadersPolicyConfig: config({ Name }),
  });
  expect(updated.ResponseHeadersPolicy.Id).toBe(Id);
  expect(updated.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name).toBe(
    Name,
  );
  const read = await cloudfront.getResponseHeadersPolicy({ Id });
  expect(read.ResponseHeadersPolicy.Id).toBe(Id);
  expect(read.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name).toBe(
    Name,
  );
});

test("UpdateResponseHeadersPolicy to the name of another policy is refused with ResponseHeadersPolicyAlreadyExists, and the policy keeps its name", async () => {
  const taken = await create();
  const other = await create();
  const { Id } = other.ResponseHeadersPolicy;
  const before = other.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name;
  expectError(
    await failure(
      cloudfront.updateResponseHeadersPolicy({
        Id,
        IfMatch: other.ETag,
        ResponseHeadersPolicyConfig: config({
          Name: taken.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name,
        }),
      }),
    ),
    AwsAlreadyExistsError,
    {
      kind: "already exists",
      code: "ResponseHeadersPolicyAlreadyExists",
      status: 409,
      message:
        "Another response headers policy with the same name already exists within the aws account.",
    },
  );
  expect((await readConfig(Id)).Name).toBe(before);
});

test("each UpdateResponseHeadersPolicy, even one that changes nothing, answers a new ETag and LastModifiedTime, which the reads return", async () => {
  const created = await create();
  const { Id, LastModifiedTime: first } = created.ResponseHeadersPolicy;
  const sent = created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig;
  expect(created.ETag).toBe(FIRST_ETAG);
  const etags = [created.ETag];
  const times = [first.getTime()];
  let etag = created.ETag;
  for (let i = 0; i < 2; i++) {
    const updated = await cloudfront.updateResponseHeadersPolicy({
      Id,
      IfMatch: etag,
      ResponseHeadersPolicyConfig: sent,
    });
    expect(updated.ResponseHeadersPolicy.ResponseHeadersPolicyConfig).toEqual(
      sent,
    );
    etag = updated.ETag;
    etags.push(etag);
    times.push(updated.ResponseHeadersPolicy.LastModifiedTime.getTime());
    const read = await cloudfront.getResponseHeadersPolicy({ Id });
    expect(read.ETag).toBe(etag);
    expect(read.ResponseHeadersPolicy.LastModifiedTime.getTime()).toBe(
      times.at(-1),
    );
    expect((await cloudfront.getResponseHeadersPolicyConfig({ Id })).ETag).toBe(
      etag,
    );
  }
  expect(new Set(etags).size).toBe(3);
  expect(times[1]).toBeGreaterThan(times[0]!);
  expect(times[2]).toBeGreaterThan(times[1]!);
});

test("UpdateResponseHeadersPolicy without any of the five header configs is refused with InvalidArgument, and the policy is unchanged", async () => {
  const created = await create({ Comment: "before" });
  const { Id } = created.ResponseHeadersPolicy;
  const sent = created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig;
  expectError(
    await failure(
      cloudfront.updateResponseHeadersPolicy({
        Id,
        IfMatch: created.ETag,
        ResponseHeadersPolicyConfig: { Name: sent.Name, Comment: "after" },
      }),
    ),
    AwsInvalidInputError,
    {
      ...noHeaderConfig,
      // UpdateResponseHeadersPolicy's message says Server-Timing headers,
      // and CreateResponseHeadersPolicy's says Server Timing Headers.
      message:
        "The parameter Response Headers Config  requires atleast one of CORS, Security Headers, Remove Headers, Server-Timing headers or Custom Headers.",
    },
  );
  expect(await readConfig(Id)).toEqual(sent);
});

test("UpdateResponseHeadersPolicy refuses the config that GetResponseHeadersPolicyConfig returns for a policy with only some security headers with MalformedXML, because of the empty objects of the others, and accepts it without them", async () => {
  const created = await create({
    SecurityHeadersConfig: {
      FrameOptions: { Override: true, FrameOption: "DENY" },
    },
  });
  const { Id } = created.ResponseHeadersPolicy;
  const read = await cloudfront.getResponseHeadersPolicyConfig({ Id });
  const sent = read.ResponseHeadersPolicyConfig;
  expect(sent.SecurityHeadersConfig?.ReferrerPolicy).toEqual({});

  const error = await failure(
    cloudfront.updateResponseHeadersPolicy({
      Id,
      IfMatch: read.ETag,
      ResponseHeadersPolicyConfig: sent,
    }),
  );
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "MalformedXML",
    status: 400,
    message:
      "{count} validation errors detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.{path}' failed to satisfy constraint: Member must not be null{rest}",
  });
  expect(await cloudfront.getResponseHeadersPolicyConfig({ Id })).toMatchObject(
    { ETag: read.ETag },
  );

  // Without the empty objects, the same config is accepted.
  const updated = await cloudfront.updateResponseHeadersPolicy({
    Id,
    IfMatch: read.ETag,
    ResponseHeadersPolicyConfig: {
      ...sent,
      SecurityHeadersConfig: {
        FrameOptions: sent.SecurityHeadersConfig!.FrameOptions,
      },
    },
  });
  expect(
    updated.ResponseHeadersPolicy.ResponseHeadersPolicyConfig
      .SecurityHeadersConfig?.FrameOptions,
  ).toEqual({ Override: true, FrameOption: "DENY" });
});
