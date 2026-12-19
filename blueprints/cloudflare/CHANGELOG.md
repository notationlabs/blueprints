# @notation/blueprints-cloudflare

## 0.12.0

### Minor Changes

- 59e5b4a: Add Cloudflare Access: applications, reusable policies, the policies of one application, and the CA of an application. `Tokens` gets the calls for API tokens that belong to a user, and `verifyAccountToken`, which tells the holder of an account token its ID, status and times. An error answer that names its message `error`, as a permission refusal of Access does, now gives its code and message.

## 0.11.0

### Minor Changes

- 3817960: Add a client for Cloudflare Workers Builds.

  Add the Cloudflare Artifacts client for namespaces, repositories and tokens. Use the updated core matcher to distinguish blocked repository names from other errors.

### Patch Changes

- Updated dependencies [345a4e4]
  - @notation/blueprints-core@0.2.1
