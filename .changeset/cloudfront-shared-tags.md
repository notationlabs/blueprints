---
"@notation/blueprints-aws-cloudfront": minor
---

`TagResource`, `UntagResource` and `ListTagsForResource` move from the Distribution blueprint to a new `aws/cloudfront/tag` blueprint, which serves every CloudFront resource that can be tagged. The KeyValueStore blueprint is also revised, and every blueprint records its evidence as named `claims`.

What a consumer of the TypeScript client must change:

- KeyValueStore: rename `Arn` to `ARN`, and handle `Name` being optional.
- KeyValueStore: `Status`, including the `Status` input of `listKeyValueStores`, is now `"PROVISIONING" | "READY" | "IMPORT_FAILURE"` rather than `string`.
- KeyValueStore errors: `InternalFailure` from `createKeyValueStore` is now of kind `unknown`, and `EntitySizeLimitExceeded` is of kind `quota`. Both were `invalid input`. Some message templates of the store calls changed or were removed, so match on the error's code and kind.

The methods, inputs, error kinds and ARN builder functions of the three tag calls are unchanged. Their error entries now match more messages, and some say that a refused call changed nothing (`callMayHaveApplied: false`).

What a consumer of the JSON must change:

- Read the three tag calls, their errors and their request templates from `tag.json` instead of `distribution.json`. Fields of other blueprints name the calls with `"blueprintId": "aws/cloudfront/tag"`, and `distribution.json` no longer lists them in its operations.
- Read `claims`, with the `tests` and `sources` maps at the root of each blueprint, instead of `proof`.
