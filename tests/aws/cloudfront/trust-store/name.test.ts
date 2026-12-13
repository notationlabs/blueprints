import { randomBytes } from "node:crypto";
import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  bundles,
  certificate,
  cloudfront,
  failure,
  invalidName,
  source,
  trustStores,
  unthrottled,
} from "./helpers.ts";

const trustStore = trustStores();
const bucket = bundles();

const hex = (length: number) =>
  randomBytes(length).toString("hex").slice(0, length);

test("CreateTrustStore without Name, or with an empty Name, one of more than 64 characters or one with a character other than a-z A-Z 0-9 - _, is refused with InvalidArgument 'Name format is invalid', and a Name of 1 or 64 of those characters is accepted", async () => {
  const CaCertificatesBundleSource = source(await bucket.put(certificate()));
  for (const Name of [
    undefined,
    "",
    `bp-${hex(62)}`,
    `bp-${hex(125)}`,
    `bp ${hex(8)}`,
    `bp.${hex(8)}`,
    `bp/${hex(8)}`,
    `bp@${hex(8)}`,
  ]) {
    expectError(
      await failure(
        unthrottled(() =>
          cloudfront.createTrustStore({
            Name,
            CaCertificatesBundleSource,
          } as never),
        ),
      ),
      AwsInvalidInputError,
      invalidName,
    );
  }
  for (const Name of [
    "abcdefghijklmnopqrstuvwxyz"[randomBytes(1)[0]! % 26]!.toUpperCase(),
    `Bp_${hex(61)}`,
  ]) {
    const created = await trustStore({ Name, CaCertificatesBundleSource });
    expect(created.TrustStore!.Name).toBe(Name);
    await trustStore.destroy(created.TrustStore!.Id!);
  }
});

test("CreateTrustStore with a Name that starts with ts_ is refused with InvalidArgument 'The request contains an invalid TrustStore name.'", async () => {
  expectError(
    await failure(
      cloudfront.createTrustStore({
        Name: `ts_${hex(8)}`,
        CaCertificatesBundleSource: source(await bucket.put(certificate())),
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The request contains an invalid TrustStore name.",
    },
  );
});

test("CreateTrustStore with the Name of another trust store is refused with EntityAlreadyExists 409, and the Name can be given to a new trust store at once after that one is deleted", async () => {
  const CaCertificatesBundleSource = source(await bucket.put(certificate()));
  const Name = name("ts");
  const first = await trustStore({ Name, CaCertificatesBundleSource });
  expectError(
    await failure(
      cloudfront.createTrustStore({ Name, CaCertificatesBundleSource }),
    ),
    AwsAlreadyExistsError,
    {
      kind: "already exists",
      code: "EntityAlreadyExists",
      status: 409,
      message:
        "A trust store with the same name already exists in this AWS account.",
    },
  );
  await trustStore.destroy(first.TrustStore!.Id!);
  const second = await trustStore({ Name, CaCertificatesBundleSource });
  expect(second.TrustStore!.Id).not.toBe(first.TrustStore!.Id);
});
