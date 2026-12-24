---
"@notation/blueprints-cloudflare": minor
---

**Breaking for readers of the JSON files.** `r2/bucket.json` now describes only the bucket. Its CORS, lifecycle, lock, r2.dev domain, local uploads and Sippy settings have blueprints of their own: `r2/cors.json`, `r2/lifecycle.json`, `r2/lock.json`, `r2/managed-domain.json`, `r2/local-uploads.json` and `r2/sippy.json`. In `r2/bucket.json`, `location` is only the region that Cloudflare chose, and the region to ask for is `locationHint`. The enum types of the settings move to the matching modules, for example from `r2/bucket` to `r2/lifecycle`.

Add blueprints and client methods for event notification rules, Basin Catalog and its table maintenance, background jobs and bucket tags. The existing client methods keep their names.
