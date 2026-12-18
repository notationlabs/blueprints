import { createHash } from "node:crypto";

/**
 * Hashes the values of environment variables, such as the one that names the
 * account. Returns undefined when one isn't set, as the account is then unknown.
 */
export function environmentKey(names: readonly string[]) {
  const values = [...names].sort().map((name) => [name, process.env[name]]);
  if (!values.length || values.some(([, value]) => !value)) return;
  return createHash("sha256").update(JSON.stringify(values)).digest("hex");
}
