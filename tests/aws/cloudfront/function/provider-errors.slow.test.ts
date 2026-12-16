import { test } from "vitest";
import { AwsError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { stores, waitReady } from "../key-value-store/helpers.ts";
import { bytes, cloudfront, failure, functions } from "./helpers.ts";

const store = stores();
const fn = functions();

test("ListFunctions returns InternalError 500 for the marker garbage", async () => {
  expectError(
    await failure(cloudfront.listFunctions({ Marker: "garbage" })),
    AwsError,
    { code: "InternalError", status: 500 },
  );
});

test("TestFunction returns ServiceUnavailable 503 for an empty JSON object", async () => {
  const { FunctionSummary, ETag } = await fn();
  expectError(
    await failure(
      cloudfront.testFunction({
        Name: FunctionSummary!.Name,
        IfMatch: ETag,
        EventObject: bytes("{}"),
      }),
    ),
    AwsError,
    { code: "ServiceUnavailable", status: 503 },
  );
});

test("CreateFunction returns InternalError 500 for one key value store with Quantity 2 or 0", async () => {
  const { KeyValueStore } = await store();
  await waitReady(KeyValueStore.Name);
  for (const Quantity of [2, 0]) {
    const KeyValueStoreAssociations = {
      Quantity,
      Items: [{ KeyValueStoreARN: KeyValueStore.ARN }],
    };
    expectError(
      await failure(
        fn({
          FunctionConfig: {
            Comment: "",
            Runtime: "cloudfront-js-2.0",
            KeyValueStoreAssociations,
          },
        }),
      ),
      AwsError,
      { code: "InternalError", status: 500 },
    );
  }
});
