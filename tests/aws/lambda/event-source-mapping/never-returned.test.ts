import { expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import { lambda } from "../helpers.ts";
import { fixtures } from "./sqs-helpers.ts";

const f = fixtures();

test("the answers of every call of a mapping give the FunctionArn, and leave out the FunctionName, Enabled and Tags of the request", async () => {
  const Role = await f.role("esm-never-returned");
  const { FunctionName, FunctionArn } = await f.fn("esm-never-returned", Role);
  const queue = await f.queue("esm-never-returned");
  // A Disabled mapping takes each call at once, without a transition.
  const sent = {
    FunctionName: FunctionName!,
    Enabled: false,
    Tags: { team: "bp-never-returned" },
  };
  const created = await f.mapping({ EventSourceArn: queue.arn, ...sent });
  const UUID = created.UUID!;
  const listed = await lambda.listEventSourceMappings({
    EventSourceArn: queue.arn,
  });
  expect(listed.EventSourceMappings).toHaveLength(1);
  const answers = {
    CreateEventSourceMapping: created,
    GetEventSourceMapping: await lambda.getEventSourceMapping({ UUID }),
    UpdateEventSourceMapping: await lambda.updateEventSourceMapping({
      UUID,
      FunctionName: FunctionName!,
      Enabled: false,
      BatchSize: 5,
    }),
    DeleteEventSourceMapping: await lambda.deleteEventSourceMapping({ UUID }),
  };
  for (const answer of Object.values(answers)) {
    expect(answer.FunctionArn).toBe(FunctionArn);
  }
  expectLeftOut({ ...answers, ListEventSourceMappings: listed }, sent);
});
