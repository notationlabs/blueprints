import { expect, test } from "vitest";
import { openApiProblems } from "../../cli/lib/reports/openapi.ts";
import { blueprint, call } from "./fixtures.ts";

const url = "https://example.org/schema.json";
const doc = {
  paths: {
    "/items/{id}": {
      get: { "x-api-token-group": ["Items Read", "Items Write"] },
      put: {},
    },
  },
  components: { schemas: { "a/b~": false } },
};
const source = url + "#/paths/~1items~1%7Bid%7D/get";
function audit(
  reference: string,
  extra?: string,
  permission = "Items Read or Items Write",
) {
  const bp = blueprint("cloudflare/items/item", {
    calls: [
      call("GET /items/{item}", {
        permission,
        evidence: {
          claims: {
            read: {
              statement: "Reads an item.",
              proof: {
                provider: [
                  { url: reference, location: "GET" },
                  ...(extra ? [{ url: extra, location: "Schema" }] : []),
                ],
              },
            },
          },
        },
      }),
    ],
  });
  return openApiProblems([bp], url, doc);
}
test("validates escaped OpenAPI fragments and normalizes route parameter names", () => {
  expect(audit(source, url + "#/components/schemas/a~1b~0")).toEqual([]);
  expect(audit("https://docs.example.org/#heading")).toEqual([]);
  expect(audit(source.replace("/get", "/put"))).toEqual([
    expect.stringContaining("another OpenAPI operation"),
  ]);
  for (const pointer of [
    "/missing",
    "/toString",
    "/%ZZ",
    "/bad~2",
    "missing",
  ]) {
    expect(audit(source, url + "#" + pointer)).toEqual([
      expect.stringContaining("invalid OpenAPI pointer"),
    ]);
  }
});
test("reports missing OpenAPI permission groups", () => {
  expect(audit(source, undefined, "Items Read")).toEqual([
    expect.stringContaining("missing permission Items Write"),
  ]);
});

test("checks OpenAPI citations on individual claims", () => {
  const bp = blueprint("cloudflare/items/item", {
    evidence: {
      claims: {
        lookup: {
          statement: "Items can be read by ID.",
          proof: {
            provider: [
              { url: source, location: "GET" },
              { url: url + "#/missing", location: "response" },
            ],
          },
        },
      },
    },
  });
  expect(openApiProblems([bp], url, doc)).toEqual([
    expect.stringContaining(
      "evidence.claims.lookup.proof.provider[1].url: invalid OpenAPI pointer",
    ),
  ]);
});
