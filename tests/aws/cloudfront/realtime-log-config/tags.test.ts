import { test } from "vitest";
import { expect } from "vitest";
import { sdk } from "../helpers.ts";
import { configs } from "./helpers.ts";

const create = configs();

test("TagResource and ListTagsForResource refuse a real-time log configuration's ARN with InvalidArgument 'The parameter resource type: realtime-log-config is invalid.'", async () => {
  const { ARN } = (await create()).RealtimeLogConfig!;
  const message =
    "The parameter resource type: realtime-log-config is invalid.";
  await expect(
    sdk.tagResource({
      Resource: ARN,
      Tags: { Items: [{ Key: "bp", Value: "test" }] },
    }),
  ).rejects.toMatchObject({ name: "InvalidArgument", message });
  await expect(
    sdk.listTagsForResource({ Resource: ARN }),
  ).rejects.toMatchObject({ name: "InvalidArgument", message });
});
