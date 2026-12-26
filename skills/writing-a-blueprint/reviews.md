# Independent blueprint reviews

## Scope review

Give each reviewer the task, the [scoping skill](../scoping-a-blueprint/SKILL.md) and the paths to the extracts, inventory and oracles.

1. Ask a reviewer to check [completeness](#completeness-prompt). Verify the findings and update the scope.
2. Give the revised scope to a different reviewer to check [correctness](#correctness-prompt). Verify the findings and resolve any errors before implementation.

### Completeness prompt

> Which resources or calls are missing? Use the [oracle questions](../scoping-a-blueprint/SKILL.md#choosing-what-to-investigate) to look for assumptions the tests leave unchallenged. For each missing behaviour, give the starting state, the calls to make, what to check and which decision depends on the result.

### Correctness prompt

> Which blueprints should be combined or split? Flag misplaced calls, predictions that misrepresent a source and tests whose outcome would make no difference to the caller. If a proposed test could give the same result for two different behaviours, name both behaviours and suggest a check that distinguishes them.

## Implementation review

If the user named the reviewers, use those. If Opus leads and no reviewers were specified, use a separate Opus session for implementation review and Astra Medium for final review. If another model leads, use a new session of the same model for each review and skip the final review.

Give the implementation reviewer the following.

- The [review checklist](../reviewing-a-blueprint/SKILL.md), final inventory and oracles.
- The base commit and paths to any untracked files.
- The test run name and results. If the last batch is still running, send the results when it finishes.

### Review fixes

1. Verify each finding against the source or the live API. Fix confirmed defects and test the changes. For each finding you reject, write down the evidence.
2. Return the changes and the rejected findings to the same implementation reviewer. Ask them to [check the corrections](../reviewing-a-blueprint/SKILL.md#check-the-corrections) only.
3. If the reviewer finds a defect in a correction, fix it and ask for a second check of that correction.
4. If a final reviewer was assigned, ask them to review the corrected work. Repeat steps 1 to 3 once for their findings.
5. Stop after the second check of each review. Give the user any finding that is still open, with its location, the evidence and the reason it wasn't resolved.

## Open a reviewer in Rex

1. Run the command for your chosen reviewer from the repository root. It opens an interactive pane beside the lead, in the same folder as the lead. The reviewer then has the lead's files, and doesn't need to be told to trust the folder.
2. In `$prompt`, ask the reviewer to write its findings to `<provider>/<service>/scope/review-<name>.md`, and to write `Review complete` as the last line.
3. Wait until the file has that line, then read it.
4. To return corrections to the same reviewer, send them to its pane with `rex send`. Name a new findings file for each check.

| Variable | Value |
|---|---|
| `$session`, `$lead` | The lead's Rex session ID and pane ID, respectively |
| `$prompt` | The review request, including file paths |
| `$model`, `$effort` | The requested model and reasoning level for Claude or Codex. Droid uses its configured default. |

```sh
rex split -s "$session" -b "$lead" -c "$PWD" --focus=false -- claude --model "$model" --effort "$effort" --permission-mode auto "$prompt"
rex split -s "$session" -b "$lead" -c "$PWD" --focus=false -- codex -m "$model" -c "model_reasoning_effort=$effort" "$prompt"
rex split -s "$session" -b "$lead" -c "$PWD" --focus=false -- droid "$prompt"
```
