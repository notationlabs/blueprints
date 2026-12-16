import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import {
  cloudfront,
  connectionGroups,
  retrying,
  withoutMetadata,
} from "./helpers.ts";

const group = connectionGroups();

test("CreateConnectionGroup with only Name answers the group with Ipv6Enabled and Enabled true, IsDefault false, Status InProgress, a RoutingEndpoint under cloudfront.net and the ARN of its Id, and leaves out AnycastIpListId, ViewerFallback and Tags", async () => {
  const created = withoutMetadata(await group("create"));
  const sent = created.ConnectionGroup!;
  expect(Object.keys(sent).sort()).toEqual(
    [
      "Arn",
      "CreatedTime",
      "Enabled",
      "Id",
      "IsDefault",
      "Ipv6Enabled",
      "LastModifiedTime",
      "Name",
      "RoutingEndpoint",
      "Status",
    ].sort(),
  );
  expect(sent.Id).toMatch(/^cg_[A-Za-z0-9]{27}$/);
  expect(sent.Arn).toMatch(
    new RegExp(`^arn:aws:cloudfront::\\d{12}:connection-group/${sent.Id}$`),
  );
  expect(sent.RoutingEndpoint).toMatch(/^d[a-z0-9]+\.cloudfront\.net$/);
  expect(sent.Ipv6Enabled).toBe(true);
  expect(sent.Enabled).toBe(true);
  expect(sent.IsDefault).toBe(false);
  expect(sent.Status).toBe("InProgress");
  expect(sent.LastModifiedTime).toEqual(sent.CreatedTime);
  expect(created.ETag).toMatch(/^E[A-Z0-9]+$/);
});

test("GetConnectionGroup reads the group at once by its Id, its Name and its Arn, GetConnectionGroupByRoutingEndpoint by its RoutingEndpoint, and ListConnectionGroups lists it with its ETag", async () => {
  const created = await group("read");
  const sent = created.ConnectionGroup!;
  const expected = withoutMetadata(created);
  for (const Identifier of [sent.Id, sent.Name, sent.Arn]) {
    expect(
      withoutMetadata(
        await retrying(() => cloudfront.getConnectionGroup({ Identifier })),
      ),
    ).toEqual(expected);
  }
  expect(
    withoutMetadata(
      await retrying(() =>
        cloudfront.getConnectionGroupByRoutingEndpoint({
          RoutingEndpoint: sent.RoutingEndpoint,
        }),
      ),
    ),
  ).toEqual(expected);
  const listed = [];
  let Marker: string | undefined;
  do {
    const page = await retrying(() =>
      cloudfront.listConnectionGroups({ Marker }),
    );
    listed.push(...(page.ConnectionGroups ?? []));
    Marker = page.NextMarker;
  } while (Marker);
  const entry = listed.find((item) => item.Id === sent.Id);
  const { Ipv6Enabled, ...summary } = sent;
  expect(entry).toEqual({ ...summary, ETag: created.ETag });
});

test("CreateConnectionGroup with Ipv6Enabled and Enabled false answers them, and GetConnectionGroup reads them", async () => {
  const created = await group("flags", { Ipv6Enabled: false, Enabled: false });
  expect(created.ConnectionGroup!.Ipv6Enabled).toBe(false);
  expect(created.ConnectionGroup!.Enabled).toBe(false);
  const read = await retrying(() =>
    cloudfront.getConnectionGroup({ Identifier: created.ConnectionGroup!.Id }),
  );
  expect(read.ConnectionGroup!.Ipv6Enabled).toBe(false);
  expect(read.ConnectionGroup!.Enabled).toBe(false);
});

test("a new connection group reaches Deployed without other changes and returns to InProgress when updated", async () => {
  const created = await group("deploy", { Enabled: false });
  const Identifier = created.ConnectionGroup!.Id;
  const start = Date.now();
  let read;
  for (;;) {
    read = withoutMetadata(
      await retrying(() => cloudfront.getConnectionGroup({ Identifier })),
    );
    if (read.ConnectionGroup!.Status !== "InProgress") break;
    expect(Date.now() - start).toBeLessThan(540_000);
    await sleep(10_000);
  }
  console.log(`Deployed after ${Math.round((Date.now() - start) / 1000)}s`);
  expect(read.ConnectionGroup!.Status).toBe("Deployed");
  expect(read).toEqual({
    ...withoutMetadata(created),
    ConnectionGroup: { ...created.ConnectionGroup!, Status: "Deployed" },
  });
  const updated = await retrying(() =>
    cloudfront.updateConnectionGroup({
      Id: Identifier,
      IfMatch: read.ETag,
      Ipv6Enabled: false,
    }),
  );
  expect(updated.ConnectionGroup!.Ipv6Enabled).toBe(false);
  expect(updated.ConnectionGroup!.Status).toBe("InProgress");
});
