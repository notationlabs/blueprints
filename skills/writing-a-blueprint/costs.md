# Recording a blueprint run

Append results to the tables in [COST_CONTROL.md](../../COST_CONTROL.md). Treat a multi-service batch as one run. Report size separately for each service.

## Cost and duration

Include all models, reviews and fixes. Use `pok cost --help` for comparable API cost estimates. Count overlapping time once and include each model's spend. Mark partial measurements and leave unknowns as —.

| Phase | Ends when |
|---|---|
| Scope | The lead settles the initial scope |
| Build and test | The first independent implementation review starts |
| Review through final verification | All review fixes and final checks are complete |

Record elapsed time and estimated USD per phase. At each doubling of cumulative blueprint count, report the percentage decrease in average cost per blueprint since the last doubling. Use complete runs for this calculation.

## Service size

Count nonblank lines in the finished blueprint JSON files and separately in all TypeScript files under `tests/<provider>/<service>/`, including helpers. Exclude generated clients and package configuration.
