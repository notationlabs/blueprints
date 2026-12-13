import { expect, test } from "vitest";
import { cloudfront, connectionGroups, retrying } from "./helpers.ts";

const group = connectionGroups();

test("ListConnectionGroups with MaxItems 1 answers one group and a NextMarker, and the pages that the markers give list each group once, the last without NextMarker", async () => {
  const ids = [];
  for (let i = 0; i < 2; i++) {
    ids.push((await group("list", { Enabled: false })).ConnectionGroup!.Id);
  }
  const seen: string[] = [];
  let Marker: string | undefined;
  let pages = 0;
  do {
    const page = await retrying(() =>
      cloudfront.listConnectionGroups({ Marker, MaxItems: 1 }),
    );
    pages++;
    expect(page.ConnectionGroups ?? []).toHaveLength(1);
    seen.push(...page.ConnectionGroups!.map((item) => item.Id));
    Marker = page.NextMarker;
  } while (Marker);
  expect(pages).toBe(seen.length);
  expect(new Set(seen).size).toBe(seen.length);
  for (const id of ids) expect(seen).toContain(id);
});

test("ListConnectionGroups with an AssociationFilter of an Anycast static IP list that no group uses answers no groups", async () => {
  const page = await retrying(() =>
    cloudfront.listConnectionGroups({
      AssociationFilter: { AnycastIpListId: "aip_CCkW6gKrDiBD4n78123ABC" },
    }),
  );
  expect(page.ConnectionGroups ?? []).toEqual([]);
  expect(page.NextMarker).toBeUndefined();
});
