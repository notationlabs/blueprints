---
name: proving-a-behaviour
description: Write and run a test that calls a provider's API and shows one behaviour. Use when asked to test a behaviour for a blueprint.
---

Write one vitest test file, `tests/<id>/<behaviour>.test.ts`, where `<id>` is the blueprint's `id`. The test calls the provider's API and asserts the behaviour you were asked to test.

In the test:
- Use the provider's SDK. If it is not already installed, install it.
- Ensure the test actually proves the behaviour and does not report false positives or false negatives.
- Ensure resources being tested are created inside the test and torn down after.

Run the test with `pnpm test <file>`, which loads credentials from `.env`.

If the test must wait longer than the 10 minute default timeout, name it `<behaviour>.slow.test.ts`. `pnpm test` skips slow tests. Run them with `pnpm test:slow [file]`.

Report the behaviour the test showed and the test file's path.
