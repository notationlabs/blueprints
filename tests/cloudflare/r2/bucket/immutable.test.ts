import { afterAll, expect, test } from "vitest";
import { accountId, bucketName, r2, removeBucket } from "./helpers";

const name = bucketName("immutable");
afterAll(() => removeBucket(name));

test(
  "creation_date, and the r2.dev domain's domain and bucketId, stay the same when the calls that set the storage class, CORS, lifecycle, r2.dev domain and local uploads change the bucket",
  { tags: ["cost"] },
  async () => {
    const bucket = { account_id: accountId, bucket_name: name };
    await r2.createBucket({ account_id: accountId, name });
    const { creation_date } = await r2.getBucket(bucket);
    const { domain, bucketId } = await r2.getManagedDomain(bucket);
    const expectSame = async () => {
      expect((await r2.getBucket(bucket)).creation_date).toBe(creation_date);
      expect(await r2.getManagedDomain(bucket)).toMatchObject({
        domain,
        bucketId,
      });
    };

    const patched = await r2.updateBucket({
      ...bucket,
      "cf-r2-storage-class": "InfrequentAccess",
    });
    expect(patched).toMatchObject({
      storage_class: "InfrequentAccess",
      creation_date,
    });
    await expectSame();

    await r2.putBucketCors({
      ...bucket,
      rules: [
        { allowed: { origins: ["https://example.com"], methods: ["GET"] } },
      ],
    });
    await expectSame();
    await r2.deleteBucketCors(bucket);
    await expectSame();

    await r2.putBucketLifecycle({
      ...bucket,
      rules: [
        {
          id: "expire",
          enabled: true,
          conditions: {},
          deleteObjectsTransition: {
            condition: { type: "Age", maxAge: 86400 },
          },
        },
      ],
    });
    await expectSame();

    for (const enabled of [true, false]) {
      expect(await r2.putManagedDomain({ ...bucket, enabled })).toEqual({
        enabled,
        domain,
        bucketId,
      });
      await expectSame();
      await r2.putLocalUploads({ ...bucket, enabled });
      await expectSame();
    }
  },
);
