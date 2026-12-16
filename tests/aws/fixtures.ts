import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { afterAll } from "vitest";

/** Keeps the exact IDs of outstanding fixtures available after an interrupted run. */
export function fixtureStack(directory: string) {
  const stack: {
    id: string;
    remove: () => Promise<unknown>;
    record: string;
  }[] = [];
  function register(
    id: string,
    remove: () => Promise<unknown>,
    region = process.env.AWS_REGION,
  ) {
    const record = path.join(directory, randomUUID() + ".json");
    stack.push({ id, remove, record });
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
    fs.writeFileSync(
      record,
      JSON.stringify({
        id,
        region,
        createdAt: new Date(),
      }),
      { flag: "wx", mode: 0o600 },
    );
  }

  async function cleanup() {
    const failures: Error[] = [];
    while (stack.length) {
      const { id, remove, record } = stack.pop()!;
      try {
        await remove();
        fs.rmSync(record, { force: true });
      } catch (error) {
        failures.push(new Error("Cleanup failed for " + id, { cause: error }));
      }
    }
    if (failures.length)
      throw new AggregateError(
        failures,
        failures.map((f) => f.message).join("\n"),
      );
  }
  return { register, cleanup };
}

export function fixtures() {
  const { register, cleanup } = fixtureStack(
    path.resolve(
      import.meta.dirname,
      "../../node_modules/.cache/blueprints/fixtures",
    ),
  );
  afterAll(cleanup);
  return register;
}
