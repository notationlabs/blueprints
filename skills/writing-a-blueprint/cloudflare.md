## Register a Cloudflare service

Run `pok scaffold cloudflare/<service>` to select routes from Cloudflare's OpenAPI document by service name. If the name is ambiguous or the API spans several paths, pass the path prefixes as separate quoted arguments.

```text
pok scaffold cloudflare/<service> '<path-prefix>' '<another-path-prefix>'
```

| Prefix | Routes selected |
|---|---|
| `/path` | The route and its descendants |
| `/path/` | Descendants only |
| `/path$` | The exact route only |

## Check the routes

Find the service in the [Cloudflare API reference](https://developers.cloudflare.com/api/). Compare each HTTP method and path with `pok discover cloudflare/<service>`.

For example, the [R2 API](https://developers.cloudflare.com/api/resources/r2/) includes event notifications. A search under `/accounts/{account_id}/r2/` misses them. The [R2 service file](../../services/cloudflare/r2.json) includes a second prefix, `/accounts/{account_id}/event_notifications/r2/`.

If a route is missing, look it up in the full OpenAPI document at `model.openapi` in the service file.

| Finding | Action |
|---|---|
| The route exists outside the selected prefixes. | Add the missing prefix to `model.paths`. |
| The selected prefixes include unrelated routes. | Narrow the prefixes in `model.paths`. |
| The route is absent from the OpenAPI document. | Verify the call against the live API before marking it `missingFromApiModel: true`. |

After changing the prefixes, run `pok discover cloudflare/<service>` again and compare the lists.

## Check the test account

```text
pok preflight cloudflare/<service>               # Account token
pok preflight cloudflare/<service> --user-token  # User token
```

Confirm that the token is active and check which reads succeeded. If there was no supported read to try, service access remains unknown. Preflight does not test write permissions.

## Check the API response

The generated Cloudflare client returns `result` and sometimes `result_info`. Use the transport function `call` if you need the raw response or an operation the client doesn't expose.
