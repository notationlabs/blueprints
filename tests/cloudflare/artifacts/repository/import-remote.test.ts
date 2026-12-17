import { expect, test } from "vitest";
import {
  CloudflareError,
  CloudflareQuotaExceededError,
  CloudflareUnavailableError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  artifacts,
  expectError,
  failure,
  missing,
  reserveNamespace,
  settle,
  sleep,
} from "../helpers.ts";
import { remoteRepository } from "../remote.ts";

test("an import answers only when its repository can be read, and one that is not complete in a minute fails and leaves no repository", async () => {
  const remote = await remoteRepository({ "a.txt": "a".repeat(5000) });
  const namespace = reserveNamespace();
  await artifacts.createNamespace(namespace);
  const start = (delivery: Parameters<typeof remote.url>[0]) => {
    const at = { ...namespace, name: delivery };
    const started = Date.now();
    const result = settle(
      artifacts.importRepository({ ...at, url: remote.url(delivery) }),
    ).then((r) => ({ ...r, seconds: (Date.now() - started) / 1000 }));
    return { at, result };
  };

  const slow = start("slow-20");
  const hang = start("hang");
  const cut = start("cut");
  await sleep(10_000);
  for (const { at } of [slow, hang]) {
    expectError(
      await failure(artifacts.getRepository(at)),
      CloudflareUnavailableError,
      {
        code: "10302",
        status: 409,
        message: `Repository "${at.name}" is currently being imported and is not yet available.`,
      },
    );
  }

  const imported = await slow.result;
  expect(imported.ok).toBe(true);
  expect(imported.seconds).toBeGreaterThan(20);
  expect((await artifacts.listRefs(slow.at)).result.head.hash).toBe(
    remote.head,
  );

  const timedOut = await hang.result;
  expect(timedOut.seconds).toBeGreaterThan(50);
  expect(timedOut.seconds).toBeLessThan(90);
  expectError(!timedOut.ok && timedOut.error, CloudflareUnavailableError, {
    code: "10401",
    status: 504,
    message: "The request timed out. Please retry the operation.",
  });

  const broken = await cut.result;
  expect(!broken.ok && broken.error).toBeInstanceOf(CloudflareError);
  expect(!broken.ok && [broken.error.status, broken.error.code]).toEqual([
    500,
    "10400",
  ]);
  for (const { at } of [hang, cut]) {
    await missing(artifacts.getRepository(at), "Repository not found");
  }
});

test("an import refuses a repository with a file over 32 MiB and leaves no repository", async () => {
  const size = 33 * 1024 * 1024;
  const remote = await remoteRepository({ "big.bin": "\0".repeat(size) });
  const at = { ...reserveNamespace(), name: "repo" };
  expectError(
    await failure(
      artifacts.importRepository({ ...at, url: remote.url("whole") }),
    ),
    CloudflareQuotaExceededError,
    {
      code: "10402",
      status: 413,
      message: `Receive-pack object declares ${size} inflated bytes, exceeding the 33554432-byte limit.`,
    },
  );
  await missing(artifacts.getRepository(at), "Repository not found");
});
