# Blueprint creation costs

| Date       | Service                  | Blueprints | Duration | Model               | Uncached input |    Cached input |      Output | API cost (USD) | USD per blueprint | Learning rate |
| ---------- | ------------------------ | ---------: | -------: | ------------------- | -------------: | --------------: | ----------: | -------------: | ----------------: | ------------: |
| 2026-12-14 | AWS CloudFront (partial) |         24 |  ~32 min | GPT-6.3 Astra       |      1,032,940 |     101,554,688 |     175,008 |              — |                 — |             — |
|            |                          |            |          | GPT-6.2 Sol         |      1,016,773 |      64,583,552 |     124,082 |              — |                 — |             — |
|            |                          |            |          | **Total (partial)** |  **2,049,713** | **166,138,240** | **299,090** |              — |                 — |             — |
| 2026-12-16 | Cloudflare Vectorize     |          3 | ~171 min | GPT-6.3 Astra       |        736,515 |      57,918,273 |     149,522 |          35.04 |             11.68 |             — |
|            |                          |            |          | Gemini 4 Neon       |        474,893 |       9,802,958 |      70,785 |           3.96 |              1.32 |             — |
|            |                          |            |          | **Total**           |  **1,211,408** |  **67,721,231** | **220,307** |      **39.00** |         **13.00** |             — |
| 2026-12-16 | AWS S3 Vectors           |          4 | ~203 min | GPT-6.3 Astra       |        881,588 |      85,329,272 |     183,459 |          48.52 |             12.13 |             — |
|            |                          |            |          | Gemini 4 Neon       |        464,483 |      12,118,606 |      71,245 |           4.28 |              1.07 |             — |
|            |                          |            |          | **Total**           |  **1,346,071** |  **97,447,878** | **254,704** |      **52.80** |         **13.20** |         -0.9% |

## Phase results

| Date       | Service              |        Scope | Build and test | Review through final verification |
| ---------- | -------------------- | -----------: | -------------: | --------------------------------: |
| 2026-12-16 | Cloudflare Vectorize | $5.3 · 6 min | $12.2 · 42 min |                   $21.5 · 123 min |
| 2026-12-16 | AWS S3 Vectors       | $4.6 · 7 min | $17.0 · 40 min |                   $31.2 · 156 min |

## Service size

| Date       | Service              | Blueprint lines | Test lines |
| ---------- | -------------------- | --------------: | ---------: |
| 2026-12-16 | Cloudflare Vectorize |           4,921 |      1,536 |
| 2026-12-16 | AWS S3 Vectors       |           6,378 |      3,283 |
