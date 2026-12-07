import type { z } from "zod";
import { blueprint } from "../../../schema/blueprint.ts";

type Issue = z.core.$ZodIssue;
type Path = PropertyKey[];

/** A path such as `fields[0].required[1]`, as `walkObjects` gives it. */
const pointer = (path: Path) =>
  path
    .map((key, index) =>
      typeof key === "number"
        ? `[${key}]`
        : `${index ? "." : ""}${String(key)}`,
    )
    .join("") || "(root)";

const valueAt = (value: unknown, path: Path) =>
  path.reduce<any>((parent, key) => parent?.[key], value);

// A union of literals, such as a field's `role`, fails with one issue per
// literal. Its message lists the literals once, as an enum's would.
function literals(branches: Issue[][]): unknown[] | undefined {
  const values = branches.map(([issue, ...rest]) =>
    issue?.code === "invalid_value" && !issue.path.length && !rest.length
      ? issue.values
      : undefined,
  );
  return values.every(Boolean) ? values.flatMap((v) => v!) : undefined;
}

function messages(issues: Issue[], value: unknown, base: Path): string[] {
  return issues.flatMap((issue) => {
    const path = [...base, ...issue.path];
    const at = pointer(path);
    if (issue.code !== "invalid_union" || !issue.errors.length) {
      return [`${at}: ${issue.message}`];
    }
    const received = JSON.stringify(valueAt(value, path));
    const options = literals(issue.errors);
    if (options) {
      const expected = options.map((option) => JSON.stringify(option));
      return [`${at}: expected one of ${expected.join(", ")}, got ${received}`];
    }
    return [
      `${at}: matches none of its ${issue.errors.length} types`,
      ...issue.errors.flatMap((branch, index) =>
        messages(branch, value, path).map(
          (message) => `  type ${index + 1}: ${message}`,
        ),
      ),
    ];
  });
}

/** Why `value` isn't a blueprint, one message per problem, if it isn't. */
export function schemaErrors(value: unknown): string[] {
  const result = blueprint.safeParse(value);
  return result.success ? [] : messages(result.error.issues, value, []);
}
