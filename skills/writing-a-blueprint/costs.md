# Measuring blueprint creation costs

Measure from the start of scoping through final verification. Append results only to the tables in [COST_CONTROL.md](../../COST_CONTROL.md). Treat a batch of services as a single run. Split the results by service only in the size table.

## Cost per blueprint

Include every session that contributed to the run, from initial scoping through review and fixes. Group token counts by model. Count uncached input, cached input and output separately.

For a run that created blueprints, use `pok cost --help` to see which models the CLI can price. Pass the model ID and token counts for each supported session to `pok cost`. Set `--blueprints` to the number of blueprints created across the batch. The command prints estimated API costs in USD by model, in total and per blueprint.

Include the cost of other models when you can establish their rates. Mark incomplete totals as partial. Use `—` for unknown values and for cost per blueprint if the run only updated existing blueprints.

## Phase results

For each phase, record elapsed time and API cost. If two sessions run concurrently, include both costs and count the overlapping time once.

| Phase | Start | End |
|---|---|---|
| Scope | Work begins | The lead accepts the scope after review |
| Build and test | Scope is accepted | An independent reviewer starts reviewing the implementation |
| Review through final verification | Implementation review begins | The lead finishes verifying the reviewed changes |

## Learning rate

Count only complete runs. The first complete run produced three blueprints, so the milestones are 3, 6, 12, 24, 48 and so on. Calculate the rate at the end of the batch that reaches or crosses each milestone. Include the whole batch. For example, the six-blueprint milestone uses the totals after seven blueprints.

```text
Cumulative cost per blueprint = total API cost to date / blueprints created to date
Learning rate = (1 − current cost per blueprint / previous cost per blueprint) × 100%
```

## Service size

For each service, count nonblank lines in the finished blueprint JSON files. Separately count nonblank lines in the TypeScript files under `tests/<provider>/<service>/`, including test helpers. Exclude generated clients and package configuration.
