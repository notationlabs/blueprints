---
name: reviewing-a-blueprint
description: Review a blueprint and its tests against the acceptance criteria. Use when asked to review or cross-check a blueprint.
---

Review `blueprints/<id>.json` and the tests it cites, in `tests/<id>/`.

Checklist:

1. Every value that the provider stores on the resource is a field. A thing that is created and deleted on its own, with its own key, is a separate resource, not a field.
2. Every call that a program needs to create, read, change or delete the resource is in `calls`. No operation that `pok coverage <provider>/<service>` lists as unaccounted manages this resource.
3. Behaviours are recorded in the correct place according to the schema in `schema/blueprint.schema.ts`. Note only record behaviours that do not have a place in the schema.
4. Each behaviour is recorded only once.
5. Every error that a test received from a call in `calls` is in `errors`.
6. Each claim has a test or a first-party source. There are no claims that rely solely on third-party sources.
7. The tests provide actual proof of the blueprint claims that reference them.
8. Each test proves a behaviour that consumers rely on to manage the resource, and does not duplicate what other tests already prove.
9. Each `dependsOn` in an operation's steps is a real ordering, and its proof shows that the later call fails or behaves differently when made first.
10. No value is left out of `values` only because the test account refused it.
11. The proof of each output with `immutable` is a test that changes the resource and reads the same value after, and no update call, account setting or other resource can change a value that it is built from.
12. No input has `createOnly` only because it has no update call in the blueprint, and no output has `immutable` only because it has no `changedBy`.
13. The `status` of each note matches its proof. A note whose test or source doesn't show the whole behaviour is `assumed`.
14. The proof of each `neverReturned`, `everyCall` and `everySetter` covers every call that the claim is about. No such claim rests on a property that was missing before.
15. Each call in `ignoredOnUpdateBy.calls` has a test that sets the field on create, runs the call with a different value and again with the field omitted, and checks after each that the initial value is unchanged. A call that clears the field when omitted belongs in `clearedBy`, not `ignoredOnUpdateBy`.
