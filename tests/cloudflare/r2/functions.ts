import { R2 } from "../../../blueprints/cloudflare/r2.ts";

// The functions that the tests called before the R2 client replaced them.
// Each calls the method of a client with the token of its options, or with
// CLOUDFLARE_API_TOKEN.
type Method = {
  [K in keyof R2]: R2[K] extends (...args: never) => unknown ? K : never;
}[keyof R2];

function method<K extends Method>(name: K) {
  const fn = (
    input: Parameters<R2[K]>[0],
    options: { token?: string; signal?: AbortSignal } = {},
  ) =>
    (new R2({ token: options.token })[name] as (...args: unknown[]) => unknown)(
      input,
      { signal: options.signal },
    ) as ReturnType<R2[K]>;
  // Keeps the call's identifier, so that `matchError` accepts the function.
  return Object.setPrototypeOf(fn, new R2()[name]) as typeof fn & R2[K];
}

export const createBucket = method("createBucket");
export const putBucket = method("putBucket");
export const getBucket = method("getBucket");
export const updateBucket = method("updateBucket");
export const deleteBucket = method("deleteBucket");
export const listBuckets = method("listBuckets");
export const putBucketCors = method("putBucketCors");
export const getBucketCors = method("getBucketCors");
export const deleteBucketCors = method("deleteBucketCors");
export const putBucketLifecycle = method("putBucketLifecycle");
export const getBucketLifecycle = method("getBucketLifecycle");
export const putBucketLock = method("putBucketLock");
export const getBucketLock = method("getBucketLock");
export const deleteBucketLock = method("deleteBucketLock");
export const putManagedDomain = method("putManagedDomain");
export const getManagedDomain = method("getManagedDomain");
export const putLocalUploads = method("putLocalUploads");
export const getLocalUploads = method("getLocalUploads");
export const putSippy = method("putSippy");
export const getSippy = method("getSippy");
export const deleteSippy = method("deleteSippy");
export const createCustomDomain = method("createCustomDomain");
export const getCustomDomain = method("getCustomDomain");
export const listCustomDomains = method("listCustomDomains");
export const updateCustomDomain = method("updateCustomDomain");
export const deleteCustomDomain = method("deleteCustomDomain");

export type CreateBucketInput = Parameters<R2["createBucket"]>[0];
export type ListBucketsInput = Parameters<R2["listBuckets"]>[0];
export type ListBucketsOutput = Awaited<ReturnType<R2["listBuckets"]>>;
export type ListCustomDomainsOutput = Awaited<
  ReturnType<R2["listCustomDomains"]>
>;
export type PutBucketCorsInput = Parameters<R2["putBucketCors"]>[0];
export type PutBucketLifecycleInput = Parameters<R2["putBucketLifecycle"]>[0];
export type PutBucketLockInput = Parameters<R2["putBucketLock"]>[0];
export type PutSippyInput = Parameters<R2["putSippy"]>[0];

export type {
  BucketJurisdiction,
  BucketLocation,
  Bucket,
} from "../../../blueprints/cloudflare/r2/bucket.ts";
export type { CustomDomainMinTLS } from "../../../blueprints/cloudflare/r2/custom-domain.ts";
