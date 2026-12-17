import { captureBody } from "../wire.ts";
import { SFN } from "@aws-sdk/client-sfn";
import { expect, test } from "vitest";
import { client, execution, region, resources } from "../helpers.ts";

const { machine, role, trackExecution, start } = resources();

test(
  "The HTTP trace header takes priority over the JSON field on both start APIs",
  { tags: ["cost"] },
  async () => {
    const roleArn = await role();
    const standard = await machine(roleArn);
    const express = await machine(roleArn, { type: "EXPRESS" });
    const fromBody = "Root=1-65a12345-1234567890ab1234567890ab;Sampled=0";
    const fromHeader = "Root=1-65a12345-fedcba9876543210fedcba98;Sampled=0";
    // The SDK models the body field only. Add the HTTP header before signing.
    const sdk = new SFN({ region });
    const body = captureBody(sdk);
    sdk.middlewareStack.add(
      (next) => async (args) => {
        const request = args.request as { headers: Record<string, string> };
        request.headers["X-Amzn-Trace-Id"] = fromHeader;
        return next(args);
      },
      { step: "build" },
    );
    try {
      const { executionArn } = await sdk.startExecution({
        stateMachineArn: standard.stateMachineArn,
        traceHeader: fromBody,
      });
      trackExecution(executionArn!);
      const result = await execution(executionArn!, "SUCCEEDED");
      expect(result.traceHeader).toBe(fromHeader);
      await sdk.describeExecution({ executionArn });
      for (const field of [
        "redriveDate",
        "stateMachineVersionArn",
        "stateMachineAliasArn",
      ])
        expect.soft(body()).not.toHaveProperty(field);
      await sdk.describeStateMachineForExecution({ executionArn });
      expect.soft(body()).not.toHaveProperty("revisionId");
      const sync = await sdk.startSyncExecution({
        stateMachineArn: express.stateMachineArn,
        traceHeader: fromBody,
      });
      expect(sync.status).toBe("SUCCEEDED");
      expect(sync.traceHeader).toBe(fromHeader);
    } finally {
      sdk.destroy();
    }
  },
);

test(
  "Tracing assigns a root trace ID on both start APIs when the caller supplies no trace",
  { tags: ["cost"] },
  async () => {
    const roleArn = await role([
      {
        Effect: "Allow",
        Action: [
          "xray:PutTraceSegments",
          "xray:PutTelemetryRecords",
          "xray:GetSamplingRules",
          "xray:GetSamplingTargets",
        ],
        Resource: "*",
      },
    ]);
    for (const type of ["STANDARD", "EXPRESS"] as const) {
      const { stateMachineArn } = await machine(roleArn, {
        type,
        tracingConfiguration: { enabled: true },
      });
      const done =
        type === "EXPRESS"
          ? await client.startSyncExecution({ stateMachineArn })
          : await execution(
              (await start({ stateMachineArn })).executionArn,
              "SUCCEEDED",
            );
      expect(done.status).toBe("SUCCEEDED");
      expect(done.traceHeader).toMatch(/^Root=1-[0-9a-f]{8}-[0-9a-f]{24}(;|$)/);
    }
  },
);
