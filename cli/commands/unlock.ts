import { defineCommand } from "@pokit/core";
import { z } from "zod";
import { holdResponse } from "../../evidence-cache/shared/protocol.ts";
import { cacheClient } from "../lib/files/cache-client.ts";
import { lockedAccount } from "../lib/providers/identity.ts";

export const command = defineCommand({
  label: "Release the lock of a test run whose machine is lost",
  context: {
    provider: {
      from: "args",
      schema: z.array(z.enum(["aws", "cloudflare"])).default([]),
      description: "aws or cloudflare",
    },
    id: {
      from: "flag",
      schema: z.uuid(),
      description:
        "The ID of the lock, from the error of the run that found it. On the machine of that run, use pok teardown instead. Verify first that the interrupted tests stopped and their fixtures are gone",
    },
  },
  run: async (r, { context }) => {
    const [provider, ...others] = context.provider;
    if (!provider || others.length)
      throw new Error("Expected aws or cloudflare");
    const post = cacheClient();
    if (!post) throw new Error("Set BLUEPRINTS_EVIDENCE_URL");
    const account = await lockedAccount(provider);
    if (!account) throw new Error(`Can't confirm the ${provider} account`);
    const { held } = await post(
      "/v1/lock/release",
      { account, id: context.id },
      holdResponse,
    );
    if (!held)
      throw new Error(
        `The ${provider} account isn't locked with that ID. Its run may have ended, or another run has the lock.`,
      );
    r.reporter.success(`Released the lock on the ${provider} account`);
  },
});
