import { describe, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPermissionError,
} from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  buses,
  eb,
  failure,
  kmsKeys,
  name,
  region,
  sdk,
} from "../helpers.ts";
import {
  invalid,
  keyDeniedToCaller,
  keyDeniedToEventBridge,
} from "./entries.ts";

const bus = buses();
const key = kmsKeys();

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

describe("aws/eventbridge/event-bus KmsKeyIdentifier", () => {
  test("CreateEventBus with a key ID answers and DescribeEventBus returns the key's ARN; UpdateEventBus keeps the key when the request leaves it out, changes it to another key, and removes it with ''", async () => {
    const first = await key({ eventBridge: true, caller: true });
    const second = await key({ eventBridge: true, caller: true });
    const { Name, KmsKeyIdentifier } = await bus("kms", {
      KmsKeyIdentifier: first.id,
    });
    expect(KmsKeyIdentifier).toBe(first.arn);
    expect((await eb.describeEventBus({ Name })).KmsKeyIdentifier).toBe(
      first.arn,
    );
    await eb.updateEventBus({ Name, Description: "x" });
    expect((await eb.describeEventBus({ Name })).KmsKeyIdentifier).toBe(
      first.arn,
    );
    const changed = await eb.updateEventBus({
      Name,
      KmsKeyIdentifier: second.arn,
    });
    expect(changed.KmsKeyIdentifier).toBe(second.arn);
    expect((await eb.describeEventBus({ Name })).KmsKeyIdentifier).toBe(
      second.arn,
    );
    const removed = await eb.updateEventBus({ Name, KmsKeyIdentifier: "" });
    expect(removed.KmsKeyIdentifier).toBeUndefined();
    const read = await eb.describeEventBus({ Name });
    expect(read.KmsKeyIdentifier).toBeUndefined();
    expect(read.Description).toBe("x");
    // ListEventBuses doesn't return the key.
    const { EventBuses } = await eb.listEventBuses({ NamePrefix: Name });
    expect(Object.keys(EventBuses![0]!)).not.toContain("KmsKeyIdentifier");
  });

  test("a key whose policy doesn't let EventBridge use it is refused with AccessDeniedException (400) 'Access to call kms:GenerateDataKey is denied.' by CreateEventBus, which makes no bus, and by UpdateEventBus, which keeps the key", async () => {
    const good = await key({ eventBridge: true, caller: true });
    const bad = await key({ eventBridge: false, caller: true });
    const Name = name("kms-no-eb");
    bus.track(Name);
    const create = await failure(
      eb.createEventBus({ Name, KmsKeyIdentifier: bad.arn }),
    );
    expectError(create, AwsInvalidInputError, keyDeniedToEventBridge);
    expect(await exists(Name)).toBe(false);
    const other = await bus("kms-no-eb-update", {
      KmsKeyIdentifier: good.arn,
    });
    const update = await failure(
      eb.updateEventBus({ Name: other.Name, KmsKeyIdentifier: bad.arn }),
    );
    expectError(update, AwsInvalidInputError, keyDeniedToEventBridge);
    expect(
      (await eb.describeEventBus({ Name: other.Name })).KmsKeyIdentifier,
    ).toBe(good.arn);
  });

  test("a caller without kms:GenerateDataKeyWithoutPlaintext on the key is refused CreateEventBus and UpdateEventBus with ValidationException 'Parameter {key} is not valid. Reason: User: ... is not authorized to perform: kms:GenerateDataKeyWithoutPlaintext ...'; CreateEventBus makes no bus and UpdateEventBus sets no key", async () => {
    const k = await key({ eventBridge: true, caller: false });
    const Name = name("kms-no-caller");
    bus.track(Name);
    const create = await failure(
      eb.createEventBus({ Name, KmsKeyIdentifier: k.arn }),
    );
    expectError(create, AwsPermissionError, keyDeniedToCaller);
    expect(create.message).toContain("kms:GenerateDataKeyWithoutPlaintext");
    expect(await exists(Name)).toBe(false);
    const other = await bus("kms-no-caller-update");
    const update = await failure(
      eb.updateEventBus({ Name: other.Name, KmsKeyIdentifier: k.arn }),
    );
    expectError(update, AwsPermissionError, keyDeniedToCaller);
    expect(
      (await eb.describeEventBus({ Name: other.Name })).KmsKeyIdentifier,
    ).toBeUndefined();
  });

  test("a key ARN, key ID or alias that doesn't exist is refused by CreateEventBus, which makes no bus, and UpdateEventBus with a ValidationException that KMS didn't find it", async () => {
    const account = await accountId();
    const missingId = "00000000-0000-0000-0000-000000000000";
    const missing = [
      `arn:aws:kms:${region}:${account}:key/${missingId}`,
      missingId,
      `alias/${name("missing")}`,
    ];
    const entry = {
      ...invalid,
      message: "Parameter {what} (Service: Kms, {details}) is not valid.",
    };
    const other = await bus("kms-missing-update");
    for (const KmsKeyIdentifier of missing) {
      const Name = name("kms-missing");
      bus.track(Name);
      const create = await failure(
        eb.createEventBus({ Name, KmsKeyIdentifier }),
      );
      expectError(create, AwsInvalidInputError, entry);
      expect(await exists(Name)).toBe(false);
      const update = await failure(
        eb.updateEventBus({ Name: other.Name, KmsKeyIdentifier }),
      );
      expectError(update, AwsInvalidInputError, entry);
    }
  });

  test("the alias of the AWS managed key alias/aws/events is refused with ValidationException 'Provided Arn is not in correct format.'", async () => {
    const Name = name("kms-aws");
    bus.track(Name);
    const error = await failure(
      eb.createEventBus({ Name, KmsKeyIdentifier: "alias/aws/events" }),
    );
    expectError(error, AwsInvalidInputError, {
      ...invalid,
      message:
        "Parameter arn:aws:kms:{region}:{account}:alias/aws/events is not valid. Reason: Provided Arn is not in correct format.",
    });
  });
});
