# Blueprint creation costs

| Date       | Service                  | Blueprints | Duration | Model               | Uncached input |    Cached input |      Output | API cost (USD) | USD per blueprint | Learning rate |
| ---------- | ------------------------ | ---------: | -------: | ------------------- | -------------: | --------------: | ----------: | -------------: | ----------------: | ------------: |
| 2026-12-14 | AWS CloudFront (partial) |         24 |  ~32 min | GPT-6.3 Astra       |      1,032,940 |     101,554,688 |     175,008 |              — |                 — |             — |
|            |                          |            |          | GPT-6.2 Sol         |      1,016,773 |      64,583,552 |     124,082 |              — |                 — |             — |
|            |                          |            |          | **Total (partial)** |  **2,049,713** | **166,138,240** | **299,090** |              — |                 — |             — |
| 2026-12-16 | Cloudflare Vectorize     |          3 | ~171 min | GPT-6.3 Astra       |        736,515 |      57,918,273 |     149,522 |          35.04 |             11.68 |             — |
|            |                          |            |          | Gemini 4 Neon       |        474,893 |       9,802,958 |      70,785 |           3.96 |              1.32 |             — |
|            |                          |            |          | **Total**           |  **1,211,408** |  **67,721,231** | **220,307** |      **39.00** |         **13.00** |             — |

The Vectorize run includes implementation, council sessions, independent reviews, fixes and verification through 2026-12-16 18:31:10 UTC. The estimates use standard API prices per million tokens for uncached input, cached input and output, respectively. [GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) costs $8, $0.40 and $40. [Gemini 4 Neon](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/) costs $3, $0.15 and $15.

Vectorize sets the baseline for complete runs. The partial CloudFront run is excluded from the learning rate.
