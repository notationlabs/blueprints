import { expect, test } from "vitest";
import { keys, put, resources, sdk, until } from "../helpers.ts";

const { store, createFunction } = resources();
const code = `import cf from "cloudfront";
async function handler() {
  const meta = await cf.kvs().meta();
  let value;
  try {
    value = await cf.kvs().get("a");
  } catch (error) {
    value = String(error);
  }
  return { statusCode: 200, headers: { read: { value: value + " of " + meta.keyCount } } };
}`;
const event = {
  version: "1.0",
  context: { eventType: "viewer-request" },
  viewer: { ip: "192.0.2.1" },
  request: {
    method: "GET",
    uri: "/",
    headers: {},
    cookies: {},
    querystring: {},
  },
};

test(
  "TestFunction goes on reading the previous value for a while after GetKey returns a new one, then reads it without an update of the function",
  { tags: ["cost"] },
  async () => {
    const { ARN: KvsARN } = await store();
    const Name = await createFunction([KvsARN], code);
    const { ETag: IfMatch } = await sdk.describeFunction({ Name });
    const read = async () => {
      const { TestResult } = await sdk.testFunction({
        Name,
        IfMatch,
        EventObject: Buffer.from(JSON.stringify(event)),
      });
      return JSON.parse(TestResult!.FunctionOutput!).response.headers.read
        .value as string;
    };
    await until(read, (value) => value === "Error: KeyNotFound of 0");
    await put(KvsARN, { a: "old" });
    await until(read, (value) => value === "old of 1");
    await put(KvsARN, { a: "new" });
    expect((await keys.getKey({ KvsARN, Key: "a" })).Value).toBe("new");
    expect(await read()).toBe("old of 1");
    await until(read, (value) => value === "new of 1");
  },
);
