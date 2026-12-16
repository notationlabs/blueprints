import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, configs, failure, invalidArgument } from "./helpers.ts";

const create = configs();

test("ListRealtimeLogConfigs pages with MaxItems and Marker: each page but the last has IsTruncated and a NextMarker, the name of its last configuration", async () => {
  const names = [];
  for (let i = 0; i < 3; i++)
    names.push((await create()).RealtimeLogConfig!.Name!);
  const listed: string[] = [];
  let Marker: string | undefined;
  for (;;) {
    const page = (
      await cloudfront.listRealtimeLogConfigs({ MaxItems: 2, Marker })
    ).RealtimeLogConfigs!;
    expect(page.MaxItems).toBe(2);
    expect(page.Marker).toBe(Marker ?? "");
    const items = page.Items ?? [];
    expect(items.length).toBeLessThanOrEqual(2);
    listed.push(...items.map((item) => item.Name!));
    if (!page.IsTruncated) {
      expect(page.NextMarker).toBeUndefined();
      break;
    }
    expect(page.NextMarker).toBe(items.at(-1)!.Name);
    Marker = page.NextMarker;
  }
  expect(listed).toEqual(expect.arrayContaining(names));
  expect(new Set(listed).size).toBe(listed.length);
});

test("ListRealtimeLogConfigs with an unknown Marker is refused with InvalidArgument 'The request contains an invalid real-time log marker.'", async () => {
  expectError(
    await failure(
      cloudfront.listRealtimeLogConfigs({ Marker: "bp-no-such-marker" }),
    ),
    AwsInvalidInputError,
    invalidArgument("The request contains an invalid real-time log marker."),
  );
});
