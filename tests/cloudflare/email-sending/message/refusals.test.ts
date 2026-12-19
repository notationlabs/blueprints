import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  account_id,
  cleanUp,
  domain,
  email,
  failure,
  makeDomain,
  unique,
  zone_id,
} from "../helpers.ts";

// No message leaves the account: every recipient is suppressed for the whole
// account, at a test domain that has no mailbox.
let from: { address: string };
let to: { address: string }[];
let tag: string;
beforeAll(async () => {
  const address = `${unique("nobody")}@${domain("inbox")}`;
  const { id } = await email.createSuppression({ account_id, email: address });
  const stored = await email.getSuppression({ account_id, suppression_id: id });
  expect(stored).toMatchObject({
    email: address,
    expires_at: null,
    scope: { type: "account" },
  });
  const made = await makeDomain("from");
  tag = made.tag;
  from = { address: `sender@${made.name}` };
  to = [{ address }];
});
afterAll(cleanUp);

const content = { subject: "s", text: "t" };

test("a send without a recipient, a subject or a body is refused", async () => {
  for (const body of [
    { from, ...content },
    { from, to, text: "t" },
    { from, to, subject: "s" },
  ])
    expect(
      await failure(email.sendEmail({ account_id, ...body } as never)),
      JSON.stringify(Object.keys(body)),
    ).toMatchObject({
      status: 400,
      code: "10001",
      matched: { kind: "invalid input" },
    });
});

test("a send from a domain that isn't a sending domain is refused", async () => {
  expect(
    await failure(
      email.sendEmail({
        account_id,
        from: { address: `sender@${domain("unknown")}` },
        to,
        ...content,
      }),
    ),
  ).toMatchObject({
    status: 400,
    code: "10202",
    matched: { kind: "refused" },
  });
});

test("a new sending domain is refused as the sender for a while, though its DNS status is ready", async () => {
  const status = await email.getSendingDomainDnsStatus({
    zone_id,
    subdomain_id: tag,
  });
  expect(status.status).toBe("ready");
  const codes: (string | undefined)[] = [];
  for (let i = 0; i < 100 && codes.at(-1) !== "10205"; i++) {
    if (i) await sleep(3_000);
    const send = email.sendEmail({ account_id, from, to, ...content });
    codes.push((await failure(send)).code);
  }
  expect(codes[0]).toBe("10202");
  expect(codes.at(-1)).toBe("10205");
});

test("a send whose recipients are all suppressed is refused, whether or not the domain drops suppressed recipients", async () => {
  const refused = {
    status: 400,
    code: "10205",
    matched: { kind: "refused" },
  };
  for (const drop_suppressed_recipients of [false, true]) {
    await email.updateSendingDomain({
      zone_id,
      subdomain_id: tag,
      drop_suppressed_recipients,
    });
    expect(
      await failure(email.sendEmail({ account_id, from, to, ...content })),
    ).toMatchObject(refused);
    const mime_message = `From: ${from.address}\r\nTo: ${to[0]!.address}\r\nSubject: s\r\n\r\nt`;
    expect(
      await failure(
        email.sendRawEmail({
          account_id,
          from: from.address,
          recipients: [to[0]!.address],
          mime_message,
        }),
      ),
    ).toMatchObject(refused);
  }
});

test("a send with only cc, only bcc, only html, or addresses as strings is valid", async () => {
  const { address } = to[0]!;
  // The refusal of the suppressed recipient comes after the checks of the body.
  for (const body of [
    { from, cc: to, ...content },
    { from, bcc: to, ...content },
    { from, to, subject: "s", html: "<p>t</p>" },
    { from: from.address, to: address, ...content },
    { from: from.address, to: [address], ...content },
  ])
    expect(
      await failure(email.sendEmail({ account_id, ...body } as never)),
      JSON.stringify(Object.keys(body)),
    ).toMatchObject({ status: 400, code: "10205" });
});

test("a GET of an unknown message is refused", async () => {
  expect(
    await failure(
      email.getEmailMessage({ account_id, message_id: `<${domain("none")}>` }),
    ),
  ).toMatchObject({
    status: 404,
    code: "10402",
    matched: { kind: "not found" },
  });
});
