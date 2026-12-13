import { expect, test } from "vitest";
import { stores, waitReady } from "../key-value-store/helpers.ts";
import {
  cloudfront,
  config,
  connectionFunctions,
  unthrottled,
} from "./helpers.ts";

// Vitest runs the afterAll hooks in reverse order: the functions are deleted
// before the store that one of them uses.
const store = stores();
const fn = connectionFunctions();

test("ListConnectionFunctions answers each function's Name, Id, ARN, Runtime, key value store, Stage, CreatedTime and LastModifiedTime without its Comment or Status, and pages with MaxItems and NextMarker", async () => {
  const { KeyValueStore } = await store();
  await waitReady(KeyValueStore.Name);
  const KeyValueStoreAssociations = {
    Quantity: 1,
    Items: [{ KeyValueStoreARN: KeyValueStore.ARN }],
  };
  const created = [];
  for (let i = 0; i < 3; i++) {
    created.push(
      await fn({
        ConnectionFunctionConfig: {
          ...config(`listed ${i}`),
          ...(i === 0 && { KeyValueStoreAssociations }),
        },
      }),
    );
  }
  const found = new Map<string, unknown>();
  let Marker: string | undefined;
  let pages = 0;
  for (;;) {
    const page = await unthrottled(() =>
      cloudfront.listConnectionFunctions({ MaxItems: 2, Marker }),
    );
    pages++;
    const items = page.ConnectionFunctions ?? [];
    expect(items.length).toBeLessThanOrEqual(2);
    for (const item of items) found.set(item.Id, item);
    if (!page.NextMarker) break;
    // A page with a NextMarker is full.
    expect(items.length).toBe(2);
    Marker = page.NextMarker;
  }
  expect(pages).toBeGreaterThanOrEqual(2);
  for (const { ConnectionFunctionSummary: summary } of created) {
    expect(found.get(summary.Id)).toEqual({
      Name: summary.Name,
      Id: summary.Id,
      ConnectionFunctionConfig: {
        Runtime: "cloudfront-js-2.0",
        ...(summary === created[0]!.ConnectionFunctionSummary && {
          KeyValueStoreAssociations,
        }),
      },
      ConnectionFunctionArn: summary.ConnectionFunctionArn,
      Stage: "DEVELOPMENT",
      CreatedTime: summary.CreatedTime,
      LastModifiedTime: expect.any(Date),
    });
  }
});
