import { expect, test } from "vitest";
import { workTree } from "../git.ts";
import { artifacts, newRepository, sleep } from "../helpers.ts";

test("the browser content routes answered not found for valid tokens during a minute, and refuse other tokens and writes", async () => {
  const { at, created } = await newRepository();
  const other = await newRepository();
  const git = await workTree();
  const commit = await git.commit("first", { "a.txt": "a" });
  const push = await git.remote(created.token, "push", created.remote, "main");
  expect(push.ok).toBe(true);
  const read = await artifacts.createToken({
    ...at,
    repo: at.name,
    scope: "read",
  });

  const base = created.remote.replace("/git/", "/content/").slice(0, -4);
  const answer = async (token: string, path: string, method = "GET") => {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}` },
    });
    const { errors } = (await response.json()) as {
      errors: { code: number }[];
    };
    return [response.status, errors[0]?.code];
  };
  const routes = [
    "/refs",
    "/log",
    "/tree",
    `/commit/${commit}`,
    `/tree/${commit}`,
    `/blob/${await git.git("rev-parse", "HEAD:a.txt")}`,
    "/file?ref=main&path=a.txt",
    "/raw/main/a.txt",
  ];
  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt > 0) await sleep(15_000);
    for (const token of [read.plaintext, created.token]) {
      for (const route of routes) {
        expect(await answer(token, route), route).toEqual([404, 10200]);
      }
    }
  }
  for (const token of [read.plaintext, created.token]) {
    expect(await answer(token, "/refs", "POST")).toEqual([405, 10100]);
  }
  expect(await answer(other.created.token, "/refs")).toEqual([403, 10002]);
  // The same repository and file exist for the REST API.
  const file = await artifacts.getRawFile({
    ...at,
    ref: "main",
    path: "a.txt",
  });
  expect(new TextDecoder().decode(file.body)).toBe("a");
});
