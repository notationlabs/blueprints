import { expect, test } from "vitest";
import { client, invalid, name, required, resources } from "../helpers.ts";

const { bucket } = resources();

test("Bucket names are required and reject uppercase, trailing hyphens, adjacent periods and lengths outside 3 to 63", async () => {
  await invalid(bucket({} as never), required("vectorBucketName"));
  for (const vectorBucketName of [
    name().toUpperCase(),
    name() + "-",
    name() + "..test",
  ]) {
    await invalid(bucket({ vectorBucketName }), "Invalid vector bucket name");
  }
  for (const vectorBucketName of ["ab", name().padEnd(64, "x")]) {
    await invalid(
      bucket({ vectorBucketName }),
      "1 validation error detected. Value with length {length} at '/vectorBucketName' failed to satisfy constraint: Member must have length between 3 and 63, inclusive",
    );
  }
  const vectorBucketName = name().padEnd(63, "x");
  const { vectorBucketArn } = await bucket({ vectorBucketName });
  expect(
    (await client.getVectorBucket({ vectorBucketArn })).vectorBucket
      .vectorBucketName,
  ).toBe(vectorBucketName);
});

test("Bucket creation defaults an empty encryption configuration to AES256 and requires a key ARN only with aws:kms", async () => {
  const create = (
    encryptionConfiguration: Parameters<
      typeof client.createVectorBucket
    >[0]["encryptionConfiguration"],
  ) => bucket({ vectorBucketName: name(), encryptionConfiguration });
  for (const encryptionConfiguration of [{}, { sseType: "AES256" as const }]) {
    const { vectorBucketArn } = await create(encryptionConfiguration);
    expect(
      (await client.getVectorBucket({ vectorBucketArn })).vectorBucket
        .encryptionConfiguration,
    ).toEqual({ sseType: "AES256" });
  }
  const kmsKeyArn =
    "arn:aws:kms:eu-west-2:111122223333:key/00000000-0000-4000-8000-000000000001";
  for (const encryptionConfiguration of [
    { kmsKeyArn },
    { sseType: "AES256" as const, kmsKeyArn },
  ]) {
    await invalid(
      create(encryptionConfiguration as never),
      "kmsKeyArn must not be specified when sseType is AES256.",
    );
  }
  await invalid(
    create({ sseType: "aws:kms" } as never),
    "kmsKeyArn must be specified when sseType is set to aws:kms",
  );
  await invalid(
    create({ sseType: "aws:kms", kmsKeyArn: "alias/test" }),
    "1 validation error detected. Value at '/encryptionConfiguration/kmsKeyArn' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
  );
});
