---
name: reviewing-a-blueprint
description: Independently review blueprint scope, claims and test safety.
---

Compare the provider API with the proposed resource boundaries, exclusions and stored fields. Check for missing calls, nested fields, transitions and errors even when operation coverage is complete.

Check each claim against the proof criteria in `schema/index.d.ts`. Require a test or first-party source for factual claims and flag unsupported assumptions. Check each stored value, lifecycle call and observed error against the blueprint. Flag duplicate facts and misplaced notes.

Each test proves a behaviour that consumers rely on to manage the resource, and does not duplicate what other tests already prove.

Read the cited assertions. Could any test pass if the behaviour it claims to prove were false? For claims left untested, suggest how to reproduce the behaviour where feasible.

Challenge claims about every call or setter, omitted values, variants, ordering and negative results. Verify that live reads distinguish replacement, retention and clearing. Require evidence for create-only and immutable fields. An ignored update needs both a changed and an omitted value. Check account restrictions before treating a value as invalid.

Review cost gates, concurrency and cleanup on failure. Report actionable findings with file references and disclose any gaps in the review.
