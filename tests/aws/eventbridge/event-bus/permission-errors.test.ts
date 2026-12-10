import { setTimeout as sleep } from "node:timers/promises";
import { beforeAll, describe, expect, test } from "vitest";
import {
  AwsPermissionError,
  type EventBridge,
} from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  assumedClients,
  buses,
  failure,
  name,
  sdk,
  sessionName,
} from "../helpers.ts";
import { accessDenied } from "./entries.ts";

const bus = buses();
const assumed = assumedClients();

// A caller with no permissions.
let denied: EventBridge;
let deniedRole: string;
// A caller allowed only events:CreateEventBus and events:DeleteEventBus.
let createOnly: EventBridge;
let createOnlyRole: string;
let account: string;
// A bus that the test user creates, for the callers to address.
let existing: { Name: string; EventBusArn?: string };

beforeAll(async () => {
  existing = await bus("denied-target");
  ({ client: denied, role: deniedRole, account } = await assumed("eb-denied"));
  ({ client: createOnly, role: createOnlyRole } = await assumed(
    "eb-create-only",
    {
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Action: ["events:CreateEventBus", "events:DeleteEventBus"],
          Resource: "*",
        },
      ],
    },
  ));
  // The inline policy takes a few seconds to apply to the session.
  const started = Date.now();
  for (;;) {
    try {
      await createOnly.deleteEventBus({ Name: name("probe") });
      return;
    } catch (error) {
      if ((error as { code?: string }).code !== "AccessDeniedException") {
        throw error;
      }
      if (Date.now() - started > 120_000) throw error;
      await sleep(3000);
    }
  }
}, 240_000);

// Asserts that `error` is the AccessDeniedException of the role's session for
// `action` on `resource`.
function expectDenied(
  error: Error,
  role: string,
  action: string,
  resource: string,
) {
  expectError(error, AwsPermissionError, accessDenied);
  expect(error.message).toBe(
    `User: arn:aws:sts::${account}:assumed-role/${role}/${sessionName} is not authorized to perform: ${action} on resource: ${resource} because no identity-based policy allows the ${action} action`,
  );
}

// Whether a bus with the name exists.
async function exists(Name: string): Promise<boolean> {
  try {
    await sdk.describeEventBus({ Name });
    return true;
  } catch (error) {
    if ((error as { name?: string }).name === "ResourceNotFoundException") {
      return false;
    }
    throw error;
  }
}

describe("aws/eventbridge/event-bus permission errors", () => {
  test("a caller with no permissions is refused each call with AccessDeniedException (400) naming the action and the bus's ARN, and event-bus/* for ListEventBuses", async () => {
    const { Name, EventBusArn } = existing;
    const arn = EventBusArn!;
    const created = name("denied-create");
    bus.track(created);
    const calls: Array<[() => Promise<unknown>, string, string]> = [
      [
        () => denied.createEventBus({ Name: created }),
        "events:CreateEventBus",
        arn.replace(Name, created),
      ],
      [() => denied.describeEventBus({ Name }), "events:DescribeEventBus", arn],
      [
        () => denied.updateEventBus({ Name, Description: "x" }),
        "events:UpdateEventBus",
        arn,
      ],
      [() => denied.deleteEventBus({ Name }), "events:DeleteEventBus", arn],
      [
        () => denied.listEventBuses({}),
        "events:ListEventBuses",
        arn.replace(Name, "*"),
      ],
      [
        () =>
          denied.tagResource({
            ResourceARN: arn,
            Tags: [{ Key: "k", Value: "v" }],
          }),
        "events:TagResource",
        arn,
      ],
      [
        () => denied.untagResource({ ResourceARN: arn, TagKeys: ["k"] }),
        "events:UntagResource",
        arn,
      ],
      [
        () => denied.listTagsForResource({ ResourceARN: arn }),
        "events:ListTagsForResource",
        arn,
      ],
    ];
    for (const [call, action, resource] of calls) {
      expectDenied(await failure(call()), deniedRole, action, resource);
    }
    expect(await exists(created)).toBe(false);
    expect(await exists(Name)).toBe(true);
  });

  test("a caller allowed events:CreateEventBus but not events:TagResource is refused CreateEventBus with Tags with AccessDeniedException for events:TagResource, and no bus is made; without Tags it creates the bus", async () => {
    const tagged = name("create-tags");
    bus.track(tagged);
    const error = await failure(
      createOnly.createEventBus({
        Name: tagged,
        Tags: [{ Key: "k", Value: "v" }],
      }),
    );
    expectDenied(
      error,
      createOnlyRole,
      "events:TagResource",
      existing.EventBusArn!.replace(existing.Name, tagged),
    );
    expect(await exists(tagged)).toBe(false);
    const plain = name("create-plain");
    bus.track(plain);
    await createOnly.createEventBus({ Name: plain });
    expect(await exists(plain)).toBe(true);
  });
});
