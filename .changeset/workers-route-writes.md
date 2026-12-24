---
"@notation/blueprints-cloudflare": minor
---

Record how Cloudflare creates, changes and deletes Workers routes. The client recognises the errors 10009, 10019, 10020, 10022 and 10026, and its types have `request_limit_fail_open` and a `script` that is `null` for a route without a Worker. `createRoute` and `replaceRoute` now need a `pattern`.
