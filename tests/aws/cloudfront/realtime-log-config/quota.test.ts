import { expect, test } from "vitest";
import { AwsQuotaExceededError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, configs, failure, unthrottled } from "./helpers.ts";

const create = configs();

test("CreateRealtimeLogConfig is refused with TooManyRealtimeLogConfigs 400 once the account has 150 configurations", async () => {
  let existing = 0;
  let Marker: string | undefined;
  do {
    const page = (await cloudfront.listRealtimeLogConfigs({ Marker }))
      .RealtimeLogConfigs!;
    existing += page.Items?.length ?? 0;
    Marker = page.NextMarker;
  } while (Marker);
  expect(existing).toBeLessThan(150);
  // The configurations are made one at a time, so that the lanes that share
  // the account's rate limits aren't throttled.
  for (let i = existing; i < 150; i++) await unthrottled(() => create());
  expectError(await failure(create()), AwsQuotaExceededError, {
    kind: "quota",
    code: "TooManyRealtimeLogConfigs",
    status: 400,
  });
});
