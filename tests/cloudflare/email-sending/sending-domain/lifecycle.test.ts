import { afterAll, expect, test } from "vitest";
import {
  cleanUp,
  domain,
  email,
  failure,
  makeDomain,
  removeDomain,
  zone_id,
} from "../helpers.ts";

afterAll(cleanUp);

test("a create returns the domain with its defaults, and the GET and the list return it at once", async () => {
  const name = domain("create");
  const made = await email.createSendingDomain({ zone_id, name });
  expect(made).toEqual({
    id: made.tag,
    tag: expect.stringMatching(/^[0-9a-f]{32}$/),
    name,
    enabled: true,
    preview_enabled: true,
    drop_suppressed_recipients: false,
    return_path_domain: `cf-bounce.${name}`,
    dkim_selector: "cf-bounce",
    created: expect.any(String),
    modified: made.created,
  });
  expect(
    await email.getSendingDomain({ zone_id, subdomain_id: made.tag }),
  ).toEqual(made);
  const result = await email.listSendingDomains({ zone_id });
  expect(result.find(({ tag }) => tag === made.tag)).toEqual(made);
});

test("a create in upper case stores the name in lower case, and a second create of the name is refused", async () => {
  const name = domain("case");
  const made = await makeDomain("case", name.toUpperCase());
  expect(made.name).toBe(name);
  expect(
    await failure(email.createSendingDomain({ zone_id, name })),
  ).toMatchObject({
    status: 409,
    code: "2040",
    matched: { kind: "already exists" },
  });
  const result = await email.listSendingDomains({ zone_id });
  expect(result.filter((d) => d.name === name)).toEqual([made]);
});

test("a PATCH changes the preference that it sends and keeps the other", async () => {
  const made = await makeDomain("patch");
  const at = { zone_id, subdomain_id: made.tag };
  const modified = expect.any(String);
  expect(
    await email.updateSendingDomain({ ...at, preview_enabled: false }),
  ).toEqual({ ...made, preview_enabled: false, modified });
  const both = { preview_enabled: false, drop_suppressed_recipients: true };
  expect(
    await email.updateSendingDomain({
      ...at,
      drop_suppressed_recipients: true,
    }),
  ).toEqual({ ...made, ...both, modified });
  expect(await email.getSendingDomain(at)).toEqual({
    ...made,
    ...both,
    modified,
  });
  await email.updateSendingDomain({ ...at, preview_enabled: true });
  expect(await email.getSendingDomain(at)).toEqual({
    ...made,
    drop_suppressed_recipients: true,
    modified,
  });
});

test("a PATCH without a preference, or with one of another type, is refused and changes nothing", async () => {
  const made = await makeDomain("patchbad");
  const at = { zone_id, subdomain_id: made.tag };
  expect(await failure(email.updateSendingDomain(at as never))).toMatchObject({
    status: 422,
    code: "2007",
    matched: { kind: "invalid input" },
  });
  expect(
    await failure(
      email.updateSendingDomain({ ...at, preview_enabled: "no" } as never),
    ),
  ).toMatchObject({
    status: 422,
    code: "2003",
    matched: { kind: "invalid input" },
  });
  expect(await email.getSendingDomain(at)).toEqual(made);
});

test("a DELETE removes the domain, every later call on its tag is refused, and a new create gives another tag", async () => {
  const made = await makeDomain("delete");
  const at = { zone_id, subdomain_id: made.tag };
  expect((await email.deleteSendingDomain(at)) ?? null).toBeNull();
  const missing = { status: 404, code: "2033", matched: { kind: "not found" } };
  expect(await failure(email.getSendingDomain(at))).toMatchObject(missing);
  expect(await failure(email.deleteSendingDomain(at))).toMatchObject(missing);
  const result = await email.listSendingDomains({ zone_id });
  expect(result.filter(({ name }) => name === made.name)).toEqual([]);
  await removeDomain(made);
  const again = await makeDomain("delete", made.name);
  expect(again.tag).not.toBe(made.tag);
});
