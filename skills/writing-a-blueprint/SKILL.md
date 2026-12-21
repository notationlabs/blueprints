---
name: writing-a-blueprint
description: Write or update resource blueprints and verify their claims against the provider's API.
---

# Writing a blueprint

## Set up the service

Each blueprint describes a resource within a service. For example, the R2 service ID is `cloudflare/r2` and the bucket blueprint ID is `cloudflare/r2/bucket`.

### Existing blueprints

Use `pok show <blueprint-id>` to inspect the current claims and citations. You can narrow the output to a section such as `calls` or a field such as `name`.

```sh
pok show cloudflare/r2/bucket calls
pok show cloudflare/r2/bucket --field name
```

### New blueprints

Look for `services/<provider>/<service>.json`. If it exists, the service is already registered and you can [define the scope](#define-the-scope).

For a new service, run `pok scaffold` using the AWS or Cloudflare instructions below. This creates the service file and a test helper at `tests/<provider>/<service>/helpers.ts`. When you run `pok discover`, the CLI reads the service file to locate the provider's API model.

#### AWS

Replace the `@aws-sdk/client-` prefix of the SDK package name with `aws/` to get the service ID. For example, `@aws-sdk/client-sfn` becomes `aws/sfn`. Supply the HTTPS URL of the service's Smithy JSON model. Include `--sdk` if the workspace doesn't already specify a version of this package.

```text
pok scaffold aws/<service> <smithy-url> [--sdk <version>]
pnpm install
```

For AWS, `pok scaffold` also creates a package under `blueprints/aws/<service>/`. The install step makes its SDK dependency available to the tests.

#### Cloudflare

Run `pok scaffold cloudflare/<service>` to select routes from Cloudflare's OpenAPI document by service name. If the name is ambiguous or the API spans several paths, pass the path prefixes as separate quoted arguments.

```text
pok scaffold cloudflare/<service> '<path-prefix>' '<another-path-prefix>'
```

A prefix ending in `/` selects descendants only. End a path in `$` to select just that route.

## Define the scope

Start tracking elapsed time and model usage for each [phase of the work](costs.md#phase-results).

Run `pok discover <service-id>` to list the operations in the API model. Check the list against the provider's documentation. If any Cloudflare routes are missing or unrelated, adjust the prefixes in the service file's `model.paths` and check the list again.

Follow [Scoping a blueprint](../scoping-a-blueprint/SKILL.md) to draft the inventory of blueprints and a behavioural oracle for each. Get the [scope reviews](reviews.md#scope-review) before implementation.

## Write the blueprint

Save each blueprint as `blueprints/<blueprint-id>.json`. Use the [schema](../../schema/index.d.ts) to decide where each fact belongs.

### Fields and behaviour

Record each fact once. Use a note only when the schema has no property for that behaviour. A missing property means the behaviour is unknown. For example, omitting `cannotClear` leaves open whether a caller can clear the field.

For notes, choose a status based on the evidence.

| Status | What to include |
|---|---|
| `verified` | Cite the test or source that directly establishes the behaviour. |
| `assumed` | Cite the partial evidence and explain what you inferred. |
| `unverified` | Explain what prevented verification in `testBlockedBy` and `testBlockReason`. Omit `proof` and `appliesTo`. |

### API calls

Define each call in the blueprint you assigned it to in the inventory. To refer to a call in another blueprint of the same service, use `blueprintId` and `call` where the schema permits a `CallRef`. Check that the call accepts a name whose template includes the referring blueprint's ID.

In the service file, list permanently excluded operations and the reason for each exclusion under `excluded`. Leave unfinished operations off that list so you can still see them in `pok coverage`.

### Version

Start a new blueprint at `1.0.0`. For existing blueprints, use a major release for breaking changes to identity, fields or behaviour, a minor release for new facts and a patch release for clarifications. Formatting alone leaves the version unchanged.

## Test the claims

Run `pok generate --scope <service-id>` to build the client the tests use. Run `pok check --scope <service-id>` to validate the blueprints as you work. You can use a blueprint ID with either command. Generating a single blueprint leaves the service client unchanged.

Follow [Proving a behaviour](../proving-a-behaviour/SKILL.md) to check the test account, run live tests and cite the results. Update the inventory and oracles as you discover new resources, calls or behaviours.

## Verify the finished work

Compare the blueprints and their tests with the final inventory and oracles. For each claim that still rests on documentation or an assumption, try to reproduce the behaviour with a live test. Explain what prevented you from testing any remaining claims.

Run `pok generate`, `pok format` and `pok check` without a scope to check the whole repository.

Even if you changed a single blueprint, `pok coverage` checks the citations of every blueprint in the service. Use the same named run to collect any missing results. [Preview the batch](../proving-a-behaviour/runs.md#decide-what-to-rerun) to see which files need live calls.

Run the following command for each affected service. Add `--openapi` for Cloudflare to check API references and token permission groups.

```text
pok coverage <service-id> --evidence --run <name>
```

Compare unaccounted operations with the inventory. For each missing citation, check the test path, name and verification date against the run. Rerun stale tests. If a passing test has no citation, check which claim it proves before citing it.

Complete the [implementation review](reviews.md#implementation-review) and verify any fixes. Then [record the cost and duration](costs.md).
