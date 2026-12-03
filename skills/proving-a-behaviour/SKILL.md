---
name: proving-a-behaviour
description: Write and run a test that calls a provider's API and shows one behaviour. Use when asked to test a behaviour for a blueprint.
---

Write one vitest test file, `tests/<id>/<behaviour>.test.ts`, where `<id>` is the blueprint's `id`. The test calls the provider's API and asserts the behaviour you were asked to test.

In the test:
- For AWS, use the provider's SDK. If it is not already installed, install it.
- For a REST API, such as Cloudflare's, use the functions of the blueprint's client, in `blueprints/<id>.ts`. To send a value that the client's types refuse, or to make a call that no blueprint has, use the provider's transport, such as `call` in `blueprints/cloudflare/transport.ts`.
- Ensure the test actually proves the behaviour and does not report false positives or false negatives.
- Ensure resources being tested are created inside the test and torn down after.

Run the test with `pok test <file>`, which loads credentials from `.env`.

If the test must wait longer than the 10 minute default timeout, name it `<behaviour>.slow.test.ts`. `pok test` skips slow tests. Run them with `pok test --slow [file]`.

Report the behaviour the test showed and the test file's path.
