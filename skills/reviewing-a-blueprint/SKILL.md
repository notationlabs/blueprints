---
name: reviewing-a-blueprint
description: Independently review blueprint scope, claims and test safety.
---

Use `pok show <blueprint-id>` for a compact view with citations. Append a section name or `--field <path>` to narrow it.

## Review checklist

- [ ] **Scope.** Compare the provider API, final scope and behavioural oracle. Check resource boundaries, exclusions, lifecycle calls, nested fields, transitions and observed errors even when operation coverage is complete.
- [ ] **Blueprint.** Check each stored value and behaviour against `schema/index.d.ts`. Flag duplicate facts, misplaced notes and unsupported assumptions.
- [ ] **Evidence.** Check each claim against its cited assertions or first-party source. Could the test pass if the claim were false? Suggest how to reproduce untested behaviour where feasible.
- [ ] **Edge cases.** Check every call and setter covered by a claim, including variants, ordering and negative results. Require proof for create-only and immutable fields. Distinguish account restrictions from invalid values.
- [ ] **Updates.** Verify that live reads distinguish replacement, retention and clearing. For ignored updates, check both changing and omitting the field.
- [ ] **Tests.** Check that each test proves a distinct behaviour consumers rely on. Review cost gates, concurrency and cleanup on failure.

Report actionable findings with file references and disclose any gaps in the review.
