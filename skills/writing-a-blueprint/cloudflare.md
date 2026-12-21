## Service set up

Run `pok scaffold cloudflare/<service>` to select routes from Cloudflare's OpenAPI document by service name. If the name is ambiguous or the API spans several paths, pass the path prefixes as separate quoted arguments.

```text
pok scaffold cloudflare/<service> '<path-prefix>' '<another-path-prefix>'
```

A prefix ending in `/` selects descendants only. End a path in `$` to select just that route.

If any Cloudflare routes are missing or unrelated, adjust the prefixes in the service file's `model.paths` and check the list again. ??? Against what? How does the agent know a route is missing ???
