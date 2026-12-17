import { expect, test } from "vitest";
import { workTree } from "../git.ts";
import { artifacts, missing, newRepository, sleep } from "../helpers.ts";

test("an expired token is refused by Git, is listed only as expired and cannot be revoked", async () => {
  const { at, created } = await newRepository();
  const token = await artifacts.createToken({
    ...at,
    repo: at.name,
    ttl: 60,
  });
  const git = await workTree();
  const use = () => git.remote(token.plaintext, "ls-remote", created.remote);
  expect((await use()).ok).toBe(true);

  await sleep(Date.parse(token.expires_at) - Date.now() + 3000);
  const refused = await use();
  expect(refused.ok).toBe(false);
  expect(refused.output).toContain("Invalid or expired token");

  const active = await artifacts.listTokens(at);
  expect(active.result.map((t) => t.id)).not.toContain(token.id);
  const expired = await artifacts.listTokens({ ...at, state: "expired" });
  expect(expired.result).toEqual([
    expect.objectContaining({ id: token.id, state: "expired" }),
  ]);
  await missing(
    artifacts.deleteToken({ ...at, id: token.id }),
    "Token not found",
  );
});
