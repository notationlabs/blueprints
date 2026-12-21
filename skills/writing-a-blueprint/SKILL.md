---
name: writing-a-blueprint
description: Lead a blueprint change from scope through implementation, verification and independent review.
---

# Writing a blueprint

A blueprint tells a developer or tool how to manage a resource through the provider's API. Every claim should help the caller make a decision.

## Set up the service

For an existing blueprint, inspect the current claims and citations with `pok show <blueprint-id>`. Append a section name or `--field <path>` to narrow the output.

Scaffold new services before running `pok discover`. Check access before provisioning.

| Provider | New service | Access check |
|---|---|---|
| AWS | `pok scaffold aws/<service> <smithy-url> [--sdk <version>]`, then `pnpm install` | `pok preflight aws/<service> --region <region>` checks identity and quotas. |
| Cloudflare | `pok scaffold cloudflare/<service> [path-prefix ...]` | `pok preflight cloudflare/<service>` checks an account token. Add `--user-token` for a user token. Only the reported reads have been tested. |

For Cloudflare, supply quoted OpenAPI prefixes if the service name is ambiguous or spans several routes. End a prefix in `$` to exclude descendants. Check the selected paths with `pok discover`.

## Define the scope

Use [scoping a blueprint](../scoping-a-blueprint/SKILL.md) to produce one inventory for the change and a behavioural oracle for each affected blueprint. Flag verification prerequisites early so they can be arranged while work proceeds.

Get the [scope reviews](reviews.md#scope-review) before implementation. Keep the inventory and oracle current as you discover new information.

## Implement and test

Write each blueprint in `blueprints/<provider>/<service>/<resource>.json` against the [schema](../../schema/index.d.ts).

- Record each fact once in its schema property. Use notes for behaviour without a property. A missing property means unknown.
- Define each call in its owning blueprint. For shared calls within a service, use `blueprintId` and `call` where the schema permits a `CallRef`.
- Justify permanent exclusions in `services/<provider>/<service>.json`. Leave unfinished operations visible in coverage.

Reuse existing evidence. Follow [proving a behaviour](../proving-a-behaviour/SKILL.md) for live tests.

During development, limit `pok generate` and `pok check` with `--scope <service-or-blueprint-id>`. Resource generation writes only that resource's module.

## Verify the result

Compare the implementation with the final inventory and oracle. Resolve discrepancies. For claims supported only by documentation or assumptions, verify them live wherever feasible and explain any remaining gaps.

Start new blueprints at 1.0.0. Bump major for breaking changes to identity, fields or semantics, minor for new facts and patch for clarifications. Formatting alone needs no bump.

Run `pok generate`, `pok format` and `pok check`. For each service, reconcile citations and outstanding operations with `pok coverage <provider>/<service> --evidence --run <name>`. Add `--openapi` for Cloudflare to check model references and permission groups.

## Finish the run

Obtain an independent [implementation review](reviews.md#implementation-review). Fix and verify findings before publication. [Record the results](costs.md) once final verification is complete.
