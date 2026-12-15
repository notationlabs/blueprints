# Blueprints

Blueprints are JSON documents that capture the ground truth of how infrastructure resources (such as a Cloudflare Worker or an AWS S3 bucket) are managed. 

They are created by ingesting several documentation sources and testing assumed facts against the cloud provider's live APIs.

Blueprints can be used as a reference for infrastructure-as-code components, or as a source for generating schemas, type definitions and SDKs.

## SDKs

We also provide TypeScript SDKs, generated from each blueprint. The input/output/error types match the observed behaviour of the actual infrastructure, which in many cases is more accurate than the provider's own SDKs.

```ts
import { R2 } from "@notation/blueprints-cloudflare/r2";
import { matchError } from "@notation/blueprints-cloudflare";

const r2 = new R2();

try {
  await r2.createBucket({
    account_id,
    name: "my-bucket",
    locationHint: "WEUR",
  });
  await r2.createCustomDomain({
    account_id,
    bucket_name: "my-bucket",
    domain: "assets.example.com",
    zoneId,
    enabled: true,
  });
} catch (error) {
  const matched = matchError(error, [r2.createBucket, r2.createCustomDomain]);
  if (matched?.kind === "already exists") {
    // matched.code: "10004" | "10052"
    // matched.callMayHaveApplied: false
  } else if (matched?.kind === "retry") {
    // matched.code: "10073"
    // matched.message: "Bucket was deleted at {deleted_at}; same-name recreation is blocked until {blocked_until}"
  }
}
```

## Blueprint Creation

Blueprint documents are written against a comprehensive [schema](./schema/blueprint.schema.ts) through a process of ingesting first-party and third-party sources, extracting relevant facts, and then testing those facts against live APIs. 

The blueprint schema captures:
- how a resource is identitied 
- other resources it references
- every field the provider stores on it, along with:
  - their types
  - defaults
  - constraints
  - refused values
  - the calls that set or read it
- the API calls that manage the resource, along with: 
  - multi-step operations
  - request and response mappings 
  - pagination 
  - permissions  
  - not-found behaviour
- the errors and limits set by the provider 
- and any other behaviour a consumer has to handle

Blueprints contain citations to canonical sources (such as the provider's docs) and references to tests that verify documented behaviours against live APIs, as well as transparently labelling when a fact is unknown or it contradicts the provider's own docs.

## Running live AWS tests

Set `AWS_PROFILE` and `AWS_REGION` in `.env` for a dedicated test account. The tests create and delete real resources. Some CloudFront tests also create temporary IAM roles to check which permissions each call requires.

For the `notation-e2e` IAM Identity Center profile, sign in and check the account and role before running a test.

```sh
aws sso login --profile notation-e2e
aws sts get-caller-identity --profile notation-e2e
pok test tests/aws/cloudfront/trust-store/bundle-permission.test.ts
```

## Licence 

MIT
