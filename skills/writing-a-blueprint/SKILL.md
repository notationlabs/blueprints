---
name: writing-a-blueprint
description: Author a service or update an individual resource blueprint.
---

For a new AWS service, use `pok scaffold aws/<service> <smithy-url> [--sdk <version>]`, then `pnpm install` and `pok preflight aws/<service> --region <region>`. Preflight checks identity and quotas.

For Cloudflare, use `pok scaffold cloudflare/<service> [path-prefix ...]`. Quote explicit OpenAPI prefixes when the service name is ambiguous or spans several routes. End a prefix in `$` to leave out its descendants. Check the selected paths with `pok discover`. Run `pok preflight cloudflare/<service>` with an account token or add `--user-token`. Only the reported reads have been tested.

Read all sources to form the full picture of the resource. Fields of a resource may be exposed by more than one API call.

Verify first-party claims, because they are often wrong. Only trust a third-party claim once you have verified it.

Draft the scope with `pok discover <provider>/<service> [operation]`. Give independently managed resources with their own keys separate blueprints.

During scoping, identify and surface prerequisites for complete verification so they can be arranged while implementation proceeds.

As lead, construct a behavioural oracle that captures everything a blueprint consumer needs to predict the observable behaviour of each resource. A consumer is a developer or tool using the blueprint to understand or interact with the resource.

Ask the council to review the scope and oracle for anything missing, anything that shouldn't be there and anything that's wrong. Keep both current as you discover new information.

Open each council member or reviewer interactively beside the lead in Rex. Use the lead's session and pane IDs. Choose the command for the requested model.

```sh
rex split -s "$session" -b "$lead" -c "$PWD" --focus=false -- claude --model "$model" "$prompt"
rex split -s "$session" -b "$lead" -c "$PWD" --focus=false -- agy --model "$model" -i "$prompt"
rex split -s "$session" -b "$lead" -c "$PWD" --focus=false -- codex -m "$model" -c "model_reasoning_effort=$effort" "$prompt"
```

Test consumer-visible behaviour where possible. Reuse existing evidence.

Use one persistent lead for implementation by default. Check prerequisites before provisioning and follow [proving a behaviour](../proving-a-behaviour/SKILL.md) for live evidence.

Use `pok show <blueprint-id>` for a compact view with citations. Append a section name or `--field <path>` to narrow it.

Write `blueprints/<provider>/<service>/<resource>.json` against `schema/index.d.ts`. Record each fact once in its schema property. Reserve notes for facts without a property and disclose assumptions and gaps. A missing property means unknown.

Start at 1.0.0. Bump major for breaking changes to identity, fields or semantics, minor for new facts and patch for clarifications. Formatting alone needs no bump.

Use `--scope <service-or-blueprint-id>` with `pok generate` or `pok check` during development. Resource generation writes just the resource module.

Run `pok generate`, `pok format`, `pok check` and `pok coverage <provider>/<service> --evidence --run <name>` to reconcile citations against the final verification run. For Cloudflare, add `--openapi` to check model references and permission groups.

Assign each operation to its owning blueprint. Reference shared calls by `blueprintId` and `call`. Leave operations for unfinished resources visible and justify permanent exclusions in `services/<provider>/<service>.json`.

Reconcile the implementation against the final scope and behavioural oracle. Resolve discrepancies and fix defects uncovered during verification.

For each claim that still relies on documentation or assumptions, consider how you could create the conditions needed to test it. Verify it live wherever feasible and explain what prevents verification of any remaining claims.

When you consider the work complete, get an independent [review](../reviewing-a-blueprint/SKILL.md) before publication.

If Opus leads, use a separate Opus session for implementation review. Ask that reviewer to request a final review from Astra Medium once satisfied. The lead fixes and verifies findings from either reviewer, then returns the changes to the same Opus reviewer. Repeat with the same reviewers until Astra approves the final changes.

Append results only to the tables in `COST_CONTROL.md`. Record a multi-service batch as one run with one phase row. Only report size separately by service. Include all models, reviews and fixes. Use `pok cost --help` for comparable API cost estimates. Mark partial measurements and leave unknowns blank with an em dash. At each doubling of cumulative blueprint count, report the percentage decrease in average cost per blueprint from the previous doubling milestone using complete runs.

Split elapsed time and estimated USD by milestone. Scope ends when the lead settles the initial scope. Build and test ends when the first independent implementation review starts. Include all subsequent work through final verification in the last phase. Count concurrent time once and include each model's spend.

For service size, count nonblank lines in the finished blueprint JSON files and separately in all TypeScript files under `tests/<provider>/<service>/`, including helpers. Exclude generated clients and package configuration.
