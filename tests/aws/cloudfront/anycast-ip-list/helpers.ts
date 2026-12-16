import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect } from "vitest";
import { type CreateAnycastIpListInput } from "../../../../blueprints/aws/cloudfront/index.ts";
import { cloudfront, failure, sdk } from "../helpers.ts";

export { cloudfront, failure };

/** An ID in the form of an Anycast IP list's that no list has. */
export const missingId = "aip_AAAAAAAAAAAAAAAAAAAAAA";

/** An ETag in the form of CloudFront's. */
export const someETag = "E3UN6WX5RRO2AG";

async function listAll() {
  const items = [];
  let Marker: string | undefined;
  do {
    const { AnycastIpLists } = await sdk.listAnycastIpLists({ Marker });
    items.push(...(AnycastIpLists?.Items ?? []));
    Marker = AnycastIpLists?.NextMarker;
  } while (Marker);
  return items;
}

/** Waits for deployment so the delete uses the current ETag. */
async function deleteList(Id: string): Promise<void> {
  for (let attempt = 0; attempt < 120; attempt++) {
    const { ETag, AnycastIpList } = await sdk.getAnycastIpList({ Id });
    if (AnycastIpList?.Status !== "Deploying") {
      await sdk.deleteAnycastIpList({ Id, IfMatch: ETag });
      return;
    }
    await sleep(10_000);
  }
  throw new Error(`Anycast IP list ${Id} is still deploying`);
}

export function refusedCreate(client = cloudfront) {
  const existingIds = new Set<string | undefined>();
  const sentNames = new Set<string | undefined>();
  const createdIds: string[] = [];

  beforeAll(async () => {
    for (const item of await listAll()) existingIds.add(item.Id);
  });

  afterAll(async () => {
    try {
      const made = (await listAll()).filter(
        ({ Id, Name }) => !existingIds.has(Id) && sentNames.has(Name),
      );
      expect(made).toEqual([]);
    } finally {
      // A name match can reveal an unexpected side effect. Only the create
      // response identifies a list this suite can safely delete.
      await Promise.all(createdIds.map(deleteList));
    }
  }, 21 * 60_000);

  return async (input: CreateAnycastIpListInput) => {
    sentNames.add(input.Name);
    return failure(async () => {
      const { AnycastIpList } = await client.createAnycastIpList(input);
      createdIds.push(AnycastIpList.Id);
    });
  };
}
