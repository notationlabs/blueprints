import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { refusals } from "./create-refusals.ts";
import {
  cloudfront,
  distributions,
  minimalConfig,
  withoutMetadata,
} from "./helpers.ts";

const refuse = refusals();
const create = distributions();

test("a Quantity larger than the number of Items answers InconsistentQuantities 400", async () => {
  const config = minimalConfig();
  const error = await refuse({
    ...config,
    Origins: { ...config.Origins, Quantity: 2 },
  });
  expectError(error, AwsInvalidInputError, {
    code: "InconsistentQuantities",
    status: 400,
  });
  expect(error.message).toBe(
    "The specified quantity of Origins (2) does not match the actual quantity supplied (1).",
  );
});

test("a Quantity of 1 with Items left out answers InconsistentQuantities 400", async () => {
  const error = await refuse({ ...minimalConfig(), Aliases: { Quantity: 1 } });
  expectError(error, AwsInvalidInputError, {
    code: "InconsistentQuantities",
    status: 400,
  });
  expect(error.message).toBe(
    "The specified quantity of Aliases (1) does not match the actual quantity supplied (0).",
  );
});

test("Origins with Quantity 0 and Items left out answers MalformedXML 400, because Origins.Items is required", async () => {
  const error = await refuse({ ...minimalConfig(), Origins: { Quantity: 0 } });
  expectError(error, AwsInvalidInputError, {
    code: "MalformedXML",
    status: 400,
  });
  expect(error.message).toBe(
    "1 validation error detected: Value null at 'distributionConfig.origins.items' failed to satisfy constraint: Member must not be null",
  );
});

test(
  "Aliases with Quantity 0 and Items left out is accepted, and reads back as Quantity 0 with Items left out",
  { timeout: 120_000 },
  async () => {
    const created = await create({ Aliases: { Quantity: 0 } });
    const Id = created.Distribution!.Id;

    const { DistributionConfig } = withoutMetadata(
      await cloudfront.getDistributionConfig({ Id }),
    );

    expect(DistributionConfig!.Aliases).toEqual({ Quantity: 0 });
  },
);
