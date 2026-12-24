---
"@notation/blueprints-schema": major
---

Replace `proof` with named claims. `claims` sits on the part of the blueprint that it describes, and each claim has a statement. A claim cites the provider's material in `provider`, other authors' material in `thirdParty` and tests in `tests`. The citations are IDs that resolve to `sources` and `tests` at the root of the blueprint. `conflicts` names pairs of claims that disagree and explains why. It replaces `contradicts`.
