import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  cleanUp,
  everyone,
  gone,
  invalid,
  makeApplication,
  makePolicy,
  makeServiceToken,
  nobody,
  onCleanup,
  raw,
  refusal,
  unique,
} from "../helpers.ts";

afterAll(cleanUp);

type Input = Parameters<typeof access.createPolicy>[0];

const refused = (input: object) =>
  refusal(
    access.createPolicy({
      account_id,
      name: unique("refused"),
      decision: "allow",
      include: everyone,
      ...input,
    } as Input),
  );

async function makeGroup(include: object[] = everyone) {
  const { id } = await raw(
    "POST /accounts/{account_id}/access/groups",
    {},
    { name: unique("group"), include },
  );
  const path = { id };
  onCleanup(() =>
    gone(raw("DELETE /accounts/{account_id}/access/groups/{id}", path)),
  );
  return id as string;
}

test("each kind of rule is accepted by both kinds of policy and returned as sent", async () => {
  const group = await makeGroup();
  const service = await makeServiceToken();
  const linked = await makeApplication("linked");
  const app = await makeApplication("rules");
  const identity_provider_id = nobody;
  const include = [
    { group: { id: group } },
    { any_valid_service_token: {} },
    { auth_method: { auth_method: "mfa" } },
    { azureAD: { id: "x", identity_provider_id } },
    { certificate: {} },
    { common_name: { common_name: "x" } },
    { geo: { country_code: "GB" } },
    { device_posture: { integration_uid: nobody } },
    { device_posture: { integration_uid: nobody, account_id } },
    { email_domain: { domain: "example.com" } },
    { email_list: { id: nobody } },
    { email: { email: "a@example.com" } },
    { everyone: {} },
    {
      external_evaluation: {
        evaluate_url: "https://example.com/e",
        keys_url: "https://example.com/k",
      },
    },
    { login_method: { id: nobody } },
    { ip_list: { id: nobody } },
    { ip: { ip: "192.0.2.0/24" } },
    { okta: { name: "x", identity_provider_id } },
    {
      saml: { attribute_name: "a", attribute_value: "b", identity_provider_id },
    },
    { oidc: { claim_name: "a", claim_value: "b", identity_provider_id } },
    { service_token: { token_id: service.id } },
    { linked_app_token: { app_uid: linked.id } },
    { user_risk_score: { user_risk_score: ["high"] } },
    { cloudflare_account_member: { account_id } },
  ];
  const context = [
    { auth_context: { id: "x", ac_id: "c1", identity_provider_id } },
  ];
  const input = { decision: "allow" as const, include, require: context };
  const tag = {
    decision: "non_identity" as const,
    include: [{ service_token_tag: { key: "a", value: "b" } }],
  };
  for (const create of [
    (rules: typeof input | typeof tag) => makePolicy("rules", rules),
    (rules: typeof input | typeof tag) =>
      access.createApplicationPolicy({
        account_id,
        app_id: app.id,
        name: unique("rules"),
        ...rules,
      }),
  ]) {
    expect(await create(input)).toMatchObject(input);
    expect(await create({ ...input, exclude: include } as never)).toMatchObject(
      {
        exclude: include,
      },
    );
    expect(await create(tag)).toMatchObject(tag);
  }
  const two = await makePolicy("two", {
    include: [{ everyone: {}, geo: { country_code: "GB" } }] as never,
  });
  expect(two.include).toHaveLength(2);
  expect(two.include).toEqual(
    expect.arrayContaining([{ everyone: {} }, { geo: { country_code: "GB" } }]),
  );
});

test("an address is returned as a range, a country in capitals and an email domain in lower case", async () => {
  const policy = await makePolicy("normal", {
    include: [
      { ip: { ip: "192.0.2.1" } },
      { ip: { ip: "2001:db8::1" } },
      { ip: { ip: "198.51.100.7/24" } },
      { geo: { country_code: "gb" } },
      { email_domain: { domain: "Example.COM" } },
      { email: { email: "A@Example.com" } },
    ],
  });
  expect(policy.include).toEqual([
    { ip: { ip: "192.0.2.1/32" } },
    { ip: { ip: "2001:db8::1/128" } },
    { ip: { ip: "198.51.100.0/24" } },
    { geo: { country_code: "GB" } },
    { email_domain: { domain: "example.com" } },
    { email: { email: "A@Example.com" } },
  ]);
});

test("a non_identity policy refuses rules about an identity, a bypass policy also any_valid_service_token and certificate, and the other policies service_token_tag", async () => {
  const email = { email: { email: "a@example.com" } };
  const service = await makeServiceToken();
  const request = [
    { ip: { ip: "192.0.2.0/24" } },
    { geo: { country_code: "GB" } },
    { common_name: { common_name: "x" } },
    { everyone: {} },
    { group: { id: await makeGroup() } },
    { service_token: { token_id: service.id } },
  ];
  const credentials = [{ any_valid_service_token: {} }, { certificate: {} }];
  const identity = [
    email,
    { email_domain: { domain: "example.com" } },
    { login_method: { id: nobody } },
    { auth_method: { auth_method: "mfa" } },
    { group: { id: await makeGroup([email]) } },
  ];
  const tag = { service_token_tag: { key: "a", value: "b" } };
  const accepts: Record<string, object[]> = {
    allow: [...request, ...credentials, ...identity],
    deny: [...request, ...credentials, ...identity],
    non_identity: [...request, ...credentials, tag],
    bypass: request,
  };
  for (const [decision, accepted] of Object.entries(accepts)) {
    for (const rule of [...request, ...credentials, ...identity, tag]) {
      const input = { decision, include: [rule] } as Partial<Input>;
      const label = `${decision} ${JSON.stringify(rule)}`;
      if (accepted.includes(rule)) {
        const { include } = await makePolicy("kind", input);
        expect(include, label).toEqual([rule]);
      } else {
        expect(await refused(input), label).toMatchObject({
          status: 400,
          code: 12130,
          message: "invalid_request: invalid 'include' configuration",
        });
      }
    }
  }
});

test("an unknown rule, a bad address or country, and an empty include are refused, and auth_context outside require", async () => {
  const bad = {
    status: 400,
    code: 12130,
    message: "invalid_request: invalid 'include' configuration",
  };
  for (const rule of [
    { odd: {} },
    { ip: { ip: "not an address" } },
    { geo: { country_code: "ZZZ" } },
  ]) {
    expect(await refused({ include: [rule] })).toMatchObject(bad);
  }
  for (const include of [[], undefined]) {
    expect(await refused({ include })).toEqual(
      invalid("include field should not be empty"),
    );
  }
  const auth_context = { id: "x", ac_id: "c1", identity_provider_id: nobody };
  for (const member of ["include", "exclude"]) {
    expect(await refused({ [member]: [{ auth_context }] })).toEqual(
      invalid(
        "invalid auth_context rule: can only be assigned to required in policy",
      ),
    );
  }
});

test("a rule that names a group, service token or linked application that does not exist is refused, and one that names a list, posture rule or login method is accepted", async () => {
  const provider = { identity_provider_id: nobody };
  for (const rule of [
    { group: { id: nobody } },
    { service_token: { token_id: nobody } },
    { linked_app_token: { app_uid: nobody } },
    { "github-organization": { name: "x", ...provider } },
    { gsuite: { email: "a@example.com", ...provider } },
  ]) {
    expect(
      await refused({ include: [rule] }),
      JSON.stringify(rule),
    ).toMatchObject({
      status: 400,
      code: 12130,
      message: "invalid_request: invalid 'include' configuration",
    });
  }
  const include = [
    { email_list: { id: nobody } },
    { ip_list: { id: nobody } },
    { device_posture: { integration_uid: nobody } },
    { login_method: { id: nobody } },
    { azureAD: { id: "x", ...provider } },
    { okta: { name: "x", ...provider } },
    { saml: { attribute_name: "a", attribute_value: "b", ...provider } },
    { oidc: { claim_name: "a", claim_value: "b", ...provider } },
  ];
  expect((await makePolicy("absent", { include })).include).toEqual(
    include.map((rule) =>
      "azureAD" in rule ? { azureAD: { ...rule.azureAD, name: "" } } : rule,
    ),
  );
});

test("a group or service token that a policy names can't be deleted", async () => {
  const group = await makeGroup();
  const service = await makeServiceToken();
  const policy = await makePolicy("names", {
    include: [
      { group: { id: group } },
      { service_token: { token_id: service.id } },
    ],
  });
  for (const [kind, id] of [
    ["groups", group],
    ["service_tokens", service.id],
  ] as const) {
    const remove = () =>
      raw(`DELETE /accounts/{account_id}/access/${kind}/{id}`, { id });
    expect((await refusal(remove())).status).toBe(400);
  }
  await access.deletePolicy({ account_id, policy_id: policy.id });
  await raw("DELETE /accounts/{account_id}/access/groups/{id}", { id: group });
});
