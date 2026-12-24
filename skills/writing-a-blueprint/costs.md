# Measuring blueprint creation costs

Append results only to the tables in [COST_CONTROL.md](../../COST_CONTROL.md).

| Table | What to record |
|---|---|
| Blueprint creation costs | Token counts and estimated API cost per model, followed by the total for the run. |
| Phase results | A single row covering the entire run, even if you worked on several services. |
| Service size | A separate row for each service. |

## Cost per blueprint

Include all sessions from scoping through final verification, including reviews and fixes.

Use `pok cost --help` to see which models the CLI can price. Supply the model ID, uncached input, cached input and output tokens for each session.

```sh
pok cost gpt-6.3-astra 990294 82422784 198311 gemini-4-neon 795739 13016252 106767 --blueprints 3
```

This example reproduces the Cloudflare Vectorize estimate of $54.77 in total and $18.26 per blueprint.

Include other models at their known API rates. Mark incomplete totals as partial and use `—` for unknown values.

If you only updated existing blueprints, skip `pok cost` and enter `—` for cost per blueprint.

## Phase results

For each phase, record elapsed time and API cost. If two sessions run concurrently, include both costs and count the overlapping time once.

| Phase | Start | End |
|---|---|---|
| Scope | Work begins | The lead accepts the scope after review |
| Build and test | Scope is accepted | An independent reviewer starts reviewing the implementation |
| Review through final verification | Implementation review begins | The lead finishes verifying the reviewed changes |

## Learning rate

Use complete runs only. Calculate the rate when the cumulative blueprint count reaches or crosses each doubling milestone (3, 6, 12, 24, 48, …).

Include the whole batch. For example, the first two complete runs produced three and four blueprints. Use the total cost of all seven for the six-blueprint milestone.

```text
Cumulative cost per blueprint = total API cost to date / blueprints created to date
Learning rate = (1 − current cost per blueprint / previous cost per blueprint) × 100%
```

## Service size

Count nonblank lines in each service's finished files.

| Column | Files to include |
|---|---|
| Blueprint lines | Blueprint JSON files only. Exclude package configuration. |
| Test lines | All TypeScript files under `tests/<provider>/<service>/`, including helpers. |
