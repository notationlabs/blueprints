---
name: writing-a-blueprint
description: Author a service or update an individual resource blueprint.
---

For a new service, draft the scope from the provider model. Use Rex to consult other models on omissions and uncertain boundaries. Agree which resources own each operation and why any are excluded. Give independently managed resources with their own keys separate blueprints.

Use one persistent lead for implementation by default. Check prerequisites before provisioning and follow [proving a behaviour](../proving-a-behaviour/SKILL.md) for live evidence.

Write `blueprints/<provider>/<service>/<resource>.json` against `schema/index.d.ts`. Record each fact once in its schema property. Reserve notes for facts without a property and disclose assumptions and gaps. A missing property means unknown. Confirm third-party claims against first-party sources or live tests.

Start at 1.0.0. Bump major for breaking changes to identity, fields or semantics, minor for new facts and patch for clarifications. Formatting alone needs no bump.

Run `pok generate`, `pok format`, `pok check` and `pok coverage <provider>/<service>`. Get an independent [review](../reviewing-a-blueprint/SKILL.md) before publication.

On completing a service, append end-to-end results to `COST_CONTROL.md` across all participating models, including review and fixes. Use comparable API prices. Mark partial measurements and leave unknowns blank with an em dash. At each doubling of cumulative blueprint count, report the percentage decrease in average cost per blueprint from the previous doubling milestone using complete runs.
