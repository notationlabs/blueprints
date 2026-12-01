# Blueprints

Blueprints are JSON documents that capture the ground truth of how infrastructure resources (such as a Cloudflare Worker or an AWS S3 bucket) are managed through their provider's API.

They serve as a reference for building infrastructure-as-code components, and as a source for generating schemas, type definitions and SDKs.

Blueprints are written against a comprehensive [schema](./schema/blueprint.schema.json) through a process of ingesting first-party and third-party sources, extracting relevant facts, and then testing those facts against live APIs. 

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

## Running the tests

`pok test <file>` runs a test against a live API. It reads these variables from `.env`:

| Variable | Used by |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | The Cloudflare tests |
| `CLOUDFLARE_TEST_ZONE_NAME`, `CLOUDFLARE_TEST_ZONE_ID` | The R2 custom domain tests. A zone in the account. The tests attach names under it. |
| `CLOUDFLARE_TEST_OTHER_ZONE_NAME`, `CLOUDFLARE_TEST_OTHER_ZONE_ID` | The R2 custom domain tests. A second zone in the account. |

## Licence 

MIT
