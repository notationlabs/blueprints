---
name: writing-a-blueprint
description: Author a service or update an individual resource blueprint.
---

For a new AWS service, use `pok scaffold aws/<service> <smithy-url> [--sdk <version>]`, then `pnpm install` and `pok preflight aws/<service> --region <region>`. Confirm any required write access separately.

For Cloudflare, use `pok scaffold cloudflare/<service> [path-prefix ...]`. Quote explicit OpenAPI prefixes when the service name is ambiguous or spans several routes. Check the selected paths with `pok discover`. Run `pok preflight cloudflare/<service>` with an account token or add `--user-token`. Only the reported reads have been tested.

Draft the scope with `pok discover <provider>/<service> [operation]`. Use Rex to consult other models on omissions and uncertain boundaries. Agree which resources own each operation and why any are excluded. Give independently managed resources with their own keys separate blueprints.

Compare the provider’s documentation, model and published code across calls. Check third-party implementations for gaps. Test consumer-visible behaviour where possible, including claims from the provider. Reuse existing evidence.

Use one persistent lead for implementation by default. Check prerequisites before provisioning and follow [proving a behaviour](../proving-a-behaviour/SKILL.md) for live evidence.

Write `blueprints/<provider>/<service>/<resource>.json` against `schema/index.d.ts`. Record each fact once in its schema property. Reserve notes for facts without a property and disclose assumptions and gaps. A missing property means unknown. Confirm third-party claims against first-party sources or live tests.

Start at 1.0.0. Bump major for breaking changes to identity, fields or semantics, minor for new facts and patch for clarifications. Formatting alone needs no bump.

Use `--scope <service-or-blueprint-id>` with `pok generate` or `pok check` during development. Resource generation writes just the resource module.

Run `pok generate`, `pok format`, `pok check` and `pok coverage <provider>/<service> --evidence`. Assign each operation to its owning blueprint. Reference shared calls by `blueprintId` and `call`. Leave operations for unfinished resources visible and justify permanent exclusions in `services/<provider>/<service>.json`.

Get an independent [review](../reviewing-a-blueprint/SKILL.md) before publication.

On completing a service, append end-to-end results to `COST_CONTROL.md` across all participating models, including review and fixes. Use comparable API prices. Mark partial measurements and leave unknowns blank with an em dash. At each doubling of cumulative blueprint count, report the percentage decrease in average cost per blueprint from the previous doubling milestone using complete runs.
