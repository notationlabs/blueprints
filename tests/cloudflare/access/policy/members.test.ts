import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  cleanUp,
  everyone,
  invalid,
  makePolicy,
  nobody,
  refusal,
  unique,
} from "../helpers.ts";

afterAll(cleanUp);

type Input = Partial<Parameters<typeof access.createPolicy>[0]>;

async function bothRefuse(input: object, message: string) {
  const before = await makePolicy("refused");
  const request = {
    account_id,
    name: unique("refused"),
    decision: "allow",
    include: everyone,
    ...input,
  };
  const at = { account_id, policy_id: before.id };
  for (const send of [
    () => access.createPolicy(request as never),
    () => access.updatePolicy({ ...request, ...at } as never),
  ]) {
    expect(await refusal(send())).toEqual(invalid(message));
  }
  expect(await access.getPolicy(at)).toEqual(before);
}

test("every optional member of a policy is returned as sent", async () => {
  const full: Input = {
    exclude: [{ ip: { ip: "192.0.2.0/24" } }],
    require: [{ geo: { country_code: "GB" } }],
    session_duration: "1h",
    purpose_justification_required: true,
    purpose_justification_prompt: "why",
    approval_required: true,
    approval_groups: [
      { approvals_needed: 1, email_addresses: ["a@example.com"] },
    ],
    connection_rules: {
      ssh: {
        usernames: ["root"],
        allow_email_alias: true,
        capabilities: {
          shell: true,
          exec: false,
          sftp: true,
          local_port_forwarding: false,
        },
      },
      rdp: {
        allowed_clipboard_local_to_remote_formats: ["text"],
        allowed_clipboard_remote_to_local_formats: ["text"],
      },
    },
  };
  const policy = await makePolicy("full", full);
  expect(policy).toMatchObject(full);
  const at = { account_id, policy_id: policy.id };
  expect(await access.getPolicy(at)).toEqual(policy);
  const { updated_at: _, ...rest } = policy;
  expect(
    await access.updatePolicy({
      ...at,
      name: policy.name,
      decision: "allow",
      include: everyone,
      ...full,
    }),
  ).toMatchObject(rest);
  const prompt = await makePolicy("prompt", {
    purpose_justification_prompt: "why",
    connection_rules: { ssh: { usernames: ["root"] } },
  });
  expect(prompt).toMatchObject({
    purpose_justification_prompt: "why",
    connection_rules: { ssh: { allow_email_alias: false } },
  });
});

test("the POST and the PUT refuse the same invalid members", async () => {
  await bothRefuse({ session_duration: "soon" }, "invalid session duration");
  await bothRefuse(
    { approval_required: true },
    "approval_required can only be true if purpose_justification_required is true",
  );
  await bothRefuse(
    { mfa_config: { allowed_authenticators: ["totp"] } },
    "organization must have at least one allowed authenticator configured when apps or policies have mfa_config",
  );
  await bothRefuse(
    { isolation_required: true },
    "missing required permission to enable isolation_required",
  );
  for (const id of [account_id, nobody.replaceAll("-", "")]) {
    await bothRefuse(
      { policy_resolution_account_id: id },
      "policy_resolution_account_id must reference a trusted account",
    );
  }
  for (const session_duration of ["0s", "-1h"]) {
    expect(await makePolicy("odd", { session_duration })).toMatchObject({
      session_duration,
    });
  }
});

test("the name can be left out, and one of more than 150 characters is refused", async () => {
  for (const name of [undefined, ""]) {
    expect(await makePolicy("unnamed", { name })).not.toHaveProperty("name");
  }
  const name = unique("long").padEnd(150, "x");
  expect((await makePolicy("long", { name })).name).toBe(name);
  await bothRefuse(
    { name: name + "x" },
    "policy name must be less than 151 characters",
  );
});

test("each decision is stored, and another one or none is refused", async () => {
  for (const decision of ["allow", "deny", "non_identity", "bypass"] as const) {
    expect((await makePolicy("decision", { decision })).decision).toBe(
      decision,
    );
  }
  for (const decision of ["block", undefined]) {
    await bothRefuse({ decision }, "unrecognized policy decision");
  }
});

test("unknown members are ignored", async () => {
  const policy = await makePolicy("unknown", { bogus: 1 } as never);
  expect(policy).not.toHaveProperty("bogus");
});
