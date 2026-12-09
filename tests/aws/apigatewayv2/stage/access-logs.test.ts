import { afterAll, beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { CloudWatchLogs } from "../../../../blueprints/aws/cloudwatch-logs/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure, name, region } from "../helpers.ts";
import { badRequest, stageNotFound } from "./helpers.ts";

const create = apis();
const logs = new CloudWatchLogs({ region });
const logGroupName = name("stage-access");
let ApiId: string;
let groupArn: string;

beforeAll(async () => {
  ApiId = (await create("stage-access")).ApiId!;
  await logs.createLogGroup({ logGroupName });
  const { logGroups } = await logs.describeLogGroups({
    logGroupNamePrefix: logGroupName,
  });
  // The log group's `arn` ends with `:*`; `logGroupArn` doesn't.
  groupArn = logGroups![0]!.logGroupArn!;
});

afterAll(async () => {
  await logs.deleteLogGroup({ logGroupName });
});

// The error of the ARN of a log group, named `group`, that doesn't exist.
const missingGroup = (group: string) => ({
  kind: "invalid input",
  code: "NotFoundException",
  status: 404,
  message: `Cannot enable logging. LogDestination: ${group} does not exist {details}`,
});

const missingValue = badRequest(
  "Access Log value missing. Expected destinationArn and format.",
);

test("AccessLogSettings with a log group's ARN and a format with $context.requestId is read back; an ARN that ends with ':*' is stored without it", async () => {
  const answer = await apigw.createStage({
    ApiId,
    StageName: "logged",
    AccessLogSettings: {
      DestinationArn: groupArn,
      Format: "$context.requestId",
    },
  });
  expect(answer.AccessLogSettings).toEqual({
    DestinationArn: groupArn,
    Format: "$context.requestId",
  });
  const updated = await apigw.updateStage({
    ApiId,
    StageName: "logged",
    AccessLogSettings: {
      DestinationArn: `${groupArn}:*`,
      Format: "$context.extendedRequestId",
    },
  });
  expect(updated.AccessLogSettings).toEqual({
    DestinationArn: groupArn,
    Format: "$context.extendedRequestId",
  });
});

test("on CreateStage, AccessLogSettings without Format or without DestinationArn is BadRequestException 400 'Access Log value missing. Expected destinationArn and format.'", async () => {
  for (const AccessLogSettings of [
    { DestinationArn: groupArn },
    { Format: "$context.requestId" },
  ]) {
    expectError(
      await failure(
        apigw.createStage({
          ApiId,
          StageName: "half",
          AccessLogSettings: AccessLogSettings as never,
        }),
      ),
      AwsInvalidInputError,
      missingValue,
    );
  }
});

test("UpdateStage with only the Format of AccessLogSettings changes the format and keeps the destination", async () => {
  await apigw.createStage({
    ApiId,
    StageName: "format",
    AccessLogSettings: {
      DestinationArn: groupArn,
      Format: "$context.requestId",
    },
  });
  const answer = await apigw.updateStage({
    ApiId,
    StageName: "format",
    AccessLogSettings: { Format: "$context.requestId $context.status" },
  });
  expect(answer.AccessLogSettings).toEqual({
    DestinationArn: groupArn,
    Format: "$context.requestId $context.status",
  });
});

test("a Format without $context.requestId or $context.extendedRequestId, and a Format over 3000 characters, are BadRequestException 400 'The following errors are found in Access Log Format: ...'", async () => {
  expectError(
    await failure(
      apigw.createStage({
        ApiId,
        StageName: "noid",
        AccessLogSettings: {
          DestinationArn: groupArn,
          Format: "$context.httpMethod",
        },
      }),
    ),
    AwsInvalidInputError,
    badRequest(
      "The following errors are found in Access Log Format: Access Log format must include either $context.requestId or $context.extendedRequestId : '$context.httpMethod'",
    ),
  );
  const prefix = "$context.requestId ";
  await apigw.createStage({
    ApiId,
    StageName: "longest",
    AccessLogSettings: {
      DestinationArn: groupArn,
      Format: prefix + "x".repeat(3000 - prefix.length),
    },
  });
  expectError(
    await failure(
      apigw.createStage({
        ApiId,
        StageName: "toolong",
        AccessLogSettings: {
          DestinationArn: groupArn,
          Format: prefix + "x".repeat(3001 - prefix.length),
        },
      }),
    ),
    AwsInvalidInputError,
    badRequest(
      "The following errors are found in Access Log Format: Access log format must be less than or equal to 3000 characters",
    ),
  );
});

test("a DestinationArn that isn't an ARN is BadRequestException 400 'Invalid ARN specified in the request. ARNs must start with 'arn:': {value}', and the ARN of a log group that doesn't exist is NotFoundException 404 'Cannot enable logging. LogDestination: {name} does not exist ...'", async () => {
  expectError(
    await failure(
      apigw.createStage({
        ApiId,
        StageName: "badarn",
        AccessLogSettings: {
          DestinationArn: "nope",
          Format: "$context.requestId",
        },
      }),
    ),
    AwsInvalidInputError,
    badRequest(
      "Invalid ARN specified in the request. ARNs must start with 'arn:': nope",
    ),
  );
  const missing = name("stage-missing");
  expectError(
    await failure(
      apigw.createStage({
        ApiId,
        StageName: "missinggroup",
        AccessLogSettings: {
          DestinationArn: groupArn.replace(logGroupName, missing),
          Format: "$context.requestId",
        },
      }),
    ),
    AwsInvalidInputError,
    missingGroup(missing),
  );
});

test("UpdateStage with the ARN of a log group that doesn't exist is NotFoundException 404 'Cannot enable logging. LogDestination: {name} does not exist ...' and leaves the stage without access logs", async () => {
  await apigw.createStage({ ApiId, StageName: "updategroup" });
  const missing = name("stage-missing");
  expectError(
    await failure(
      apigw.updateStage({
        ApiId,
        StageName: "updategroup",
        AccessLogSettings: {
          DestinationArn: groupArn.replace(logGroupName, missing),
          Format: "$context.requestId",
        },
      }),
    ),
    AwsInvalidInputError,
    missingGroup(missing),
  );
  const read = await apigw.getStage({ ApiId, StageName: "updategroup" });
  expect(read.AccessLogSettings).toBeUndefined();
});

test("DeleteAccessLogSettings removes AccessLogSettings at once, succeeds on a stage that has none, and on a stage that doesn't exist is NotFoundException 404 'Invalid stage identifier specified'", async () => {
  await apigw.createStage({
    ApiId,
    StageName: "unlog",
    AccessLogSettings: {
      DestinationArn: groupArn,
      Format: "$context.requestId",
    },
  });
  await apigw.deleteAccessLogSettings({ ApiId, StageName: "unlog" });
  const read = await apigw.getStage({ ApiId, StageName: "unlog" });
  expect(read.AccessLogSettings).toBeUndefined();
  await apigw.deleteAccessLogSettings({ ApiId, StageName: "unlog" });
  expectError(
    await failure(apigw.deleteAccessLogSettings({ ApiId, StageName: "nope" })),
    AwsNotFoundError,
    stageNotFound,
  );
});
