---
"@notation/blueprints-aws-apigatewayv2": minor
"@notation/blueprints-aws-cloudfront": minor
"@notation/blueprints-aws-cloudwatch-logs": minor
"@notation/blueprints-aws-eventbridge": minor
"@notation/blueprints-aws-iam": minor
"@notation/blueprints-aws-lambda": minor
"@notation/blueprints-aws-s3vectors": minor
"@notation/blueprints-aws-service-quotas": minor
"@notation/blueprints-aws-sfn": minor
"@notation/blueprints-aws-sqs": minor
"@notation/blueprints-cloudflare": minor
---

The blueprint JSON files record evidence as named claims, and no longer have `proof`. If you read evidence from these files, read `claims` and `conflicts` instead, and resolve the citation IDs through `sources` and `tests` at the root of the file.
