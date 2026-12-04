import { expect, test } from "vitest";
import { hasValueType, valueTypeName } from "../blueprints/naming.ts";

test("a value type's name is the resource's name and the field's path", () => {
  expect(valueTypeName("Bucket", "location")).toBe("BucketLocation");
  expect(valueTypeName("Bucket", "cors.rules[].allowed.methods")).toBe(
    "BucketCorsRulesAllowedMethods",
  );
  expect(valueTypeName("CustomDomain", "minTLS")).toBe("CustomDomainMinTLS");
});

test("a path whose first word is the resource's name doesn't get the name twice", () => {
  expect(valueTypeName("LogGroup", "logGroupClass")).toBe("LogGroupClass");
  expect(valueTypeName("Bucket", "bucket2")).toBe("Bucket2");
});

test("a path that only starts with the resource's letters, or is its name, gets the name", () => {
  expect(valueTypeName("Bucket", "bucketing")).toBe("BucketBucketing");
  expect(valueTypeName("Bucket", "bucket")).toBe("BucketBucket");
});

test("a field has a type of its values only when its values list has a value", () => {
  expect(hasValueType({ values: ["a"] })).toBe(true);
  expect(hasValueType({ values: [] })).toBe(false);
  expect(hasValueType({})).toBe(false);
});
