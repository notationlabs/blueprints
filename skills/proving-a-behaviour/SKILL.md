---
name: proving-a-behaviour
description: Prove a blueprint claim with a live provider test.
---

Use the generated client in `tests/<id>/<behaviour>.test.ts`. Use the provider SDK for unmodelled calls or transport details. Check errors with `expectError` from `tests/helpers.ts` and distinguish ambiguous matches with `matchError`. Separate account restrictions from invalid inputs.

For new AWS services, use `fixtures()` from the scaffolded helper. Unreleased fixture IDs stay in `node_modules/.cache/blueprints/fixtures/`. Own each fixture and register cleanup as soon as it exists, including unexpected successes. Bound polling, attempt all cleanups and check for leftovers. Create any required Organizations policy inside the test, attach only to the test account, then detach and delete it. Leave existing policies untouched.

Use `pok test <file> --evidence` to get citations and `--record` to refresh existing ones. Use `.slow.test.ts` and `--slow` for rare cases or waits over ten minutes. Tag billable tests `cost`, keep their setup inside the gate, and run with `--cost` only when requested. Warn before incurring charges. Isolate quota exhaustion behind explicit opt-in and check the applied quota first.
