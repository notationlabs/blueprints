import { keys } from "../cloudfront/kv-helpers.ts";

export * from "../cloudfront/kv-helpers.ts";

export const etagOf = async (KvsARN: string) =>
  (await keys.describeKeyValueStore({ KvsARN })).ETag;

/** Writes pairs in a batch with the current ETag, and returns the next one. */
export async function put(KvsARN: string, pairs: Record<string, string>) {
  const { ETag } = await keys.updateKeys({
    KvsARN,
    IfMatch: await etagOf(KvsARN),
    Puts: Object.entries(pairs).map(([Key, Value]) => ({ Key, Value })),
  });
  return ETag;
}

/** Reads every pair of the store, following each page. */
export async function pairs(KvsARN: string) {
  const found: Record<string, string> = {};
  let NextToken: string | undefined;
  do {
    const page = await keys.listKeys({ KvsARN, MaxResults: 50, NextToken });
    for (const { Key, Value } of page.Items) found[Key] = Value;
    NextToken = page.NextToken;
  } while (NextToken);
  return found;
}

export const failedPrecondition = {
  code: "ValidationException",
  status: 400,
  message: "Pre-Condition failed during update of Key-Value-Store",
};
export const absentStore = {
  code: "ResourceNotFoundException",
  status: 404,
  message: "No such Key-Value-Store exists",
};
export const absentKey = {
  code: "ResourceNotFoundException",
  status: 404,
  message: "No such Key exists",
};
export const unexpectedState = {
  code: "ConflictException",
  status: 409,
  message: "Key-Value-Store was not in expected state",
};
