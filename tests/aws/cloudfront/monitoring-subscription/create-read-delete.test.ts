import { beforeAll, expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  distributions,
  failure,
  withoutMetadata,
} from "../distribution/helpers.ts";

const distribution = distributions();

// One disabled distribution serves every test of the file. None of them needs
// it to be deployed.
let DistributionId: string;
beforeAll(async () => {
  DistributionId = (await distribution()).Distribution!.Id;
});

function subscription(status: "Enabled" | "Disabled") {
  return {
    DistributionId,
    MonitoringSubscription: {
      RealtimeMetricsSubscriptionConfig: {
        RealtimeMetricsSubscriptionStatus: status,
      },
    },
  };
}

function answer(status: "Enabled" | "Disabled") {
  return {
    MonitoringSubscription: {
      RealtimeMetricsSubscriptionConfig: {
        RealtimeMetricsSubscriptionStatus: status,
      },
    },
  };
}

const noSuchSubscription = {
  kind: "not found",
  code: "NoSuchMonitoringSubscription",
  status: 404,
  message: "The monitoring subscription does not exist.",
};

test("GetMonitoringSubscription and DeleteMonitoringSubscription of a distribution that never had a subscription are NoSuchMonitoringSubscription 404 'The monitoring subscription does not exist.'", async () => {
  expectError(
    await failure(cloudfront.getMonitoringSubscription({ DistributionId })),
    AwsNotFoundError,
    noSuchSubscription,
  );
  expectError(
    await failure(cloudfront.deleteMonitoringSubscription({ DistributionId })),
    AwsNotFoundError,
    noSuchSubscription,
  );
});

test("CreateMonitoringSubscription with Disabled answers Disabled but keeps no subscription: GetMonitoringSubscription and DeleteMonitoringSubscription answer NoSuchMonitoringSubscription, and a second Create with Disabled succeeds", async () => {
  expect(
    withoutMetadata(
      await cloudfront.createMonitoringSubscription(subscription("Disabled")),
    ),
  ).toEqual(answer("Disabled"));
  expectError(
    await failure(cloudfront.getMonitoringSubscription({ DistributionId })),
    AwsNotFoundError,
    noSuchSubscription,
  );
  expect(
    withoutMetadata(
      await cloudfront.createMonitoringSubscription(subscription("Disabled")),
    ),
  ).toEqual(answer("Disabled"));
  expectError(
    await failure(cloudfront.deleteMonitoringSubscription({ DistributionId })),
    AwsNotFoundError,
    noSuchSubscription,
  );
});

test("CreateMonitoringSubscription without MonitoringSubscription, or with a RealtimeMetricsSubscriptionConfig without RealtimeMetricsSubscriptionStatus, is MalformedXML 400; with an empty MonitoringSubscription it answers Disabled and keeps no subscription", async () => {
  for (const [input, path] of [
    [{ DistributionId }, "monitoringSubscription"],
    [
      {
        DistributionId,
        MonitoringSubscription: { RealtimeMetricsSubscriptionConfig: {} },
      },
      "monitoringSubscription.realtimeMetricsSubscriptionConfig.realtimeMetricsSubscriptionStatus",
    ],
  ] as const) {
    const error = await failure(
      cloudfront.createMonitoringSubscription(input as never),
    );
    expectError(error, AwsInvalidInputError, {
      code: "MalformedXML",
      status: 400,
    });
    expect(error.message).toBe(
      `1 validation error detected: Value null at '${path}' failed to satisfy constraint: Member must not be null`,
    );
  }

  expect(
    withoutMetadata(
      await cloudfront.createMonitoringSubscription({
        DistributionId,
        MonitoringSubscription: {},
      } as never),
    ),
  ).toEqual(answer("Disabled"));
  expectError(
    await failure(cloudfront.getMonitoringSubscription({ DistributionId })),
    AwsNotFoundError,
    noSuchSubscription,
  );
});

test(
  "after Create with Disabled, Create with Enabled succeeds; then Get answers Enabled, a second Create with Enabled or Disabled is MonitoringSubscriptionAlreadyExists 409 and leaves it Enabled, and Delete answers nothing, after which Get and Delete are NoSuchMonitoringSubscription",
  { tags: ["cost"] },
  async () => {
    await cloudfront.createMonitoringSubscription(subscription("Disabled"));
    try {
      expect(
        withoutMetadata(
          await cloudfront.createMonitoringSubscription(
            subscription("Enabled"),
          ),
        ),
      ).toEqual(answer("Enabled"));
      expect(
        withoutMetadata(
          await cloudfront.getMonitoringSubscription({ DistributionId }),
        ),
      ).toEqual(answer("Enabled"));

      for (const status of ["Enabled", "Disabled"] as const) {
        expectError(
          await failure(
            cloudfront.createMonitoringSubscription(subscription(status)),
          ),
          AwsAlreadyExistsError,
          {
            kind: "already exists",
            code: "MonitoringSubscriptionAlreadyExists",
            status: 409,
            message:
              "A monitoring subscription already exists for this distribution",
          },
        );
      }
      expect(
        withoutMetadata(
          await cloudfront.getMonitoringSubscription({ DistributionId }),
        ),
      ).toEqual(answer("Enabled"));
    } finally {
      expect(
        withoutMetadata(
          await cloudfront.deleteMonitoringSubscription({ DistributionId }),
        ),
      ).toEqual({});
    }

    expectError(
      await failure(cloudfront.getMonitoringSubscription({ DistributionId })),
      AwsNotFoundError,
      noSuchSubscription,
    );
    expectError(
      await failure(
        cloudfront.deleteMonitoringSubscription({ DistributionId }),
      ),
      AwsNotFoundError,
      noSuchSubscription,
    );
  },
);

test("Create, Get and Delete of a well-formed ID that no distribution has are NoSuchDistribution 404 'The specified distribution does not exist.', and of a malformed ID are NoSuchDistribution 404 'DistributionId format is invalid'", async () => {
  for (const [id, message] of [
    ["EDFDVBD6EXAMPLE", "The specified distribution does not exist."],
    ["nope", "DistributionId format is invalid"],
  ] as const) {
    const errors = [
      await failure(
        cloudfront.createMonitoringSubscription({
          DistributionId: id,
          MonitoringSubscription: {
            RealtimeMetricsSubscriptionConfig: {
              RealtimeMetricsSubscriptionStatus: "Disabled",
            },
          },
        }),
      ),
      await failure(
        cloudfront.getMonitoringSubscription({ DistributionId: id }),
      ),
      await failure(
        cloudfront.deleteMonitoringSubscription({ DistributionId: id }),
      ),
    ];
    for (const error of errors) {
      expectError(error, AwsNotFoundError, {
        kind: "not found",
        code: "NoSuchDistribution",
        status: 404,
      });
      expect(error.message).toBe(message);
    }
  }
});
