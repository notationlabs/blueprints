import { expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import {
  account,
  bucketSelector,
  client,
  invalid,
  name,
  notFound,
  required,
  resources,
} from "../helpers.ts";

const { bucket } = resources();

function document(owner: string, resource: string, action: string) {
  return {
    Version: "2012-10-17",
    Statement: [
      {
        Sid: "AllowOwner" + action,
        Effect: "Allow",
        Principal: { AWS: owner },
        Action: "s3vectors:" + action,
        Resource: resource,
      },
    ],
  };
}

test("Putting a policy expands the account principal and replaces the whole document by name or ARN", async () => {
  const owner = await account();
  const { vectorBucketArn, vectorBucketName } = await bucket();
  const read = async (
    selector: { vectorBucketArn: string } | { vectorBucketName: string },
  ) => JSON.parse((await client.getVectorBucketPolicy(selector)).policy);
  const policy = JSON.stringify(
    document(owner, vectorBucketArn, "GetVectorBucket"),
    null,
    2,
  );
  for (const selector of [{ vectorBucketName }, { vectorBucketArn }]) {
    await client.putVectorBucketPolicy({ ...selector, policy });
    expect(await read(selector)).toEqual(
      document(
        "arn:aws:iam::" + owner + ":root",
        vectorBucketArn,
        "GetVectorBucket",
      ),
    );
  }
  const replacement = document(
    "arn:aws:iam::" + owner + ":root",
    vectorBucketArn,
    "ListIndexes",
  );
  const written = await client.putVectorBucketPolicy({
    vectorBucketArn,
    policy: JSON.stringify(replacement),
  });
  const result = await client.getVectorBucketPolicy({ vectorBucketName });
  expect(JSON.parse(result.policy)).toEqual(replacement);
  expectLeftOut(
    {
      PutVectorBucketPolicy: written,
      GetVectorBucketPolicy: result,
      DeleteVectorBucketPolicy: await client.deleteVectorBucketPolicy({
        vectorBucketArn,
      }),
    },
    { vectorBucketArn },
  );
});

test("Writing a policy to another bucket leaves the first policy in place", async () => {
  const owner = "arn:aws:iam::" + (await account()) + ":root";
  const first = await bucket();
  const second = await bucket();
  const policies = [
    document(owner, first.vectorBucketArn, "GetVectorBucket"),
    document(owner, second.vectorBucketArn, "ListIndexes"),
  ];
  for (const policy of policies) {
    const vectorBucketArn = policy.Statement[0]!.Resource;
    await client.putVectorBucketPolicy({
      vectorBucketArn,
      policy: JSON.stringify(policy),
    });
  }
  for (const policy of policies) {
    const vectorBucketArn = policy.Statement[0]!.Resource;
    const result = await client.getVectorBucketPolicy({ vectorBucketArn });
    expect(JSON.parse(result.policy)).toEqual(policy);
  }
});

test("Reading a missing policy fails, deleting it succeeds, and deleting the bucket makes all policy calls fail", async () => {
  const { vectorBucketArn, vectorBucketName } = await bucket();
  const policy = JSON.stringify(
    document(await account(), vectorBucketArn, "GetVectorBucket"),
  );
  for (const selector of [{ vectorBucketName }, { vectorBucketArn }]) {
    await notFound(
      client.getVectorBucketPolicy(selector),
      "vector bucket policy",
    );
    await client.putVectorBucketPolicy({ ...selector, policy });
    expect((await client.getVectorBucketPolicy(selector)).policy).toBeTruthy();
    await client.deleteVectorBucketPolicy(selector);
    await notFound(
      client.getVectorBucketPolicy(selector),
      "vector bucket policy",
    );
    await client.deleteVectorBucketPolicy(selector);
  }
  await client.putVectorBucketPolicy({ vectorBucketName, policy });
  await client.deleteVectorBucket({ vectorBucketArn });
  await notFound(
    client.getVectorBucketPolicy({ vectorBucketArn }),
    "vector bucket",
  );
  await notFound(
    client.putVectorBucketPolicy({ vectorBucketArn, policy }),
    "vector bucket",
  );
  await notFound(
    client.deleteVectorBucketPolicy({ vectorBucketArn }),
    "vector bucket",
  );
  expect((await bucket({ vectorBucketName })).vectorBucketArn).toBe(
    vectorBucketArn,
  );
  await notFound(
    client.getVectorBucketPolicy({ vectorBucketArn }),
    "vector bucket policy",
  );
});

test("Each policy call requires exactly one bucket selector and writes reject missing or invalid JSON policies", async () => {
  const { vectorBucketArn, vectorBucketName } = await bucket();
  const policy = JSON.stringify(
    document(await account(), vectorBucketArn, "ListIndexes"),
  );
  for (const selector of [{}, { vectorBucketName, vectorBucketArn }]) {
    await invalid(
      client.putVectorBucketPolicy({ ...selector, policy } as never),
      bucketSelector,
    );
    await invalid(
      client.getVectorBucketPolicy(selector as never),
      bucketSelector,
    );
    await invalid(
      client.deleteVectorBucketPolicy(selector as never),
      bucketSelector,
    );
  }
  await invalid(
    client.putVectorBucketPolicy({ vectorBucketName } as never),
    required("policy"),
  );
  for (const input of ["{", "{}"]) {
    await invalid(
      client.putVectorBucketPolicy({ vectorBucketArn, policy: input }),
      "The provided policy is malformed or invalid",
    );
    await notFound(
      client.getVectorBucketPolicy({ vectorBucketName }),
      "vector bucket policy",
    );
  }
});

test("Policy writes accept 20480 bytes and count trailing spaces toward the limit", async () => {
  const { vectorBucketArn } = await bucket();
  const expected = document(
    "arn:aws:iam::" + (await account()) + ":root",
    vectorBucketArn,
    "GetVectorBucket",
  );
  const policy = JSON.stringify(expected).padEnd(20480);
  const put = (policy: string) =>
    client.putVectorBucketPolicy({ vectorBucketArn, policy });
  const read = async () =>
    JSON.parse(
      (await client.getVectorBucketPolicy({ vectorBucketArn })).policy,
    );
  await put(policy);
  expect(await read()).toEqual(expected);
  const replacement = JSON.stringify(
    document(
      expected.Statement[0]!.Principal.AWS,
      vectorBucketArn,
      "ListIndexes",
    ),
  );
  await invalid(
    put(replacement.padEnd(20481)),
    "The provided policy is malformed or invalid",
  );
  expect(await read()).toEqual(expected);
});

test("Policy writes reject an unknown principal or another service's action but accept an unknown action or another bucket's ARN", async () => {
  const owner = "arn:aws:iam::" + (await account()) + ":root";
  const { vectorBucketArn } = await bucket();
  const other = await bucket();
  const put = (policy: ReturnType<typeof document>) =>
    client.putVectorBucketPolicy({
      vectorBucketArn,
      policy: JSON.stringify(policy),
    });
  for (const policy of [
    document(owner, vectorBucketArn, "NoSuchAction"),
    document(owner, other.vectorBucketArn, "ListIndexes"),
  ]) {
    await put(policy);
    const read = async () =>
      JSON.parse(
        (await client.getVectorBucketPolicy({ vectorBucketArn })).policy,
      );
    expect(await read()).toEqual(policy);
    await invalid(
      put(
        document(
          owner.replace(":root", ":role/" + name()),
          vectorBucketArn,
          "ListIndexes",
        ),
      ),
      "Invalid principal in policy",
    );
    const foreign = document(owner, vectorBucketArn, "ListIndexes");
    foreign.Statement[0]!.Action = "s3:GetObject";
    await invalid(put(foreign), "The provided policy is malformed or invalid");
    expect(await read()).toEqual(policy);
  }
});
