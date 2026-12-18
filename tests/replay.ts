// Loaded before each test file by `pok test --replay`. Replay judges saved
// observations, so a test that tries to reach a provider, or that has no saved
// observation, must not run live and must not count as evidence.
import childProcess from "node:child_process";
import dgram from "node:dgram";
import dns from "node:dns";
import { syncBuiltinESMExports } from "node:module";
import net from "node:net";
import workerThreads from "node:worker_threads";
import { afterAll, afterEach } from "vitest";
import type { ObservationMeta } from "../cli/lib/files/tests.ts";

const attempts: string[] = [];
function block(target: object, name: string, what: string) {
  Object.defineProperty(target, name, {
    configurable: true,
    writable: true,
    value: function () {
      attempts.push(what);
      throw new Error(`Replay blocked ${what}.`);
    },
  });
}

// fetch, http, https, http2 and tls all connect through this method.
block(net.Socket.prototype, "connect", "a network connection");
for (const name of ["connect", "send"])
  block(dgram.Socket.prototype, name, "a network connection");
for (const target of [
  dns,
  dns.promises,
  dns.Resolver.prototype,
  dns.promises.Resolver.prototype,
])
  for (const name of Object.getOwnPropertyNames(target))
    if (/^(lookup|resolve|reverse)/.test(name))
      block(target, name, "a DNS query");
// A subprocess or thread would not have these blocks.
block(childProcess.ChildProcess.prototype, "spawn", "a subprocess");
for (const name of ["spawnSync", "execSync", "execFileSync"])
  block(childProcess, name, "a subprocess");
block(workerThreads, "Worker", "a thread");
syncBuiltinESMExports();

const blocked = () =>
  new Error(`The test tried to start ${[...new Set(attempts)].join(" and ")}.`);

// A test can catch the error of a blocked call and pass, so this looks at the
// attempts and not at the result.
afterEach(({ task }) => {
  const meta = task.meta as ObservationMeta;
  if (meta.unjudged) return;
  if (!attempts.length && meta.observations?.length) return;
  meta.unjudged = true;
  throw attempts.length
    ? blocked()
    : new Error("The test has no saved observation to judge.");
});

// The hooks that clean up after a test run after afterEach.
afterAll(() => {
  if (attempts.length) throw blocked();
});
