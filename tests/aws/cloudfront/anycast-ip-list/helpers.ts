import { setTimeout as sleep } from "node:timers/promises";
import {
  AwsError,
  AwsNetworkError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials, region, sdk } from "../helpers.ts";

export const cloudfront = new CloudFront({ region, credentials });

/** An ID in the form of an Anycast IP list's that no list has. */
export const missingId = "aip_AAAAAAAAAAAAAAAAAAAAAA";

/** An ETag in the form of CloudFront's. */
export const someETag = "E3UN6WX5RRO2AG";

// Makes a call that must fail and returns the error that AWS answered with.
// Throws any other error, and fails when the call succeeds. The lanes that
// test CloudFront share its rate limits, so the call is made again while AWS
// answers Throttling.
export async function failure(call: () => Promise<unknown>): Promise<AwsError> {
  for (let attempt = 0; ; attempt++) {
    try {
      await call();
    } catch (error) {
      if (error instanceof AwsError && !(error instanceof AwsNetworkError)) {
        if (error.code === "Throttling" && attempt < 10) {
          await sleep(5000 * (attempt + 1));
          continue;
        }
        return error;
      }
      throw error;
    }
    throw new Error("expected the call to fail, but it succeeded");
  }
}

/** The names of the account's Anycast IP lists. */
export async function listNames(): Promise<string[]> {
  const names: string[] = [];
  let Marker: string | undefined;
  do {
    const { AnycastIpLists } = await sdk.listAnycastIpLists({ Marker });
    for (const item of AnycastIpLists?.Items ?? []) names.push(item.Name!);
    Marker = AnycastIpLists?.NextMarker;
  } while (Marker);
  return names;
}

/**
 * Deletes the lists of the given names, for a create that was expected to be
 * refused but wasn't. Waits for each to be deployed, since the ETag may change.
 */
export async function deleteLists(names: string[]): Promise<void> {
  const { AnycastIpLists } = await sdk.listAnycastIpLists({});
  for (const item of AnycastIpLists?.Items ?? []) {
    if (!names.includes(item.Name!)) continue;
    for (let attempt = 0; attempt < 120; attempt++) {
      const { ETag, AnycastIpList } = await sdk.getAnycastIpList({
        Id: item.Id!,
      });
      if (AnycastIpList?.Status !== "Deploying") {
        await sdk.deleteAnycastIpList({ Id: item.Id!, IfMatch: ETag! });
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 10_000));
    }
  }
}
