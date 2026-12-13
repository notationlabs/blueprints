import { expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import { lambda, nodeZip } from "../helpers.ts";
import { accountId, resources, statements } from "./helpers.ts";

const { createFunction } = resources();

test("AddPermission and GetPolicy answer the statement only inside a JSON document, and no answer has a property for a field of the request", async () => {
  const account = await accountId();
  const { FunctionName } = await createFunction("perm-never-returned");
  const { Version: Qualifier } = await lambda.updateFunctionCode({
    FunctionName: FunctionName!,
    Publish: true,
    ZipFile: nodeZip("published"),
  });
  const sent = {
    FunctionName: FunctionName!,
    Qualifier: Qualifier!,
    StatementId: "never-returned",
    Action: "lambda:InvokeFunction",
    Principal: "s3.amazonaws.com",
    SourceArn: "arn:aws:s3:::bp-perm-never-returned",
    SourceAccount: account,
  };
  const added = await lambda.addPermission(sent);
  const read = await lambda.getPolicy({
    FunctionName: FunctionName!,
    Qualifier,
  });
  expectLeftOut({ AddPermission: added, GetPolicy: read }, sent);

  // The document has the statement, with other names for its members.
  expect(await statements(FunctionName!, Qualifier)).toMatchObject([
    { Sid: sent.StatementId, Principal: { Service: sent.Principal } },
  ]);
});

test("AddPermission and GetPolicy have no property for PrincipalOrgID, EventSourceToken, FunctionUrlAuthType or InvokedViaFunctionUrl", async () => {
  const account = await accountId();
  const { FunctionName } = await createFunction("perm-never-returned2");
  for (const [StatementId, fields] of Object.entries({
    org: {
      Action: "lambda:InvokeFunction",
      Principal: "*",
      PrincipalOrgID: "o-a1b2c3d4e5",
    },
    token: {
      Action: "lambda:InvokeFunction",
      Principal: account,
      EventSourceToken: "bp-never-returned-token",
    },
    url: {
      Action: "lambda:InvokeFunctionUrl",
      Principal: account,
      FunctionUrlAuthType: "AWS_IAM" as const,
    },
    via: {
      Action: "lambda:InvokeFunction",
      Principal: account,
      InvokedViaFunctionUrl: true,
    },
  })) {
    const added = await lambda.addPermission({
      FunctionName: FunctionName!,
      StatementId,
      ...fields,
    });
    const read = await lambda.getPolicy({ FunctionName: FunctionName! });
    expect(read.Policy).toContain(`"Sid":"${StatementId}"`);
    expectLeftOut({ AddPermission: added, GetPolicy: read }, fields);
  }
});
