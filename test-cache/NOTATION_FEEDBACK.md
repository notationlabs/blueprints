# Notation feedback

Notes from building this app with version 0.37.0 of the `@notation` packages. The app is deployed, with a state store of its own.

## Got in the way

### The first plan needs a deployed state store

`notation plan` stops with `State store has no URL. Run notation state deploy first.` This means that nobody can review what a new app would create before something is deployed to the account. To get a plan, I added a second, temporary config with `state: sqlite()`.

Suggestion: when the store doesn't exist, plan against an empty state, and list the store's own resources in the plan.

### A different version of `@cloudflare/workers-types` gives confusing type errors

I installed the latest version, `5.20261217.1`. `@notation/cloudflare` depends on `5.20261012.1`. TypeScript then compared two copies of the types. It reported that `Response` isn't assignable to `Response`, and that `Request` lacks `credentials` and `mode`. The errors don't mention versions. Pinning the app to `5.20261012.1` and setting `lib` to `["esnext"]` fixed them.

Suggestion: make it a peer dependency, or say in the Workers docs which version to install. The docs don't have a `tsconfig.json` for Workers either.

### An app can't generate its own secret

The Worker needs a random token that its clients also know. `secrets.Dotenv` with `randomKey` does this for the state token, but it is only in `@notation/std/stateless`, and a stateful app can't use stateless resources. So the state token is generated, while the app's token has to be made by hand with `openssl` before the first plan.

Suggestion: offer `secrets.Dotenv` in `@notation/std/resources`.

### Moving a secret to another source needs a new resource ID

I moved the app's token from `Dotenv` to `OnePasswordSecret`, with the same ID and value. `notation plan` stopped with `ResourceTypeChangedError`, and the message explained what to do. With a new ID, the plan creates the new source, updates the Worker and deletes the old record. The docs don't mention this for secrets, although starting with `.env` and moving to a secret manager later is a common path.

The state token was simpler to move. It has no state record, so changing the config was enough.

Suggestion: add a page on moving from `.env` to 1Password, or allow a secret source to change type under the same ID.

### The state store is as large as a small app

This app has one Worker and two Durable Object classes. Its managed state store adds another Worker, another Durable Object class and another token to back up. The docs describe a store per app. They also say that the token gives access to every deployment on the store, which suggests that apps can share one, but they don't say whether that is recommended.

Suggestion: document how to share a store between the apps of an account.

### Renaming an app means deploying it again

The app and its state store had to be renamed. `notation destroy` removed the old app, but there is no command that removes the state store, so I deleted its Worker with the Cloudflare API. `notation state --help` doesn't say this, although the docs do.

Suggestion: add `notation state destroy`, which refuses while the store still has deployments.

### The docs don't say how to test a Worker locally

I found no page on this. Running `dist/runtime/api/index.mjs` in Miniflare works, but the bindings have to be repeated by hand, so a test doesn't notice when they differ from `bindings()`. Miniflare 5 also needs `convertV4MiniflareOptions`, which I found in Notation's own tests.

Suggestion: document the path and format of the built module, or provide a helper that starts an app's Workers with their declared bindings.

## Worked well

- Declaring the Durable Object next to its class needed no migrations or Wrangler config, and its RPC methods were typed in the Worker.
- `env.TOKEN` was typed as a string from the credential, and the plan showed only a version marker for it.
- The built Worker ran in Miniflare without changes.
- The error for the missing token named the variable and the file.
