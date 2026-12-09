import { expect, test } from "vitest";
import {
  decodePolicy,
  failure,
  iam,
  permissionsPolicy,
  withoutMetadata,
} from "../helpers.ts";
import { AwsInvalidInputError } from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import { roles, statement } from "./helpers.ts";

const createRole = roles();

function malformed(message: string) {
  return {
    kind: "invalid input",
    code: "MalformedPolicyDocumentException",
    status: 400,
    message,
  };
}
const syntax = malformed("Syntax errors in policy.");

function validation(message: string) {
  return {
    kind: "invalid input",
    code: "ValidationError",
    status: 400,
    message,
  };
}
const ascii = validation(
  "The specified value for policyDocument is invalid. It must contain only printable ASCII characters.",
);

test("a document that is not JSON, has no Statement, has an empty Statement list, or has an unknown Effect is refused with MalformedPolicyDocumentException 'Syntax errors in policy.'", async () => {
  const role = await createRole("rp-doc-syntax");
  const documents = [
    "{not json",
    JSON.stringify({ Version: "2012-10-17" }),
    JSON.stringify({ Version: "2012-10-17", Statement: [] }),
    statement({ Effect: "Maybe", Action: "s3:GetObject", Resource: "*" }),
  ];
  for (const PolicyDocument of documents) {
    expectError(
      await failure(
        iam.putRolePolicy({ RoleName: role, PolicyName: "p", PolicyDocument }),
      ),
      AwsInvalidInputError,
      syntax,
    );
  }
});

test("a statement with a Principal is refused with MalformedPolicyDocumentException 'Policy document should not specify a principal.'", async () => {
  const role = await createRole("rp-doc-principal");
  expectError(
    await failure(
      iam.putRolePolicy({
        RoleName: role,
        PolicyName: "p",
        PolicyDocument: statement({
          Effect: "Allow",
          Principal: "*",
          Action: "s3:GetObject",
          Resource: "*",
        }),
      }),
    ),
    AwsInvalidInputError,
    malformed("Policy document should not specify a principal."),
  );
});

test("a statement without a Resource is refused with MalformedPolicyDocumentException 'Policy statement must contain resources.'", async () => {
  const role = await createRole("rp-doc-resource");
  expectError(
    await failure(
      iam.putRolePolicy({
        RoleName: role,
        PolicyName: "p",
        PolicyDocument: statement({ Effect: "Allow", Action: "s3:GetObject" }),
      }),
    ),
    AwsInvalidInputError,
    malformed("Policy statement must contain resources."),
  );
});

test("a Sid with a character other than A-Z, a-z and 0-9 is refused with MalformedPolicyDocumentException", async () => {
  const role = await createRole("rp-doc-sid");
  for (const Sid of ["a-b", "a_b", "aé"]) {
    expectError(
      await failure(
        iam.putRolePolicy({
          RoleName: role,
          PolicyName: "p",
          PolicyDocument: statement({
            Sid,
            Effect: "Allow",
            Action: "s3:GetObject",
            Resource: "*",
          }),
        }),
      ),
      AwsInvalidInputError,
      malformed(
        "Statement IDs (SID) must be alpha-numeric. Check that your input satisfies the regular expression [0-9A-Za-z]*",
      ),
    );
  }
});

test("an action with an unknown service prefix is accepted and stored, and so is a document without a Version", async () => {
  const role = await createRole("rp-doc-lenient");
  const unknown = statement({
    Effect: "Allow",
    Action: "nosuchservice:DoAnything",
    Resource: "*",
  });
  const noVersion = JSON.stringify({
    Statement: [{ Effect: "Allow", Action: "s3:GetObject", Resource: "*" }],
  });
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "unknown",
    PolicyDocument: unknown,
  });
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "noversion",
    PolicyDocument: noVersion,
  });
  const read = async (PolicyName: string) =>
    decodePolicy(
      (await iam.getRolePolicy({ RoleName: role, PolicyName })).PolicyDocument,
    );
  expect(await read("unknown")).toEqual(JSON.parse(unknown));
  expect(await read("noversion")).toEqual(JSON.parse(noVersion));
});

test("a document may contain tab, line feed, carriage return and U+00E9, which GetRolePolicy returns as sent", async () => {
  const role = await createRole("rp-doc-chars");
  const document =
    '{\n\t"Version": "2012-10-17",\r\n"Statement": [{"Effect": "Allow", "Action": "s3:GetObject", "Resource": "arn:aws:s3:::b/\u00e9"}]}';
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "p",
    PolicyDocument: document,
  });
  const { PolicyDocument } = await iam.getRolePolicy({
    RoleName: role,
    PolicyName: "p",
  });
  expect(decodeURIComponent(PolicyDocument)).toBe(document);
});

test("a document with U+0100, U+20AC or a control character, or an empty document, is refused with a ValidationError that asks for printable ASCII", async () => {
  const role = await createRole("rp-doc-pattern");
  const documents = [
    statement({
      Sid: "x\u0100",
      Effect: "Allow",
      Action: "s3:GetObject",
      Resource: "*",
    }),
    statement({
      Effect: "Allow",
      Action: "s3:GetObject",
      Resource: "arn:aws:s3:::b/\u20ac",
    }),
    `\u0001${permissionsPolicy()}`,
    "",
  ];
  const errors = [];
  for (const PolicyDocument of documents) {
    errors.push(
      await failure(
        iam.putRolePolicy({ RoleName: role, PolicyName: "p", PolicyDocument }),
      ),
    );
  }
  expect((await iam.listRolePolicies({ RoleName: role })).PolicyNames).toEqual(
    [],
  );
  for (const error of errors) expectError(error, AwsInvalidInputError, ascii);
});

test("a PutRolePolicy without PolicyDocument is sent by the SDK and refused with a ValidationError", async () => {
  const role = await createRole("rp-doc-missing");
  expectError(
    await failure(
      iam.putRolePolicy({ RoleName: role, PolicyName: "p" } as never),
    ),
    AwsInvalidInputError,
    validation(
      "1 validation error detected: Value at 'policyDocument' failed to satisfy constraint: Member must not be null",
    ),
  );
});

test("a refused PutRolePolicy leaves an existing policy's document unchanged, and creates no policy when the name did not exist", async () => {
  const role = await createRole("rp-doc-refused");
  await iam.putRolePolicy({
    RoleName: role,
    PolicyName: "kept",
    PolicyDocument: permissionsPolicy(),
  });
  const before = withoutMetadata(
    await iam.getRolePolicy({ RoleName: role, PolicyName: "kept" }),
  );

  const bad = statement({
    Effect: "Maybe",
    Action: "s3:PutObject",
    Resource: "*",
  });
  for (const PolicyName of ["kept", "new"]) {
    expectError(
      await failure(
        iam.putRolePolicy({ RoleName: role, PolicyName, PolicyDocument: bad }),
      ),
      AwsInvalidInputError,
      syntax,
    );
  }

  expect(
    withoutMetadata(
      await iam.getRolePolicy({ RoleName: role, PolicyName: "kept" }),
    ),
  ).toEqual(before);
  expect((await iam.listRolePolicies({ RoleName: role })).PolicyNames).toEqual([
    "kept",
  ]);
});
