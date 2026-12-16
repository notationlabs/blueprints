import { afterAll } from "vitest";

/** Registers each cleanup immediately and unwinds dependants first, even after a failure. */
export function fixtures() {
  const stack: { id: string; remove: () => Promise<unknown> }[] = [];
  afterAll(async () => {
    const failures: Error[] = [];
    for (const { id, remove } of stack.reverse()) {
      try {
        await remove();
      } catch (error) {
        failures.push(new Error("Cleanup failed for " + id, { cause: error }));
      }
    }
    if (failures.length)
      throw new AggregateError(
        failures,
        failures.map((f) => f.message).join("\n"),
      );
  });
  return (id: string, remove: () => Promise<unknown>) => {
    stack.push({ id, remove });
  };
}
