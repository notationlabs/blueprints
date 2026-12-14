import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  DOCUMENTED_FIELDS,
  cloudfront,
  configs,
  failure,
  invalidArgument,
} from "./helpers.ts";

const create = configs();

// The order in which CloudFront lists the fields, whatever the order of the
// request. It is the docs' order, except that viewer-request-log-data and
// viewer-response-log-data come after cs-headers-count.
const CLOUDFRONT_ORDER = [
  ...DOCUMENTED_FIELDS.slice(
    0,
    DOCUMENTED_FIELDS.indexOf("cs-headers-count") + 1,
  ),
  "viewer-request-log-data",
  "viewer-response-log-data",
  ...DOCUMENTED_FIELDS.slice(
    DOCUMENTED_FIELDS.indexOf("cs-headers-count") + 1,
    DOCUMENTED_FIELDS.indexOf("viewer-request-log-data"),
  ),
];

test("CreateRealtimeLogConfig accepts all 71 documented fields at once, and every answer, of Create, Get, Update and List, lists them in CloudFront's order, not the request's", async () => {
  expect(CLOUDFRONT_ORDER).toHaveLength(71);
  const created = await create({ Fields: [...DOCUMENTED_FIELDS].reverse() });
  expect(created.RealtimeLogConfig!.Fields).toEqual(CLOUDFRONT_ORDER);
  const { Name } = created.RealtimeLogConfig!;
  let listed;
  let Marker: string | undefined;
  do {
    const page = (await cloudfront.listRealtimeLogConfigs({ Marker }))
      .RealtimeLogConfigs!;
    listed ??= page.Items?.find((item) => item.Name === Name);
    Marker = page.NextMarker;
  } while (Marker && !listed);
  expect(listed!.Fields).toEqual(CLOUDFRONT_ORDER);
  const read = await cloudfront.getRealtimeLogConfig({ Name });
  expect(read.RealtimeLogConfig!.Fields).toEqual(CLOUDFRONT_ORDER);
  const updated = await cloudfront.updateRealtimeLogConfig({
    Name,
    Fields: ["sc-status", "asn", "timestamp"],
  });
  expect(updated.RealtimeLogConfig!.Fields).toEqual([
    "timestamp",
    "sc-status",
    "asn",
  ]);
});

test("Fields may repeat a field and have more than 40 entries: 500 entries of one field are accepted and returned", async () => {
  const fields = Array<"asn">(500).fill("asn");
  const created = await create({ Fields: fields });
  expect(created.RealtimeLogConfig!.Fields).toEqual(fields);
  const read = await cloudfront.getRealtimeLogConfig({
    Name: created.RealtimeLogConfig!.Name,
  });
  expect(read.RealtimeLogConfig!.Fields).toEqual(fields);
});

test("a field name that CloudFront doesn't know, or in another letter case, is refused with InvalidArgument by CreateRealtimeLogConfig and UpdateRealtimeLogConfig", async () => {
  for (const field of ["Timestamp", "no-such-field"]) {
    expectError(
      await failure(create({ Fields: ["timestamp", field as never] })),
      AwsInvalidInputError,
      invalidArgument(
        `The parameter Fields contains an invalid "${field}" field.`,
      ),
    );
  }
  const { Name } = (await create()).RealtimeLogConfig!;
  expectError(
    await failure(
      cloudfront.updateRealtimeLogConfig({
        Name,
        Fields: ["Timestamp" as never],
      }),
    ),
    AwsInvalidInputError,
    invalidArgument("Invalid parameter received. Fields"),
  );
  const read = await cloudfront.getRealtimeLogConfig({ Name });
  expect(read.RealtimeLogConfig!.Fields).toEqual(["timestamp"]);
});

test("CreateRealtimeLogConfig with an empty Fields list is refused with InvalidArgument 'The parameter Fields must contain at least one field.'", async () => {
  expectError(
    await failure(create({ Fields: [] })),
    AwsInvalidInputError,
    invalidArgument("The parameter Fields must contain at least one field."),
  );
});
