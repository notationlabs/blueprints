import { onTestFinished } from "vitest";
import {
  createVersion,
  createWorker,
  modules,
  removeWorkers,
} from "../workers/helpers.ts";
import { workTree } from "./git.ts";
import { until, uniqueName } from "./helpers.ts";

/**
 * How the remote sends a pack file:
 *
 * - `whole` sends it at once.
 * - `hang` sends half of it and then keeps the connection open.
 * - `cut` sends half of it and then closes the connection.
 * - `slow-N` sends half of it, and the rest after N seconds.
 * - `drip-N` sends a small part of it every second for N seconds.
 */
export type Delivery =
  "whole" | "hang" | "cut" | `slow-${number}` | `drip-${number}`;

// Speaks version 0 of Git's smart HTTP protocol for a repository with one
// branch. Every fetch gets the whole repository.
const server = (head: string, pack: string) => `
const pack = Uint8Array.from(atob(${JSON.stringify(pack)}), (c) => c.charCodeAt(0));
const encoder = new TextEncoder();
const line = (text) => (text.length + 4).toString(16).padStart(4, "0") + text;
const headers = (kind) => ({
  "content-type": "application/x-git-upload-pack-" + kind,
  "cache-control": "no-cache",
});
// Side band 1 carries the pack, in packets of less than 65520 bytes.
function packets(bytes) {
  const out = [];
  for (let i = 0; i < bytes.length; i += 65000) {
    const part = bytes.subarray(i, i + 65000);
    const prefix = encoder.encode((part.length + 5).toString(16).padStart(4, "0"));
    const packet = new Uint8Array(part.length + 5);
    packet.set(prefix);
    packet[4] = 1;
    packet.set(part, 5);
    out.push(packet);
  }
  return out;
}
export default {
  async fetch(request) {
    const { pathname } = new URL(request.url);
    const delivery = pathname.split("/")[1];
    if (pathname.endsWith("/info/refs")) {
      const capabilities = "side-band-64k shallow symref=HEAD:refs/heads/main agent=git/fixture";
      return new Response(
        line("# service=git-upload-pack\\n") + "0000" +
        line(${JSON.stringify(head)} + " HEAD\\0" + capabilities + "\\n") +
        line(${JSON.stringify(head)} + " refs/heads/main\\n") + "0000",
        { headers: headers("advertisement") },
      );
    }
    if (!pathname.endsWith("/git-upload-pack")) return new Response("none", { status: 404 });
    const body = await request.text();
    const band = body.includes("side-band");
    const send = (bytes) => (band ? packets(bytes) : [bytes]);
    const half = pack.length >> 1;
    const seconds = Number(delivery.split("-")[1] ?? 0);
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();
    const write = async () => {
      await writer.write(encoder.encode("0008NAK\\n"));
      if (delivery.startsWith("drip-")) {
        const size = Math.ceil(pack.length / seconds);
        for (let i = 0; i < pack.length; i += size) {
          for (const packet of send(pack.subarray(i, i + size))) await writer.write(packet);
          await sleep(1000);
        }
      } else {
        for (const packet of send(pack.subarray(0, half))) await writer.write(packet);
        if (delivery === "cut") return writer.abort(new Error("cut"));
        if (delivery === "hang") return sleep(600_000);
        await sleep(seconds * 1000);
        for (const packet of send(pack.subarray(half))) await writer.write(packet);
      }
      if (band) await writer.write(encoder.encode("0000"));
      await writer.close();
    };
    write().catch(() => {});
    return new Response(readable, { headers: headers("result") });
  },
};`;

/**
 * Deploys a Worker that serves a Git repository with `files` over HTTPS, and
 * deletes it when the test ends. Returns the hash of the repository's commit
 * and the URL for a way to deliver it.
 */
export async function remoteRepository(files: Record<string, string | Buffer>) {
  const git = await workTree();
  const head = await git.commit("remote", files);
  const pack = await git.pack();
  const name = uniqueName("remote");
  onTestFinished(removeWorkers);
  const worker = await createWorker(name, { subdomain: { enabled: true } });
  await createVersion(name, modules(server(head, pack.toString("base64"))));
  const url = (delivery: Delivery) =>
    `${worker.subdomain.url}/${delivery}/repository`;
  // A deployment takes a few seconds to reach every location.
  let answers = 0;
  await until(
    async () => {
      const clone = await workTree();
      const { ok } = await clone.run(["fetch", `${url("whole")}.git`, "main"]);
      answers = ok ? answers + 1 : 0;
    },
    () => answers >= 3,
  );
  return { head, url };
}
