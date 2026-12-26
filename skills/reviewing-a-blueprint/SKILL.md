---
name: reviewing-a-blueprint
description: Review a blueprint against the agreed scope, provider documentation and live API tests.
---

# Reviewing a blueprint

Use `pok show <blueprint-id>` for an outline of a blueprint. The outline marks the items that have notes, disputed claims or rejected inputs. Open those items to read them.

```sh
pok show cloudflare/r2/bucket                      ## outline
pok show cloudflare/r2/bucket --field cors.rules   ## a field and the fields inside it
pok show cloudflare/r2/bucket --operation delete   ## an operation's steps, waits and notes
pok show aws/sqs/queue --call CreateQueue          ## a call
pok show aws/sqs/queue --error QueueNameExists     ## the errors with this code
pok show cloudflare/r2/bucket limits               ## a section
pok show cloudflare/r2/bucket --full               ## the whole blueprint
pok show aws/cloudfront/key-value-store @1            ## a claim group's statements and citation IDs
pok show aws/cloudfront/key-value-store @1 --details  ## include the cited sources and tests
```

## Is the blueprint complete?

| Compare                                                                      | What to check                                                                                                                                                                                              |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Provider documentation and `pok discover <service-id>` against the inventory | Is every relevant call listed? Is each exclusion justified?                                                                                                                                                |
| Inventory against the blueprints                                             | Does each [resource in scope](../scoping-a-blueprint/SKILL.md#identify-the-resources) have a blueprint? Can you name the calls that specifically manage each proposed resource? Is each call defined once? |
| Documentation pages against the blueprints                                   | Is there a rule, warning, limit or required permission that a consumer needs and no blueprint has?                                                                                                         |
| Shared sub-resources across parents                                          | Where the same calls manage the sub-resource, do all parents use the same blueprint?                                                                                                                       |
| Parent fields against sub-resource blueprints                                | Does each field that represents a sub-resource link to its blueprint? For a collection, is the link on the list or map? If entries can also be references, does each link apply to the right entries?      |
| `subResource.mappings` against requests and responses                        | Does each identity mapping supply the value the sub-resource's calls expect? Do the mappings cover every property the parent's calls accept or return for the sub-resource?                                |
| Behavioural oracle against the blueprints and tests                          | Is there a result for each investigation or an explanation of what prevented verification?                                                                                                                 |
| API requests and responses against the field mappings                        | Are any nested fields or alternative request forms missing?                                                                                                                                                |
| Errors observed in tests against `errors`                                    | Is each error listed against the correct call?                                                                                                                                                             |

## Does the evidence support the claim?

Compare the [schema definition](../../schema/index.d.ts) of each property with the cited source or test assertions. Could the test pass if the claim were false?

Read the whole cited passage, including any notes and exceptions next to it. Does the statement leave out a condition that would change what the caller does?

| Claim                                       | Required evidence                                                                                                                                                            |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| An update keeps, replaces or clears a field | The test reads the resource after the update takes effect. It checks the exact value or that the field is absent. An empty string and an absent field are different results. |
| `ignoredOnUpdateBy`                         | For each listed call, a read returns the original value after sending a different value and again after omitting the field.                                                  |
| `createOnly`                                | Provider documentation or tests rule out changing the input through any available call, including a repeated create or a call on a sub-resource.                             |
| `neverReturned`                             | The test sets a distinct value and checks that every read and write response omits it, including responses from sub-resource calls.                                          |
| `immutable`                                 | The test compares the initial output with a read after each update call. The author also rules out changes through account settings or related resources.                    |
| `everySetter`                               | The provider rejects the value through every call in `setOnCreateBy` and `updatedBy`. A permissions error doesn't establish that the value is invalid.                       |
| `dependsOn`                                 | Reversing the order of the calls fails or changes the result.                                                                                                                |

## What should be removed or narrowed?

- [ ] **Sub-resource** — Remove duplicate call definitions from the parent. Check that its fields [refer to the calls](../writing-a-blueprint/SKILL.md#shared-calls) that read or change them.
- [ ] **Claim** — Limit the claim to the calls and inputs the evidence supports. Flag any assumptions presented as facts.
- [ ] **Conflict** — Do the claims disagree under the same conditions? If a rule and an exception have different conditions, remove the conflict and add the missing condition to each statement. Check that each claim cites its own evidence and that the author explains the disagreement.
- [ ] **Note** — Remove notes that repeat a fact recorded elsewhere or describe behaviour that makes no difference to how callers manage the resource.
- [ ] **Test** — Remove a test if other tests catch every failure it detects under the same conditions. Identify any citations that would need to change.

## Can the tests run safely?

- [ ] Can concurrent tests change or delete each other's resources?
- [ ] Could a run without `--cost` incur charges, including during setup?
- [ ] If a request unexpectedly succeeds or an assertion fails, will cleanup still run for every resource the test created?

## Check the corrections

If the author returns corrections, review the changed items only.

1. For each finding you reported, check that the change fixes the problem and that a source or test supports the new statement.
2. For each finding the author rejected, check the evidence they gave.
3. Check that no other statement in the blueprint contradicts the change.

## Report the findings

For each finding, give the file and location, the problem and the change you recommend. If a test is missing, describe the request and the result to check.

List any parts of the assigned scope you couldn't review and why, such as a citation whose source you couldn't access.
