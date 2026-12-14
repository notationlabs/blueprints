import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { untilDeployed, withoutMetadata } from "../vpc-origin/helpers.ts";
import {
  cloudfront,
  failure,
  invalidArgument,
  policy,
  unthrottled,
  vpcOrigin,
} from "./helpers.ts";

const origin = vpcOrigin({ deployed: false });
const cost = { tags: ["cost"], timeout: 45 * 60_000 };
const read = () =>
  unthrottled(() =>
    cloudfront.getResourcePolicy({ ResourceArn: origin().Arn }),
  );
const remove = () =>
  cloudfront.deleteResourcePolicy({ ResourceArn: origin().Arn });
const put = (PolicyDocument: string) =>
  cloudfront.putResourcePolicy({ ResourceArn: origin().Arn, PolicyDocument });

test(
  "GetResourcePolicy returns an empty object as text and DeleteResourcePolicy fails while the origin deploys",
  cost,
  async () => {
    const { Arn: ResourceArn, Id } = origin();
    expect(
      (await unthrottled(() => cloudfront.getVpcOrigin({ Id }))).VpcOrigin!
        .Status,
    ).toBe("Deploying");
    expect(withoutMetadata(await read())).toEqual({
      ResourceArn,
      PolicyDocument: "{}",
    });
    expectError(await failure(remove), AwsPreconditionError, {
      code: "IllegalDelete",
      status: 400,
    });
  },
);

test(
  "PutResourcePolicy refuses malformed JSON and the CreateDistribution action",
  cost,
  async () => {
    const { Id, Arn } = origin();
    expect((await untilDeployed(Id)).read.VpcOrigin!.Status).toBe("Deployed");
    for (const doc of [
      "",
      "nonsense",
      JSON.stringify({ Version: "2012-10-17", Statement: [] }),
    ]) {
      expectError(
        await failure(() => put(doc)),
        AwsInvalidInputError,
        invalidArgument(
          "The specified policy format isn't valid. Verify that the format is valid JSON and try again.",
        ),
      );
    }
    expectError(
      await failure(() =>
        put(
          policy(Arn, undefined, { Action: "cloudfront:CreateDistribution" }),
        ),
      ),
      AwsInvalidInputError,
      invalidArgument(
        "The specified policy isn't valid (InvalidPolicy). Verify that it's both valid JSON, and that the ARN specified in the policy is the same ARN in the ResourceARN parameter",
      ),
    );
  },
);

async function afterPending<T>(call: () => Promise<T>) {
  const deadline = Date.now() + 20 * 60_000;
  for (;;) {
    try {
      return await unthrottled(call);
    } catch (error) {
      if (
        !(error instanceof AwsPreconditionError) ||
        !["PreconditionFailed", "IllegalDelete"].includes(error.code!) ||
        Date.now() > deadline
      )
        throw error;
      await sleep(15_000);
    }
  }
}

test(
  "PutResourcePolicy stores GetVpcOrigin, expands the account ID to a root ARN and replaces the document",
  cost,
  async () => {
    const { Arn: ResourceArn, Id } = origin();
    await untilDeployed(Id);
    const account = ResourceArn.split(":")[4];
    const principal = { AWS: `arn:aws:iam::${account}:root` };
    const created = await afterPending(() => put(policy(ResourceArn)));
    expect(withoutMetadata(created)).toEqual({ ResourceArn });
    const got = await read();
    expect(got.ResourceArn).toBe(ResourceArn);
    expect(JSON.parse(got.PolicyDocument!)).toEqual(
      JSON.parse(policy(ResourceArn, principal)),
    );
    const replacement = policy(ResourceArn, principal, { Sid: "Replacement" });
    await afterPending(() => put(replacement));
    expect(JSON.parse((await read()).PolicyDocument!)).toEqual(
      JSON.parse(replacement),
    );
  },
);

test(
  "DeleteResourcePolicy restores the empty document and succeeds again on an empty policy",
  cost,
  async () => {
    expect((await read()).PolicyDocument).not.toBe("{}");
    await afterPending(remove);
    expect((await read()).PolicyDocument).toBe("{}");
    await afterPending(remove);
    expect((await read()).PolicyDocument).toBe("{}");
  },
);
