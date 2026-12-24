import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  failure,
  invalidArgument,
  malformed,
  stores,
  waitReady,
} from "./helpers.ts";

const store = stores();

// Every store of the account, read a page of `MaxItems` at a time.
async function listAll(MaxItems?: number, Status?: string) {
  const pages = [];
  let Marker: string | undefined;
  do {
    const { KeyValueStoreList } = await cloudfront.listKeyValueStores({
      Marker,
      MaxItems,
      Status: Status as never,
    });
    pages.push(KeyValueStoreList!);
    Marker = KeyValueStoreList!.NextMarker;
  } while (Marker);
  return pages;
}

test("ListKeyValueStores pages with MaxItems and NextMarker, and leaves NextMarker out of the last page", async () => {
  const a = await store();
  const b = await store();
  const pages = await listAll(1);
  expect(pages.length).toBeGreaterThanOrEqual(2);
  for (const page of pages) {
    expect(page.MaxItems).toBe(1);
    expect(page.Quantity).toBe(page.Items!.length);
    expect(page.Items!.length).toBeLessThanOrEqual(1);
  }
  expect(pages.slice(0, -1).every((page) => page.NextMarker)).toBe(true);
  expect(pages.at(-1)!).not.toHaveProperty("NextMarker");
  const names = pages.flatMap((page) => page.Items!.map((item) => item.Name));
  expect(names).toContain(a.KeyValueStore.Name);
  expect(names).toContain(b.KeyValueStore.Name);
  expect(new Set(names).size).toBe(names.length);
  const [whole] = await listAll();
  expect(whole.MaxItems).toBe(100);
});

test("ListKeyValueStores with Status lists only the stores with that status", async () => {
  const ready = (await store()).KeyValueStore.Name;
  await waitReady(ready);
  // A new store is PROVISIONING for a few seconds. The lists count only when
  // it is still PROVISIONING after them; otherwise the test tries a new store.
  for (let attempt = 1; ; attempt++) {
    const provisioning = (await store()).KeyValueStore.Name;
    const [inProvisioning, inReady] = await Promise.all(
      ["PROVISIONING", "READY"].map(async (Status) =>
        (await listAll(undefined, Status)).flatMap((page) => page.Items!),
      ),
    );
    const after = await cloudfront.describeKeyValueStore({
      Name: provisioning,
    });
    if (after.KeyValueStore.Status !== "PROVISIONING") {
      expect(attempt).toBeLessThan(3);
      continue;
    }
    for (const [Status, items, mine, other] of [
      ["PROVISIONING", inProvisioning!, provisioning, ready],
      ["READY", inReady!, ready, provisioning],
    ] as const) {
      expect(items.every((item) => item.Status === Status)).toBe(true);
      const names = items.map((item) => item.Name);
      expect(names).toContain(mine);
      expect(names).not.toContain(other);
    }
    return;
  }
});

test("ListKeyValueStores answers each store without its Comment", async () => {
  const created = await store({ Comment: "listed" });
  const { answer } = await waitReady(created.KeyValueStore.Name);
  expect(answer.KeyValueStore.Comment).toBe("listed");
  const items = (await listAll()).flatMap((page) => page.Items!);
  const item = items.find((item) => item.Name === created.KeyValueStore.Name);
  expect(item).toEqual({
    Name: created.KeyValueStore.Name,
    Id: created.KeyValueStore.Id,
    ARN: created.KeyValueStore.ARN,
    Status: "READY",
    LastModifiedTime: answer.KeyValueStore.LastModifiedTime,
  });
});

test("ListKeyValueStores with a Status that isn't a status is refused with InvalidArgument 400, and with MaxItems 0 with MalformedXML 400", async () => {
  const error = await failure(
    cloudfront.listKeyValueStores({ Status: "DELETED" as never }),
  );
  expectError(error, AwsInvalidInputError, invalidArgument);
  expect(error.message).toBe(
    "The request contains an invalid KeyValueStore marker.",
  );
  const zero = await failure(cloudfront.listKeyValueStores({ MaxItems: 0 }));
  expectError(zero, AwsInvalidInputError, malformed);
  expect(zero.message).toBe(
    "1 validation error detected: Value '0' at 'maxResults' failed to satisfy constraint: Member must have value greater than or equal to 1",
  );
});
