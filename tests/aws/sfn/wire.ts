import { Readable } from "node:stream";
import type { SFN } from "@aws-sdk/client-sfn";

// The SDK drops null properties while decoding JSON. Inspect the body first
// to distinguish an explicit null from an absent property on the wire.
export function captureBody(sdk: SFN) {
  let last: Record<string, unknown>;
  sdk.middlewareStack.add(
    (next) => async (args) => {
      const result = await next(args);
      const response = result.response as { body: Readable };
      const chunks: Buffer[] = [];
      for await (const chunk of response.body) chunks.push(chunk);
      const body = Buffer.concat(chunks);
      response.body = Readable.from([body]);
      last = JSON.parse(body.toString());
      return result;
    },
    {
      name: "captureBody",
      step: "deserialize",
      priority: "low",
    },
  );
  return () => last;
}
