# Arranging independent reviews

Use the reviewers selected for the run. Open each reviewer in a separate interactive Rex pane beside yours, using your session and pane IDs.

```sh
rex split -s "$session" -b "$lead" -c "$PWD" --focus=false -- claude --model "$model" "$prompt"
rex split -s "$session" -b "$lead" -c "$PWD" --focus=false -- codex -m "$model" -c "model_reasoning_effort=$effort" "$prompt"
rex split -s "$session" -b "$lead" -c "$PWD" --focus=false -- droid "$prompt"
```

## Scope review

Give each reviewer the [scoping skill](../scoping-a-blueprint/SKILL.md), inventory and oracle. Revise the scope after the completeness review. Send the revised scope to the correctness reviewer.

### Completeness

> Find missing resources, API calls and behaviours, including failures that arise only when calls interact. For each missing behaviour, give the sequence of calls, the result a caller could see and the decision that depends on it.

### Correctness

> Flag incorrect resource boundaries, misplaced calls and investigations the evidence already answers. For each inconclusive investigation, show how two different answers to its question would produce the same observation. Specify the smallest change that would distinguish them.

Resolve the findings before implementation. Preserve existing coverage unless there is a reason to remove it.

## Implementation review

Give the reviewer the [review checklist](../reviewing-a-blueprint/SKILL.md), final scope and changes to inspect. Review can start while the last test batch runs. Wait for the results before claiming verification.

For an Opus lead, the default reviewers are a separate Opus session followed by Astra Medium. When a final reviewer is assigned, ask the implementation reviewer to involve them once satisfied.

Fix and verify findings from either reviewer. Return changes to the same implementation reviewer and repeat until the last reviewer approves.
