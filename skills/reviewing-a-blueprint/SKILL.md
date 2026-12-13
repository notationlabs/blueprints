---
name: reviewing-a-blueprint
description: Review a blueprint and its tests against the acceptance criteria. Use when asked to review or cross-check a blueprint.
---

Review `blueprints/<id>.json` and the tests it cites, in `tests/<id>/`. The schema is described in `schema/index.d.ts`.

## Coverage

- Every value that the provider stores on the resource is a field. A thing that is created and deleted on its own, with its own key, is a separate resource.
- Every call that a program needs to create, read, change or delete the resource is in `calls`.
- `pok coverage <provider>/<service>` lists no unaccounted operation that manages this resource.
- Every error that a test received from a call in `calls` is in `errors`.

## Placement

- Each behaviour is recorded in the property that the schema gives it, and only once.
- Notes record only behaviours that have no property.

## Proof

- Each claim has a test or a first-party source. No claim rests only on third-party sources.
- The tests prove the claims that cite them.
- Each test proves a behaviour that consumers rely on, and doesn't repeat what another test proves.
- The `status` of each note matches its proof. A note whose proof doesn't show the whole behaviour is `assumed`.
- Each `dependsOn` is proved by a test or source that shows the later call fails, or behaves differently, when made first.
- The proof of each `neverReturned`, `everyCall` and `everySetter` covers every call that the claim is about.
- The proof of each `immutable` is a test that changes the resource and reads the same value after. No update call, account setting or other resource can change a value that the output is built from.
- No input has `createOnly` only because the blueprint has no update call. No output has `immutable` only because it has no `changedBy`.
- Each call in `ignoredOnUpdateBy.calls` has a test that sets the field on create, runs the call with a different value and again with the field omitted, and checks after each that the value is unchanged. A call that clears the field when it is omitted belongs in `clearedBy`.
- No value is left out of `values` only because the test account refused it.
