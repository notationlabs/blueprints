# Independent blueprint reviews

## Scope review

Give each reviewer the task, the [scoping skill](../scoping-a-blueprint/SKILL.md) and the paths to the evidence, inventory and oracles.

1. Ask a reviewer to check [completeness](#completeness-prompt). Verify the findings and update the scope.
2. Give the revised scope to a different reviewer to check [correctness](#correctness-prompt). Resolve any errors before implementation.

### Completeness prompt

> Which resources or calls are missing? Use the [oracle questions](../scoping-a-blueprint/SKILL.md#choosing-what-to-investigate) to look for assumptions the tests leave unchallenged. For each missing behaviour, give the starting state, the calls to make, what to check and which decision depends on the result.

### Correctness prompt

> Which blueprints should be combined or split? Flag misplaced calls, predictions that misrepresent a source and tests whose outcome would make no difference to the caller. If a proposed test could give the same result for two different behaviours, name both behaviours and suggest a check that distinguishes them.

## Implementation review

Use the reviewers selected for the run. If Opus leads and no reviewers were specified, use a separate Opus session for implementation review and Astra Medium for final review.

Give the implementation reviewer the following.

- The [review checklist](../reviewing-a-blueprint/SKILL.md), final inventory and oracles.
- The base commit and paths to any untracked files.
- The test run name and results. If the last batch is still running, send the results when it finishes.

### Review fixes

1. Verify the findings, fix confirmed defects and test the changes.
2. Return the changes to the same implementation reviewer for approval.
3. If a final reviewer was assigned, ask the implementation reviewer to request the final review once satisfied.

If the final reviewer finds a defect, repeat the process with the same reviewers until they approve the changes.

## Open a reviewer in Rex

Run the command for your chosen reviewer from the repository root. It opens an interactive pane beside the lead.

| Variable | Value |
|---|---|
| `$session`, `$lead` | The lead's Rex session ID and pane ID, respectively |
| `$prompt` | The review request, including file paths |
| `$model`, `$effort` | The requested model and reasoning level for Claude or Codex. Droid uses its configured default. |

```sh
rex split -s "$session" -b "$lead" -c "$PWD" --focus=false -- claude --model "$model" --effort "$effort" "$prompt"
rex split -s "$session" -b "$lead" -c "$PWD" --focus=false -- codex -m "$model" -c "model_reasoning_effort=$effort" "$prompt"
rex split -s "$session" -b "$lead" -c "$PWD" --focus=false -- droid "$prompt"
```
