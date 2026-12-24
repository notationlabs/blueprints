import type { Blueprint, Call, Field, Claims } from "../../schema/index.d.ts";
import type { BlueprintFile } from "../../cli/lib/files/blueprints.ts";

/** A blueprint with only the parts that the generator reads. */
export function blueprint(
  id: string,
  parts: Partial<Blueprint> = {},
): Blueprint {
  return {
    id,
    version: "1.0.0",
    provider: "Cloudflare",
    service: "Fixture",
    name: "Thing",
    title: "Thing",
    summary: "A fixture.",
    identity: { fields: ["id"], notes: [] },
    referencedResources: [],
    fields: [field("id")],
    calls: [],
    operations: [],
    errors: [],
    limits: [],
    sources: [
      { url: "https://example.org/api", locations: { S1: "Reference" } },
    ],
    ...parts,
  };
}

export function field(name: string, parts: Partial<Field> = {}): Field {
  return { name, type: "string", role: "input", notes: [], ...parts };
}

export function call(name: string, parts: Partial<Call> = {}): Call {
  return { name, sends: [], returns: [], ...parts };
}

/** A blueprint file at the path that its id gives. */
export const file = (b: Blueprint): BlueprintFile => ({
  filePath: `blueprints/${b.id}.json`,
  blueprint: b,
});

export const evidence: { claims: Claims } = {
  claims: {
    documented: {
      statement: "The provider specifies this behaviour.",
      provider: ["S1"],
    },
  },
};
