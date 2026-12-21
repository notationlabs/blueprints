# Independent blueprint reviews

## Scope review

Use separate reviewers for completeness and correctness. Give each reviewer the task, the [scoping skill](../scoping-a-blueprint/SKILL.md), the sources you used and the paths to the inventory and oracles.

Send the completeness prompt first. Check the findings against the sources and update the scope. Give the revised documents to the correctness reviewer. Resolve any errors before implementation.

### Completeness prompt

> Which resources or calls are missing? Where could the order of calls or a change to a related resource affect the outcome? For each missing behaviour, give the starting state, the calls to make, what to check and which decision depends on the result.

### Correctness prompt

> Which blueprints should be combined or split? Flag misplaced calls, predictions that conflict with the evidence and questions the sources already answer. If a proposed test could give the same result for two different behaviours, name both behaviours and suggest a check that distinguishes them.

## Implementation review

Ask an independent reviewer to check the changes against the [review checklist](../reviewing-a-blueprint/SKILL.md) and the final inventory and oracles. Give them the base commit, any new files outside the diff and the name of the test run. They can review the code while the last batch runs. Send the results when it finishes.

Use the reviewers chosen for the run. If Opus leads and no reviewers were specified, ask a separate Opus session to review the implementation and Astra Medium to give the final review.

1. Fix the issues you confirm and verify the changes. Ask the same implementation reviewer to check the fixes.
2. If a final reviewer was assigned, ask the implementation reviewer to request that review once satisfied with the changes.
3. If the final reviewer finds a defect, fix it and return to the implementation reviewer. Repeat with the same reviewers until they approve the changes.

## Open a reviewer in Rex

Run the command for the chosen reviewer from the repository root. Use the lead's Rex session ID for `$session` and pane ID for `$lead`. Set `$prompt` to the review request, including the file paths.

For Claude or Codex, set `$model` and `$effort` to the requested model and reasoning level. Droid uses its configured default. Each command opens an interactive pane beside the lead.

```sh
rex split -s "$session" -b "$lead" -c "$PWD" --focus=false -- claude --model "$model" --effort "$effort" "$prompt"
rex split -s "$session" -b "$lead" -c "$PWD" --focus=false -- codex -m "$model" -c "model_reasoning_effort=$effort" "$prompt"
rex split -s "$session" -b "$lead" -c "$PWD" --focus=false -- droid "$prompt"
```
