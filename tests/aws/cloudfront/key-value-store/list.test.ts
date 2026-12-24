import { expect, test } from "vitest";
import {
  AwsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  client,
  failure,
  listed,
  resources,
  settled,
  violates,
} from "../kv-helpers.ts";

const { create } = resources();
const list = async (input = {}) =>
  (await client.listKeyValueStores(input)).KeyValueStoreList;

test("ListKeyValueStores pages by an opaque marker, filters by status, and caps pages at 100", async () => {
  const made = await Promise.all([create(), create(), create()]);
  const names = made.map(({ KeyValueStore }) => KeyValueStore.Name);
  const provisioning = await listed({ Status: "PROVISIONING" });
  expect(provisioning.map((item) => item.Name)).toEqual(
    expect.arrayContaining(names),
  );
  await Promise.all(names.map(settled));

  const seen: string[] = [];
  let Marker: string | undefined;
  do {
    const page = await list({ MaxItems: 1, Status: "READY", Marker });
    expect(page).toMatchObject({ MaxItems: 1, Quantity: page.Items.length });
    expect(page.Items.length).toBeLessThanOrEqual(1);
    for (const { Status } of page.Items) expect(Status).toBe("READY");
    seen.push(...page.Items.map((item) => item.Name));
    Marker = page.NextMarker;
  } while (Marker);
  expect(seen).toEqual(expect.arrayContaining(names));
  expect(new Set(seen).size).toBe(seen.length);

  const first = await list({ MaxItems: 1 });
  const rest = await list({
    Marker: first.NextMarker,
    MaxItems: 2,
    Status: "READY",
  });
  expect(rest.Items).toHaveLength(2);
  expect(rest.Items.map((item) => item.Name)).not.toContain(
    first.Items[0]!.Name,
  );

  const all = await list();
  expect(all).toMatchObject({ MaxItems: 100, Quantity: all.Items.length });
  expect((await list({ MaxItems: 101 })).MaxItems).toBe(100);
  const none = await listed({ Status: "PROVISIONING" });
  expect(none.map((item) => item.Name)).not.toEqual(
    expect.arrayContaining([names[0]]),
  );
});

test("ListKeyValueStores refuses other statuses, a page size below 1 and a marker that it didn't return", async () => {
  for (const Status of ["ready", "Import failed", "FAILED"])
    expectError(
      await failure(client.listKeyValueStores({ Status } as never)),
      AwsInvalidInputError,
      {
        code: "InvalidArgument",
        status: 400,
        message: "The request contains an invalid KeyValueStore marker.",
      },
    );
  expectError(
    await failure(client.listKeyValueStores({ MaxItems: 0 })),
    AwsInvalidInputError,
    {
      code: "MalformedXML",
      status: 400,
      message: violates(
        "Value '0' at 'maxResults' failed to satisfy constraint: Member must have value greater than or equal to 1",
      ),
    },
  );
  expectError(
    await failure(client.listKeyValueStores({ MaxItems: -1 })),
    AwsInvalidInputError,
    {
      code: "InvalidArgument",
      status: 400,
      message: "MaxItems must be a non-zero positive integer.",
    },
  );
  expectError(
    await failure(client.listKeyValueStores({ Marker: "bogus" })),
    AwsError,
    { code: "InternalError", status: 500, message: "UnknownError" },
  );
});
