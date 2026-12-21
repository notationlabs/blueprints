## Register an AWS service

Replace the `@aws-sdk/client-` prefix of the SDK package name with `aws/` to get the service ID. For example, `@aws-sdk/client-sfn` becomes `aws/sfn`.

Find the service's Smithy JSON model in [AWS API models](https://github.com/aws/api-models-aws/tree/main/models). Use the HTTPS URL of the raw JSON file, as in the [Step Functions service file](../../services/aws/sfn.json).

Include `--sdk` if the workspace doesn't already specify a version of the SDK package.

```sh
pok scaffold aws/<service> <smithy-url> [--sdk <version>]
pnpm install
```

For AWS, `pok scaffold` also creates a package under `blueprints/aws/<service>/`. The install step makes its SDK dependency available to the tests.

## Check the actions

Find the service in [AWS documentation](https://docs.aws.amazon.com/) and open its API Reference. Compare the list of actions with `pok discover aws/<service>`.

For example, compare [Step Functions actions](https://docs.aws.amazon.com/step-functions/latest/apireference/API_Operations.html) with `pok discover aws/sfn`.

If an action is missing, check the service and API version in `model.smithy`. If the correct Smithy model omits a call you have verified, set `missingFromApiModel: true` on that call.

## Check the test account

```text
pok preflight aws/<service> --region <region>
```

Confirm the account ID and region. Check whether AWS returned the applied quotas or only the defaults. If the Service Quotas code differs from the service name, add `--quotas <service-code>`.

Preflight does not test write permissions.

## Create test resources

For a new AWS service, import `fixtures` from `tests/aws/<service>/helpers.ts`.

| When | What to do |
|---|---|
| During suite setup | Use `const register = fixtures()` to schedule cleanup after the suite. |
| As soon as a resource exists | Call `register(id, remove)` with its ID and a function that deletes it. |

If you need an AWS Organizations policy, create it in the test. Attach it only to the test account, then detach and delete it during cleanup. Leave existing policies untouched.
