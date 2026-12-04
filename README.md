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

## Clients

Each blueprint has a client beside it, such as `blueprints/aws/logs/log-group.ts` beside `log-group.json`. `pok generate` writes the clients from the blueprints. Nobody edits them. `pok test` generates them before it runs the tests, and `pok check` fails when a client is out of date with its blueprint.

A client has:
- `errors`: the blueprint's errors, grouped by call. Look up an error that a call threw with `match(errors.<call>, error)`. It returns the blueprint's entry, or `undefined` when the blueprint doesn't list the error. A call's entries also include each error that another part of the blueprint, such as a field's `refuses`, gives a message of its own. These entries come first, so `match` returns the more specific entry. An entry has `callMayHaveApplied` when the blueprint says whether a call that returned the error can have changed the resource. An entry from another part of the blueprint has the `callMayHaveApplied` of the error that it names.
- a type for each field that has a list of accepted values, such as `LogGroupRetentionInDays`. Its name is the resource's name and the field's path, so that it doesn't hide a global such as `Location`. Code that refers to these types, such as a code generator, gets the name from `valueTypeName` in `@notation/blueprints/naming`, and `hasValueType` there says whether a field has such a type.
- a type for the resource, with the fields of all of its calls.
- for a REST API, a function for each call, named by the call's `function` in the blueprint. The function sends its input through the provider's transport, such as `blueprints/cloudflare/transport.ts`. The transport is written by hand. A member of the function's output is optional when the read can leave the field out: the field's `default` is `omitted`, or the field has no `default` and a caller can leave it out or remove it. A member that maps no field is optional when its entry in `returns` has `omittedWhen`. The function sends no body when its input has none of the body's members, unless the call has `needsBody`. Then it sends `{}`.

The Cloudflare transport throws a `CloudflareError` for an answer from Cloudflare that is an error. It throws a `CloudflareNetworkError` when a request fails before Cloudflare answers, and a `CloudflareTimeoutError`, which is also a `CloudflareNetworkError`, when a request has no answer after `timeoutMs`, 120 seconds by default. In both cases the request may or may not have reached Cloudflare. Each of these errors has `call`, the call's name as the blueprint writes it, such as `GET /accounts/{account_id}/r2/buckets/{bucket_name}`, and `path`, the path that the request was sent to, such as `/accounts/123/r2/buckets/photos`. A call stops when its `signal` aborts, also while it waits after a 429.

Code that uses AWS calls the AWS SDK directly. The clients have no functions for AWS calls.

The blueprints and their clients are published as `@notation/blueprints`:

```ts
import { match } from "@notation/blueprints";
import { errors, getCustomDomain } from "@notation/blueprints/cloudflare/r2/custom-domain";
import blueprint from "@notation/blueprints/cloudflare/r2/custom-domain.json" with { type: "json" };
```

Release it with `pok version --packages blueprints` and `pok publish --packages blueprints`. The package depends on the version of `@notation/blueprints-schema` in `schema/package.json`. When that version isn't published yet, release the schema first with `pok version --packages schema` and `pok publish --packages schema`. `pok publish --packages blueprints` fails until the schema version is on the registry.

## Licence 

MIT
