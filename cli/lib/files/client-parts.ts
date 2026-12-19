import { createHash } from "node:crypto";
import type { File } from "@babel/types";
import * as t from "@babel/types";

/** The hashes of the parts of a generated client that a test can depend on. */
export type ClientParts = {
  /** Everything that isn't in `methods`, such as the imports. */
  shared: string;
  /**
   * The methods by the identifier that `clientMethod` gives their call, such
   * as `cloudflare GET /zones/{zone_id}/access/apps`.
   */
  methods: Record<string, { name: string; request: string; errors: string }>;
};

const hash = (text: string) => createHash("sha256").update(text).digest("hex");

const nameOf = (node: t.Node) =>
  t.isIdentifier(node)
    ? node.name
    : t.isStringLiteral(node)
      ? node.value
      : undefined;

/**
 * Splits the executable JavaScript of a generated client into its methods,
 * each with its blueprint errors, and the rest. Returns undefined when the
 * module isn't a client, or when a part can't be assigned to a method.
 */
export function clientParts(code: string, ast: File): ClientParts | undefined {
  const text = (node: t.Node) => code.slice(node.start!, node.end!);
  const shared: string[] = [];
  const errors = new Map<string, string>();
  const members: t.ClassProperty[] = [];
  // The AWS clients name their service once, in `serviceMethod("iam")`.
  let prefix = "cloudflare ";

  for (const statement of ast.program.body) {
    const node = t.isExportNamedDeclaration(statement)
      ? statement.declaration
      : statement;
    const variable =
      t.isVariableDeclaration(node) && node.declarations.length === 1
        ? node.declarations[0]!
        : undefined;
    const name = variable && nameOf(variable.id);
    if (name === "errors" && t.isObjectExpression(variable!.init)) {
      for (const entry of variable!.init.properties) {
        const key = t.isObjectProperty(entry) && nameOf(entry.key);
        if (!key) return;
        errors.set(key, text(entry));
      }
      continue;
    }
    if (t.isClassDeclaration(node) && node.superClass) {
      shared.push(`class ${node.id?.name} extends ${text(node.superClass)}`);
      for (const member of node.body.body)
        if (t.isClassProperty(member) && !member.static) members.push(member);
        else shared.push(text(member));
      continue;
    }
    if (name === "method" && t.isCallExpression(variable!.init)) {
      const service = variable!.init.arguments[0];
      if (!t.isStringLiteral(service)) return;
      prefix = `aws/${service.value} `;
    }
    shared.push(text(statement));
  }

  const methods: ClientParts["methods"] = {};
  for (const member of members) {
    const name = nameOf(member.key);
    if (!name || !t.isCallExpression(member.value)) return;
    const [client, call, errorsOf] = member.value.arguments;
    if (
      !t.isThisExpression(client) ||
      !t.isStringLiteral(call) ||
      !t.isMemberExpression(errorsOf) ||
      nameOf(errorsOf.object) !== "errors"
    )
      return;
    const key = nameOf(errorsOf.property);
    const entry = key === undefined ? undefined : errors.get(key);
    const id = prefix + call.value;
    if (entry === undefined || methods[id]) return;
    methods[id] = { name, request: hash(text(member)), errors: hash(entry) };
    errors.delete(key!);
  }
  // Errors that no method has, or that two methods share.
  if (!members.length || errors.size) return;
  return { shared: hash(shared.join("\n")), methods };
}
