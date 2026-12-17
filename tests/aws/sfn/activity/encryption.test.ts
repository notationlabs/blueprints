import { test } from "vitest";
import { name, resources } from "../helpers.ts";
import { verifyEncryptionErrors } from "../encryption.ts";

const { activity } = resources();

test(
  "Activity creation rejects missing and incompatible KMS options",
  { tags: ["cost"] },
  async () => {
    await verifyEncryptionErrors((encryptionConfiguration) =>
      activity({ name: name(), encryptionConfiguration }),
    );
  },
);
