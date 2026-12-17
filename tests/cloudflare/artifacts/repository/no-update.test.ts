import { expect, test } from "vitest";
import { account, artifacts, newRepository } from "../helpers.ts";

// Sends a request that the client has no call for.
async function send(method: string, path: string) {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${account.account_id}/artifacts${path}`,
    {
      method,
      headers: {
        Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ description: "changed", scope: "read" }),
    },
  );
  return { status: response.status, body: await response.text() };
}

test.each(["PATCH", "PUT"])(
  "%s on a repository or a token answers as it does for a path that does not exist",
  async (method) => {
    const { at } = await newRepository();
    const { id } = await artifacts.createToken({ ...at, repo: at.name });
    const namespace = `/namespaces/${at.namespace}`;
    const nonsense = await send(method, `${namespace}/nonsense/${at.name}`);
    expect(nonsense.status).toBe(401);
    expect(JSON.parse(nonsense.body).errors).toEqual([
      { code: 10000, message: "Authentication error" },
    ]);
    expect(await send(method, `${namespace}/repos/${at.name}`)).toEqual(
      nonsense,
    );
    expect(await send(method, `${namespace}/tokens/${id}`)).toEqual(nonsense);
    const read = await artifacts.getRepository(at);
    expect(read.description).toBeNull();
    const tokens = await artifacts.listTokens(at);
    expect(tokens.result.find((t) => t.id === id)?.scope).toBe("write");
  },
);
