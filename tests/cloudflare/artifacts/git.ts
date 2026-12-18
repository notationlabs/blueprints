import { execFile } from "node:child_process";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { onTestFinished } from "vitest";

/** Creates a local Git repository that is deleted when the test ends. */
export async function workTree(branch = "main") {
  const cwd = await mkdtemp(join(tmpdir(), "bp-art-"));
  onTestFinished(() => rm(cwd, { recursive: true, force: true }));

  function run(
    args: string[],
    { input, env }: { input?: string; env?: Record<string, string> } = {},
  ) {
    return new Promise<{ ok: boolean; output: string }>((resolve) => {
      const child = execFile(
        "git",
        // A credential helper could answer with a token of another test.
        [
          "-c",
          "credential.helper=",
          "-c",
          "user.name=Test",
          "-c",
          "user.email=test@example.com",
          ...args,
        ],
        {
          cwd,
          env: {
            ...process.env,
            // A rule of the user's Git config, such as one that rewrites
            // HTTPS URLs to SSH, would change what the tests reach.
            GIT_CONFIG_GLOBAL: "/dev/null",
            GIT_CONFIG_NOSYSTEM: "1",
            GIT_TERMINAL_PROMPT: "0",
            ...env,
          },
        },
        (error, stdout, stderr) =>
          resolve({ ok: !error, output: error ? stderr : stdout.trim() }),
      );
      child.stdin?.end(input);
    });
  }

  async function git(...args: string[]) {
    const { ok, output } = await run(args);
    if (!ok) throw new Error(`git ${args[0]} failed: ${output}`);
    return output;
  }

  // Runs a Git command that sends an Authorization header. The environment
  // carries it, because other users can read the arguments of a process.
  const authorized = (authorization: string, ...args: string[]) =>
    run(args, {
      env: {
        GIT_CONFIG_COUNT: "1",
        GIT_CONFIG_KEY_0: "http.extraHeader",
        GIT_CONFIG_VALUE_0: `Authorization: ${authorization}`,
      },
    });

  const remote = (token: string, ...args: string[]) =>
    authorized(`Bearer ${token}`, ...args);

  async function commit(
    message: string,
    files: Record<string, string | Buffer> = {},
  ) {
    for (const [path, text] of Object.entries(files)) {
      await mkdir(dirname(join(cwd, path)), { recursive: true });
      await writeFile(join(cwd, path), text);
    }
    await git("add", ".");
    await git("commit", "-q", "--allow-empty", "-m", message);
    return git("rev-parse", "HEAD");
  }

  // The pack file with every object of the repository.
  const pack = () =>
    new Promise<Buffer>((resolve, reject) => {
      execFile(
        "git",
        ["pack-objects", "--all", "--stdout", "-q"],
        { cwd, encoding: "buffer", maxBuffer: 1 << 28 },
        (error, stdout) => (error ? reject(error) : resolve(stdout)),
      ).stdin?.end();
    });

  await git("init", "-q", "-b", branch);
  return {
    git,
    run,
    authorized,
    remote,
    commit,
    pack,
    link: (target: string, path: string) => symlink(target, join(cwd, path)),
  };
}
