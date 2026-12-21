## Service set up

Replace the `@aws-sdk/client-` prefix of the SDK package name with `aws/` to get the service ID. For example, `@aws-sdk/client-sfn` becomes `aws/sfn`. Supply the HTTPS URL of the service's Smithy JSON model. Include `--sdk` if the workspace doesn't already specify a version of this package.

```sh
pok scaffold aws/<service> <smithy-url> [--sdk <version>]
pnpm install
```

For AWS, `pok scaffold` also creates a package under `blueprints/aws/<service>/`. The install step makes its SDK dependency available to the tests.

If any Cloudflare routes are missing or unrelated, adjust the prefixes in the service file's `model.paths` and check the list again. ??? How does the agent know a route is missing???
