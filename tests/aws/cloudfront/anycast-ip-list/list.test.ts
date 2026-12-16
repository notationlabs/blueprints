import { expect, test } from "vitest";
import { cloudfront } from "./helpers.ts";

const strip = <T extends object>(response: T) => {
  const { $metadata, ...rest } = response as T & { $metadata?: unknown };
  return rest;
};

test("ListAnycastIpLists answers AnycastIpLists with MaxItems, IsTruncated, Quantity and Items, and with Marker only when the request sent one", async () => {
  const plain = strip(await cloudfront.listAnycastIpLists({}));
  expect(Object.keys(plain)).toEqual(["AnycastIpLists"]);
  const page = plain.AnycastIpLists;
  expect(Object.keys(page).sort()).toEqual(
    [
      "IsTruncated",
      "Items",
      "MaxItems",
      "Quantity",
      ...(page.NextMarker ? ["NextMarker"] : []),
    ].sort(),
  );
  expect(page.MaxItems).toBe(100);
  expect(page.Quantity).toBe(page.Items!.length);

  const limited = (await cloudfront.listAnycastIpLists({ MaxItems: 1 }))
    .AnycastIpLists;
  expect(limited.MaxItems).toBe(1);
  expect(limited.Marker).toBeUndefined();

  const marked = (await cloudfront.listAnycastIpLists({ Marker: "anything" }))
    .AnycastIpLists;
  expect(marked.Marker).toBe("anything");
});
