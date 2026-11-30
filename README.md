# Blueprints

Blueprints are JSON files that capture the ground truth of how infrastructure resources (such as a Cloudflare Worker or an AWS S3 bucket) are managed through their provider's API.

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

## Schema package

`schema/` publishes the schema and its TypeScript types as `@notation/blueprints-schema`. The schema's `version` is a semantic version. Its major version changes when a blueprint that was valid becomes invalid. Run `pok types` after changing the schema. `pok version <major|minor|patch>` bumps the package and the schema to the same version, commits, tags and pushes. `pok publish` runs `pok check`, then publishes the package. `pok check` fails when the versions differ or the types are out of date.

## Licence 

MIT
