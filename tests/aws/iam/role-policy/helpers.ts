import { afterAll } from "vitest";
import { destroyRole, iam, roleName, trustPolicy } from "../helpers.ts";

// Registers an afterAll that deletes every role that the returned function
// creates, with its inline policies. Call it at the top of a test file.
export function roles(): (label: string) => Promise<string> {
  const names: string[] = [];
  afterAll(async () => {
    for (const name of names) await destroyRole(name);
  });
  return async (label) => {
    const name = roleName(label);
    names.push(name);
    await iam.createRole({
      RoleName: name,
      AssumeRolePolicyDocument: trustPolicy(),
    });
    return name;
  };
}

// A permissions policy, as compact JSON, whose length is exactly `length`
// characters, none of them white space. A Sid pads it.
export function policyOfLength(length: number): string {
  const policy = (sid: string) =>
    JSON.stringify({
      Version: "2012-10-17",
      Statement: [
        { Sid: sid, Effect: "Allow", Action: "s3:GetObject", Resource: "*" },
      ],
    });
  const document = policy("A".repeat(length - policy("").length));
  if (document.length !== length) throw new Error("no such policy");
  return document;
}

// A policy document with one statement, of the given fields.
export function statement(fields: Record<string, unknown>): string {
  return JSON.stringify({ Version: "2012-10-17", Statement: [fields] });
}
