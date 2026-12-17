import { execFile } from "node:child_process";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { onTestFinished } from "vitest";

/** Creates a local Git repository that is deleted when the test ends. */
export async function workTree(branch = "main") {
  const cwd = await mkdtemp(join(tmpdir(), "bp-art-"));
  onTestFinished(() => rm(cwd, { recursive: true, force: true }));

  function run(args: string[], input?: string) {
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
        { cwd, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } },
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

  // Runs a Git command that authenticates to Artifacts with `token`.
  const remote = (token: string, ...args: string[]) =>
    run(["-c", `http.extraHeader=Authorization: Bearer ${token}`, ...args]);

  async function commit(message: string, files: Record<string, string> = {}) {
    for (const [path, text] of Object.entries(files)) {
      await mkdir(dirname(join(cwd, path)), { recursive: true });
      await writeFile(join(cwd, path), text);
    }
    await git("add", ".");
    await git("commit", "-q", "--allow-empty", "-m", message);
    return git("rev-parse", "HEAD");
  }

  await git("init", "-q", "-b", branch);
  return {
    git,
    run,
    remote,
    commit,
    link: (target: string, path: string) => symlink(target, join(cwd, path)),
  };
}
