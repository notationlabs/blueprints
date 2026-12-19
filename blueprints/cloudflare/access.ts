// Generated from the blueprints of cloudflare/access by `pok generate`. Do not edit.

import type { ErrorEntry } from "@notation/blueprints-core";
import { CloudflareClient, method, pagedMethod } from "./client.ts";
import type * as applicationPolicy from "./access/application-policy.ts";
import type * as application from "./access/application.ts";
import type * as policy from "./access/policy.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  createApplicationCa: [
    {
      kind: "already exists",
      code: "12118",
      status: 409,
      message: "access.api.error.app_ca_already_exists",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  getApplicationCa: [
    {
      kind: "not found",
      code: "12112",
      status: 404,
      message: "access.api.error.gateway_ca_not_found",
    },
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  deleteApplicationCa: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  listApplicationCas: [
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  createZoneApplicationCa: [
    {
      kind: "already exists",
      code: "12118",
      status: 409,
      message: "access.api.error.app_ca_already_exists",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  getZoneApplicationCa: [
    {
      kind: "not found",
      code: "12112",
      status: 404,
      message: "access.api.error.gateway_ca_not_found",
    },
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  deleteZoneApplicationCa: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  listZoneApplicationCas: [
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  createApplicationPolicy: [
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy precedences must be unique",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy precedence is negative",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: unrecognized policy decision",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: include field should not be empty",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid 'include' configuration",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid auth_context rule: can only be assigned to required in policy",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: ssh capabilities must allow at least one of shell, exec, sftp or local_port_forwarding",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  getApplicationPolicy: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "not found",
      code: "12083",
      status: 404,
      message: "access.api.error.policy_not_found",
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  listApplicationPolicies: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  updateApplicationPolicy: [
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy precedence is negative",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: unrecognized policy decision",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: include field should not be empty",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid 'include' configuration",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid auth_context rule: can only be assigned to required in policy",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: ssh capabilities must allow at least one of shell, exec, sftp or local_port_forwarding",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "not found",
      code: "12083",
      status: 404,
      message: "access.api.error.policy_not_found",
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  deleteApplicationPolicy: [
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "not found",
      code: "12135",
      status: 404,
      message: "access.api.error.not_found",
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  createZoneApplicationPolicy: [
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy precedences must be unique",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy precedence is negative",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: unrecognized policy decision",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: include field should not be empty",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid 'include' configuration",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid auth_context rule: can only be assigned to required in policy",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: ssh capabilities must allow at least one of shell, exec, sftp or local_port_forwarding",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  getZoneApplicationPolicy: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "not found",
      code: "12083",
      status: 404,
      message: "access.api.error.policy_not_found",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  listZoneApplicationPolicies: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  updateZoneApplicationPolicy: [
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy precedence is negative",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: unrecognized policy decision",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: include field should not be empty",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid 'include' configuration",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid auth_context rule: can only be assigned to required in policy",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: ssh capabilities must allow at least one of shell, exec, sftp or local_port_forwarding",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "not found",
      code: "12083",
      status: 404,
      message: "access.api.error.policy_not_found",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  deleteZoneApplicationPolicy: [
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "not found",
      code: "12135",
      status: 404,
      message: "access.api.error.not_found",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  makeApplicationPolicyReusable: [
    {
      kind: "refused",
      code: "12132",
      status: 409,
      message: "access.api.error.conflict: policy is already reusable",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  createApplication: [
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: name is a required field",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: app type is missing or invalid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: domain does not belong to zone",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: too many wildcards in a single domain segment. max 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: domain not included in destinations",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: invalid domain type '{type}'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        'access.api.error.invalid_request: worker_id "{worker_id}" is invalid',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: policy {id} not found",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: duplicate policy UID {id}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy precedences must be unique",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid policy at index {index}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: missing required permission to enable isolation_required",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: organization must have at least one allowed authenticator configured when apps or policies have mfa_config",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy_resolution_account_id must reference a trusted account",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: session_duration is invalid, must be a non-negative duration in the format '24h' or '10h45m'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: allowed_idps is invalid, check the provided IdP id(s) are valid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: allowed_idps must be provided and have only one identity provider for auto_redirect_to_identity to be set to true",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: tags contain a tag that does not exist, tags must be created before assigning to an application",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: custom_pages is invalid, check the provided custom page ids are valid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: cannot enable options_preflight_bypass with cors_headers set on the application",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: read_service_tokens_from_header must be one of [Authorization]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: same_site_cookie_attribute is invalid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: invalid target contexts",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: target contexts are not available for {type} applications",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: saas_app is a required field",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: grant_types is invalid, supported grants are 'authorization_code, authorization_code_with_pkce, refresh_tokens, hybrid, implicit'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: scopes is invalid, openid is a required scope",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid access token lifetime",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: configuring scim_config on apps is not enabled on your account",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: allow_authenticate_via_warp cannot be set until a Cloudflare One Client Authentication session duration is set for the account. Configure one under Access > Settings.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: assertion_alg requires post-quantum signing keys; set enable_post_quantum_keys in the Access key configuration",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: use_clientless_isolation_app_launcher_url can only be enabled for apps with {requirement}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "11010",
      status: 409,
      message: "access.api.error.application_already_exists",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  getApplication: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "invalid input",
      code: "12045",
      status: 404,
      message: "access.api.error.invalid_application_id",
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  listApplications: [
    {
      kind: "invalid input",
      code: "12091",
      status: 400,
      message: "access.api.error.invalid_url_parameter_value",
    },
  ],
  updateApplication: [
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: name is a required field",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: app type is missing or invalid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: app_type cannot be changed to or from saas",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: domain does not belong to zone",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: too many wildcards in a single domain segment. max 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: domain not included in destinations",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: invalid domain type '{type}'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        'access.api.error.invalid_request: worker_id "{worker_id}" is invalid',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: policy {id} not found",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: duplicate policy UID {id}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy precedences must be unique",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid policy at index {index}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: missing required permission to enable isolation_required",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: organization must have at least one allowed authenticator configured when apps or policies have mfa_config",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy_resolution_account_id must reference a trusted account",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: session_duration is invalid, must be a non-negative duration in the format '24h' or '10h45m'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: allowed_idps is invalid, check the provided IdP id(s) are valid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: allowed_idps must be provided and have only one identity provider for auto_redirect_to_identity to be set to true",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: tags contain a tag that does not exist, tags must be created before assigning to an application",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: custom_pages is invalid, check the provided custom page ids are valid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: cannot enable options_preflight_bypass with cors_headers set on the application",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: read_service_tokens_from_header must be one of [Authorization]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: same_site_cookie_attribute is invalid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: invalid target contexts",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: target contexts are not available for {type} applications",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: saas_app is a required field",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: saas app authentication type cannot be changed between saml and oidc",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: grant_types is invalid, supported grants are 'authorization_code, authorization_code_with_pkce, refresh_tokens, hybrid, implicit'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: scopes is invalid, openid is a required scope",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid access token lifetime",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: configuring scim_config on apps is not enabled on your account",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: allow_authenticate_via_warp cannot be set until a Cloudflare One Client Authentication session duration is set for the account. Configure one under Access > Settings.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: assertion_alg requires post-quantum signing keys; set enable_post_quantum_keys in the Access key configuration",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: use_clientless_isolation_app_launcher_url can only be enabled for apps with {requirement}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "12132",
      status: 409,
      message:
        "access.api.error.conflict: destination belongs to another application",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "invalid input",
      code: "12045",
      status: 404,
      message: "access.api.error.invalid_application_id",
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  deleteApplication: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "invalid input",
      code: "10405",
      status: 405,
      message: "Method not allowed for this authentication scheme",
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  replaceApplicationSettings: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "invalid input",
      code: "12045",
      status: 404,
      message: "access.api.error.invalid_application_id",
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  updateApplicationSettings: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "invalid input",
      code: "12045",
      status: 404,
      message: "access.api.error.invalid_application_id",
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  revokeApplicationTokens: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "invalid input",
      code: "12045",
      status: 404,
      message: "access.api.error.invalid_application_id",
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  checkApplicationPolicies: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "invalid input",
      code: "12045",
      status: 404,
      message: "access.api.error.invalid_application_id",
    },
    {
      kind: "invalid input",
      code: "12097",
      status: 400,
      message: "access.api.error.invalid_user_id",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  createZoneApplication: [
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: name is a required field",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: app type is missing or invalid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: domain does not belong to zone",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: too many wildcards in a single domain segment. max 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: domain not included in destinations",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: invalid domain type '{type}'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        'access.api.error.invalid_request: worker_id "{worker_id}" is invalid',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: policy {id} not found",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: duplicate policy UID {id}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy precedences must be unique",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid policy at index {index}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: missing required permission to enable isolation_required",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: organization must have at least one allowed authenticator configured when apps or policies have mfa_config",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy_resolution_account_id must reference a trusted account",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: session_duration is invalid, must be a non-negative duration in the format '24h' or '10h45m'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: allowed_idps is invalid, check the provided IdP id(s) are valid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: allowed_idps must be provided and have only one identity provider for auto_redirect_to_identity to be set to true",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: tags contain a tag that does not exist, tags must be created before assigning to an application",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: custom_pages is invalid, check the provided custom page ids are valid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: cannot enable options_preflight_bypass with cors_headers set on the application",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: read_service_tokens_from_header must be one of [Authorization]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: same_site_cookie_attribute is invalid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: invalid target contexts",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: target contexts are not available for {type} applications",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: saas_app is a required field",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: grant_types is invalid, supported grants are 'authorization_code, authorization_code_with_pkce, refresh_tokens, hybrid, implicit'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: scopes is invalid, openid is a required scope",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid access token lifetime",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: configuring scim_config on apps is not enabled on your account",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: allow_authenticate_via_warp cannot be set until a Cloudflare One Client Authentication session duration is set for the account. Configure one under Access > Settings.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: assertion_alg requires post-quantum signing keys; set enable_post_quantum_keys in the Access key configuration",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: use_clientless_isolation_app_launcher_url can only be enabled for apps with {requirement}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "11010",
      status: 409,
      message: "access.api.error.application_already_exists",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  getZoneApplication: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "invalid input",
      code: "12045",
      status: 404,
      message: "access.api.error.invalid_application_id",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  listZoneApplications: [
    {
      kind: "invalid input",
      code: "12091",
      status: 400,
      message: "access.api.error.invalid_url_parameter_value",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  updateZoneApplication: [
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: name is a required field",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: app type is missing or invalid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: app_type cannot be changed to or from saas",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: domain does not belong to zone",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: too many wildcards in a single domain segment. max 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: domain not included in destinations",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: invalid domain type '{type}'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        'access.api.error.invalid_request: worker_id "{worker_id}" is invalid',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: policy {id} not found",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: duplicate policy UID {id}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy precedences must be unique",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid policy at index {index}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: missing required permission to enable isolation_required",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: organization must have at least one allowed authenticator configured when apps or policies have mfa_config",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy_resolution_account_id must reference a trusted account",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: session_duration is invalid, must be a non-negative duration in the format '24h' or '10h45m'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: allowed_idps is invalid, check the provided IdP id(s) are valid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: allowed_idps must be provided and have only one identity provider for auto_redirect_to_identity to be set to true",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: tags contain a tag that does not exist, tags must be created before assigning to an application",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: custom_pages is invalid, check the provided custom page ids are valid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: cannot enable options_preflight_bypass with cors_headers set on the application",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: read_service_tokens_from_header must be one of [Authorization]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: same_site_cookie_attribute is invalid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: invalid target contexts",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: target contexts are not available for {type} applications",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: saas_app is a required field",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: saas app authentication type cannot be changed between saml and oidc",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: grant_types is invalid, supported grants are 'authorization_code, authorization_code_with_pkce, refresh_tokens, hybrid, implicit'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: scopes is invalid, openid is a required scope",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid access token lifetime",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: configuring scim_config on apps is not enabled on your account",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: allow_authenticate_via_warp cannot be set until a Cloudflare One Client Authentication session duration is set for the account. Configure one under Access > Settings.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: assertion_alg requires post-quantum signing keys; set enable_post_quantum_keys in the Access key configuration",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: use_clientless_isolation_app_launcher_url can only be enabled for apps with {requirement}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "12132",
      status: 409,
      message:
        "access.api.error.conflict: destination belongs to another application",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "invalid input",
      code: "10405",
      status: 405,
      message: "Method not allowed for this authentication scheme",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  deleteZoneApplication: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "invalid input",
      code: "10405",
      status: 405,
      message: "Method not allowed for this authentication scheme",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  replaceZoneApplicationSettings: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "invalid input",
      code: "10405",
      status: 405,
      message: "Method not allowed for this authentication scheme",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  updateZoneApplicationSettings: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "invalid input",
      code: "10405",
      status: 405,
      message: "Method not allowed for this authentication scheme",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  revokeZoneApplicationTokens: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "invalid input",
      code: "12045",
      status: 404,
      message: "access.api.error.invalid_application_id",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  checkZoneApplicationPolicies: [
    {
      kind: "not found",
      code: "11021",
      status: 404,
      message: "access.api.error.unknown_application",
    },
    {
      kind: "invalid input",
      code: "12045",
      status: 404,
      message: "access.api.error.invalid_application_id",
    },
    {
      kind: "invalid input",
      code: "12097",
      status: 400,
      message: "access.api.error.invalid_user_id",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  createPolicy: [
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy name must be less than 151 characters",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: unrecognized policy decision",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: include field should not be empty",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid 'include' configuration",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid auth_context rule: can only be assigned to required in policy",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: invalid session duration",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: approval_required can only be true if purpose_justification_required is true",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: ssh capabilities must allow at least one of shell, exec, sftp or local_port_forwarding",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: missing required permission to enable isolation_required",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: organization must have at least one allowed authenticator configured when apps or policies have mfa_config",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy_resolution_account_id must reference a trusted account",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  getPolicy: [
    {
      kind: "not found",
      code: "12135",
      status: 404,
      message: "access.api.error.not_found",
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  listPolicies: [
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      callMayHaveApplied: false,
    },
  ],
  updatePolicy: [
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy name must be less than 151 characters",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: unrecognized policy decision",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: include field should not be empty",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid 'include' configuration",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: invalid auth_context rule: can only be assigned to required in policy",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message: "access.api.error.invalid_request: invalid session duration",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: approval_required can only be true if purpose_justification_required is true",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: ssh capabilities must allow at least one of shell, exec, sftp or local_port_forwarding",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: missing required permission to enable isolation_required",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: organization must have at least one allowed authenticator configured when apps or policies have mfa_config",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      message:
        "access.api.error.invalid_request: policy_resolution_account_id must reference a trusted account",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "12135",
      status: 404,
      message: "access.api.error.not_found",
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  deletePolicy: [
    {
      kind: "invalid input",
      code: "12130",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "12132",
      status: 409,
      message:
        "access.api.error.conflict: policy is being used by at least one app",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "12135",
      status: 404,
      message: "access.api.error.not_found",
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
  getPolicyUsage: [
    {
      kind: "not found",
      code: "12135",
      status: 404,
      message: "access.api.error.not_found",
    },
    {
      kind: "permission",
      code: "1010",
      status: 403,
      message: "auth.forbidden",
    },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createApplicationCa`. */
export type CreateApplicationCaInput = { account_id: string; app_id: string };

/** What the method `createApplicationCa` returns. */
export type CreateApplicationCaOutput = {
  id: string;
  aud: string;
  public_key: string;
};

/** The input of the method `getApplicationCa`. */
export type GetApplicationCaInput = { account_id: string; app_id: string };

/** What the method `getApplicationCa` returns. */
export type GetApplicationCaOutput = {
  id: string;
  aud: string;
  public_key: string;
};

/** The input of the method `deleteApplicationCa`. */
export type DeleteApplicationCaInput = { account_id: string; app_id: string };

/** What the method `deleteApplicationCa` returns. */
export type DeleteApplicationCaOutput = { id: string };

/** The input of the method `listApplicationCas`. */
export type ListApplicationCasInput = {
  account_id: string;
  page?: number;
  per_page?: number;
};

/** What the method `listApplicationCas` returns. */
export type ListApplicationCasOutput = {
  result: Array<{ id: string; aud: string; public_key: string }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
  };
};

/** The input of the method `createZoneApplicationCa`. */
export type CreateZoneApplicationCaInput = { zone_id: string; app_id: string };

/** What the method `createZoneApplicationCa` returns. */
export type CreateZoneApplicationCaOutput = {
  id: string;
  aud: string;
  public_key: string;
};

/** The input of the method `getZoneApplicationCa`. */
export type GetZoneApplicationCaInput = { zone_id: string; app_id: string };

/** What the method `getZoneApplicationCa` returns. */
export type GetZoneApplicationCaOutput = {
  id: string;
  aud: string;
  public_key: string;
};

/** The input of the method `deleteZoneApplicationCa`. */
export type DeleteZoneApplicationCaInput = { zone_id: string; app_id: string };

/** What the method `deleteZoneApplicationCa` returns. */
export type DeleteZoneApplicationCaOutput = { id: string };

/** The input of the method `listZoneApplicationCas`. */
export type ListZoneApplicationCasInput = {
  zone_id: string;
  page?: number;
  per_page?: number;
};

/** What the method `listZoneApplicationCas` returns. */
export type ListZoneApplicationCasOutput = {
  result: Array<{ id: string; aud: string; public_key: string }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
  };
};

/** The input of the method `createApplicationPolicy`. */
export type CreateApplicationPolicyInput = {
  account_id: string;
  app_id: string;
  precedence?: number;
  name?: string;
  decision: applicationPolicy.ApplicationPolicyDecision;
  include: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  exclude?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  require?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh?: {
      usernames?: Array<string>;
      allow_email_alias?: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  isolation_required?: boolean;
  mfa_config?: {
    allowed_authenticators?: Array<string>;
    mfa_disabled?: boolean;
    session_duration?: string;
  };
  policy_resolution_account_id?: string;
};

/** What the method `createApplicationPolicy` returns. */
export type CreateApplicationPolicyOutput = {
  id: string;
  precedence: number;
  name?: string;
  decision: applicationPolicy.ApplicationPolicyDecision;
  include: Array<{}>;
  exclude: Array<{}>;
  require: Array<{}>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh: {
      usernames?: Array<string>;
      allow_email_alias: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  reusable: boolean;
  uid: string;
  created_at: string;
  updated_at: string;
};

/** The input of the method `getApplicationPolicy`. */
export type GetApplicationPolicyInput = {
  account_id: string;
  app_id: string;
  policy_id: string;
};

/** What the method `getApplicationPolicy` returns. */
export type GetApplicationPolicyOutput = {
  id: string;
  precedence: number;
  name?: string;
  decision: applicationPolicy.ApplicationPolicyDecision;
  include: Array<{}>;
  exclude: Array<{}>;
  require: Array<{}>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh: {
      usernames?: Array<string>;
      allow_email_alias: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  reusable: boolean;
  uid: string;
  created_at: string;
  updated_at: string;
};

/** The input of the method `listApplicationPolicies`. */
export type ListApplicationPoliciesInput = {
  account_id: string;
  app_id: string;
  page?: number;
  per_page?: number;
};

/** What the method `listApplicationPolicies` returns. */
export type ListApplicationPoliciesOutput = {
  result: Array<{
    id: string;
    precedence: number;
    name?: string;
    decision: applicationPolicy.ApplicationPolicyDecision;
    include: Array<{}>;
    exclude: Array<{}>;
    require: Array<{}>;
    session_duration?: string;
    purpose_justification_required?: boolean;
    purpose_justification_prompt?: string;
    approval_required?: boolean;
    approval_groups?: Array<{
      approvals_needed?: number;
      email_addresses?: Array<string>;
      email_list_uuid?: string;
    }>;
    connection_rules?: {
      ssh: {
        usernames?: Array<string>;
        allow_email_alias: boolean;
        capabilities?: {
          shell?: boolean;
          exec?: boolean;
          sftp?: boolean;
          local_port_forwarding?: boolean;
        };
      };
      rdp?: {
        allowed_clipboard_local_to_remote_formats?: Array<string>;
        allowed_clipboard_remote_to_local_formats?: Array<string>;
      };
    };
    reusable: boolean;
    uid: string;
    created_at: string;
    updated_at: string;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
  };
};

/** The input of the method `updateApplicationPolicy`. */
export type UpdateApplicationPolicyInput = {
  account_id: string;
  app_id: string;
  policy_id: string;
  precedence?: number;
  name?: string;
  decision?: applicationPolicy.ApplicationPolicyDecision;
  include?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  exclude?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  require?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh?: {
      usernames?: Array<string>;
      allow_email_alias?: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  isolation_required?: boolean;
  mfa_config?: {
    allowed_authenticators?: Array<string>;
    mfa_disabled?: boolean;
    session_duration?: string;
  };
  policy_resolution_account_id?: string;
};

/** What the method `updateApplicationPolicy` returns. */
export type UpdateApplicationPolicyOutput = {
  id: string;
  precedence: number;
  name?: string;
  decision: applicationPolicy.ApplicationPolicyDecision;
  include: Array<{}>;
  exclude: Array<{}>;
  require: Array<{}>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh: {
      usernames?: Array<string>;
      allow_email_alias: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  reusable: boolean;
  uid: string;
  created_at: string;
  updated_at: string;
};

/** The input of the method `deleteApplicationPolicy`. */
export type DeleteApplicationPolicyInput = {
  account_id: string;
  app_id: string;
  policy_id: string;
};

/** What the method `deleteApplicationPolicy` returns. */
export type DeleteApplicationPolicyOutput = { id: string };

/** The input of the method `createZoneApplicationPolicy`. */
export type CreateZoneApplicationPolicyInput = {
  zone_id: string;
  app_id: string;
  precedence?: number;
  name?: string;
  decision: applicationPolicy.ApplicationPolicyDecision;
  include: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  exclude?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  require?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh?: {
      usernames?: Array<string>;
      allow_email_alias?: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  isolation_required?: boolean;
  mfa_config?: {
    allowed_authenticators?: Array<string>;
    mfa_disabled?: boolean;
    session_duration?: string;
  };
  policy_resolution_account_id?: string;
};

/** What the method `createZoneApplicationPolicy` returns. */
export type CreateZoneApplicationPolicyOutput = {
  id: string;
  precedence: number;
  name?: string;
  decision: applicationPolicy.ApplicationPolicyDecision;
  include: Array<{}>;
  exclude: Array<{}>;
  require: Array<{}>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh: {
      usernames?: Array<string>;
      allow_email_alias: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  reusable: boolean;
  uid: string;
  created_at: string;
  updated_at: string;
};

/** The input of the method `getZoneApplicationPolicy`. */
export type GetZoneApplicationPolicyInput = {
  zone_id: string;
  app_id: string;
  policy_id: string;
};

/** What the method `getZoneApplicationPolicy` returns. */
export type GetZoneApplicationPolicyOutput = {
  id: string;
  precedence: number;
  name?: string;
  decision: applicationPolicy.ApplicationPolicyDecision;
  include: Array<{}>;
  exclude: Array<{}>;
  require: Array<{}>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh: {
      usernames?: Array<string>;
      allow_email_alias: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  reusable: boolean;
  uid: string;
  created_at: string;
  updated_at: string;
};

/** The input of the method `listZoneApplicationPolicies`. */
export type ListZoneApplicationPoliciesInput = {
  zone_id: string;
  app_id: string;
  page?: number;
  per_page?: number;
};

/** What the method `listZoneApplicationPolicies` returns. */
export type ListZoneApplicationPoliciesOutput = {
  result: Array<{
    id: string;
    precedence: number;
    name?: string;
    decision: applicationPolicy.ApplicationPolicyDecision;
    include: Array<{}>;
    exclude: Array<{}>;
    require: Array<{}>;
    session_duration?: string;
    purpose_justification_required?: boolean;
    purpose_justification_prompt?: string;
    approval_required?: boolean;
    approval_groups?: Array<{
      approvals_needed?: number;
      email_addresses?: Array<string>;
      email_list_uuid?: string;
    }>;
    connection_rules?: {
      ssh: {
        usernames?: Array<string>;
        allow_email_alias: boolean;
        capabilities?: {
          shell?: boolean;
          exec?: boolean;
          sftp?: boolean;
          local_port_forwarding?: boolean;
        };
      };
      rdp?: {
        allowed_clipboard_local_to_remote_formats?: Array<string>;
        allowed_clipboard_remote_to_local_formats?: Array<string>;
      };
    };
    reusable: boolean;
    uid: string;
    created_at: string;
    updated_at: string;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
  };
};

/** The input of the method `updateZoneApplicationPolicy`. */
export type UpdateZoneApplicationPolicyInput = {
  zone_id: string;
  app_id: string;
  policy_id: string;
  precedence?: number;
  name?: string;
  decision?: applicationPolicy.ApplicationPolicyDecision;
  include?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  exclude?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  require?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh?: {
      usernames?: Array<string>;
      allow_email_alias?: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  isolation_required?: boolean;
  mfa_config?: {
    allowed_authenticators?: Array<string>;
    mfa_disabled?: boolean;
    session_duration?: string;
  };
  policy_resolution_account_id?: string;
};

/** What the method `updateZoneApplicationPolicy` returns. */
export type UpdateZoneApplicationPolicyOutput = {
  id: string;
  precedence: number;
  name?: string;
  decision: applicationPolicy.ApplicationPolicyDecision;
  include: Array<{}>;
  exclude: Array<{}>;
  require: Array<{}>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh: {
      usernames?: Array<string>;
      allow_email_alias: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  reusable: boolean;
  uid: string;
  created_at: string;
  updated_at: string;
};

/** The input of the method `deleteZoneApplicationPolicy`. */
export type DeleteZoneApplicationPolicyInput = {
  zone_id: string;
  app_id: string;
  policy_id: string;
};

/** What the method `deleteZoneApplicationPolicy` returns. */
export type DeleteZoneApplicationPolicyOutput = { id: string };

/** The input of the method `makeApplicationPolicyReusable`. */
export type MakeApplicationPolicyReusableInput = {
  account_id: string;
  app_id: string;
  policy_id: string;
};

/** What the method `makeApplicationPolicyReusable` returns. */
export type MakeApplicationPolicyReusableOutput = {
  id: string;
  reusable: boolean;
  app_count: number;
};

/** The input of the method `createApplication`. */
export type CreateApplicationInput = {
  account_id: string;
  name?: string;
  type: application.ApplicationType;
  domain?: string;
  destinations?: Array<{
    type?: application.ApplicationDestinationsType;
    uri?: string;
    hostname?: string;
    cidr?: string;
    port_range?: string;
    l4_protocol?: application.ApplicationDestinationsL4Protocol;
    vnet_id?: string;
    worker_id?: string;
    mcp_server_id?: string;
    overrides?: Array<{
      path_pattern?: string;
      behavior?: application.ApplicationDestinationsOverridesBehavior;
    }>;
  }>;
  self_hosted_domains?: Array<string>;
  policies?: Array<{
    id?: string;
    precedence?: number;
    name?: string;
    decision?: application.ApplicationPoliciesDecision;
    include?: Array<unknown>;
    exclude?: Array<unknown>;
    require?: Array<unknown>;
    session_duration?: string;
    connection_rules?: unknown;
    purpose_justification_required?: boolean;
    purpose_justification_prompt?: string;
    approval_required?: boolean;
    approval_groups?: Array<unknown>;
    isolation_required?: boolean;
    mfa_config?: unknown;
    policy_resolution_account_id?: string;
  }>;
  session_duration?: string;
  allowed_idps?: Array<string>;
  auto_redirect_to_identity?: boolean;
  tags?: Array<string>;
  app_launcher_visible?: boolean;
  logo_url?: string;
  custom_deny_message?: string;
  custom_deny_url?: string;
  custom_non_identity_deny_url?: string;
  custom_pages?: Array<string>;
  cors_headers?: {
    allowed_origins?: Array<string>;
    allowed_methods?: Array<string>;
    allowed_headers?: Array<string>;
    allow_all_origins?: boolean;
    allow_all_methods?: boolean;
    allow_all_headers?: boolean;
    allow_credentials?: boolean;
    max_age?: number;
  };
  options_preflight_bypass?: boolean;
  service_auth_401_redirect?: boolean;
  read_service_tokens_from_header?: string;
  enable_binding_cookie?: boolean;
  http_only_cookie_attribute?: boolean;
  same_site_cookie_attribute?: application.ApplicationSameSiteCookieAttribute;
  path_cookie_attribute?: boolean;
  eager_redirect_cookie_setting?: boolean;
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
  oauth_configuration?: {
    enabled?: boolean;
    dynamic_client_registration?: {
      enabled?: boolean;
      allow_any_on_localhost?: boolean;
      allow_any_on_loopback?: boolean;
      allowed_uris?: Array<string>;
    };
    grant?: { access_token_lifetime?: string; session_duration?: string };
    device_authorization?: { enabled?: boolean };
  };
  target_criteria?: Array<{
    port?: number;
    protocol?: application.ApplicationTargetCriteriaProtocol;
    target_attributes?: Record<string, unknown>;
    include?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    require?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    exclude?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
  }>;
  saas_app?: {
    auth_type?: application.ApplicationSaasAppAuthType;
    sp_entity_id?: string;
    consumer_service_url?: string;
    name_id_format?: application.ApplicationSaasAppNameIdFormat;
    default_relay_state?: string;
    name_id_transform_jsonata?: string;
    saml_attribute_transform_jsonata?: string;
    custom_attributes?: Array<unknown>;
    redirect_uris?: Array<string>;
    grant_types?: Array<string>;
    scopes?: Array<string>;
    app_launcher_url?: string;
    access_token_lifetime?: string;
    refresh_token_options?: { lifetime?: string };
    custom_claims?: Array<unknown>;
    group_filter_regex?: string;
    allow_pkce_without_client_secret?: boolean;
    hybrid_and_implicit_options?: unknown;
  };
  scim_config?: {
    enabled?: boolean;
    remote_uri?: string;
    idp_uid?: string;
    deactivate_on_delete?: boolean;
    authentication?: unknown;
    mappings?: Array<unknown>;
  };
  mfa_config?: {
    allowed_authenticators?: Array<string>;
    mfa_disabled?: boolean;
    session_duration?: string;
  };
  allow_authenticate_via_warp?: boolean;
  assertion_alg?: application.ApplicationAssertionAlg;
  use_clientless_isolation_app_launcher_url?: boolean;
};

/** What the method `createApplication` returns. */
export type CreateApplicationOutput = {
  id: string;
  uid: string;
  aud: string;
  name?: string;
  type?: application.ApplicationType;
  domain?: string;
  destinations: Array<{
    type?: application.ApplicationDestinationsType;
    uri?: string;
    hostname?: string;
    cidr?: string;
    port_range?: string;
    l4_protocol?: application.ApplicationDestinationsL4Protocol;
    vnet_id?: string;
    worker_id?: string;
    mcp_server_id?: string;
    overrides?: Array<{
      path_pattern?: string;
      behavior?: application.ApplicationDestinationsOverridesBehavior;
    }>;
  }>;
  self_hosted_domains?: Array<string>;
  policies: Array<{
    id?: string;
    precedence?: number;
    name?: string;
    decision?: application.ApplicationPoliciesDecision;
    include?: Array<unknown>;
    exclude?: Array<unknown>;
    require?: Array<unknown>;
    session_duration?: string;
    connection_rules?: unknown;
    purpose_justification_required?: boolean;
    purpose_justification_prompt?: string;
    approval_required?: boolean;
    approval_groups?: Array<unknown>;
    reusable: boolean;
    uid: string;
    created_at: string;
    updated_at: string;
  }>;
  session_duration: string;
  allowed_idps: Array<string>;
  auto_redirect_to_identity: boolean;
  tags: Array<string>;
  app_launcher_visible: boolean;
  logo_url?: string;
  custom_deny_message?: string;
  custom_deny_url?: string;
  custom_non_identity_deny_url?: string;
  cors_headers?: {
    allowed_origins?: Array<string>;
    allowed_methods?: Array<string>;
    allowed_headers?: Array<string>;
    allow_all_origins?: boolean;
    allow_all_methods?: boolean;
    allow_all_headers?: boolean;
    allow_credentials?: boolean;
    max_age?: number;
  };
  options_preflight_bypass: boolean;
  service_auth_401_redirect?: boolean;
  read_service_tokens_from_header?: string;
  enable_binding_cookie: boolean;
  http_only_cookie_attribute: boolean;
  same_site_cookie_attribute?: application.ApplicationSameSiteCookieAttribute;
  path_cookie_attribute?: boolean;
  eager_redirect_cookie_setting: boolean;
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
  oauth_configuration?: {
    enabled?: boolean;
    dynamic_client_registration?: {
      enabled?: boolean;
      allow_any_on_localhost?: boolean;
      allow_any_on_loopback?: boolean;
      allowed_uris?: Array<string>;
    };
    grant?: { access_token_lifetime?: string; session_duration?: string };
    device_authorization?: { enabled?: boolean };
  };
  target_criteria: Array<{
    port?: number;
    protocol?: application.ApplicationTargetCriteriaProtocol;
    target_attributes?: Record<string, unknown>;
    include?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    require?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    exclude?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
  }>;
  saas_app: {
    auth_type: application.ApplicationSaasAppAuthType;
    sp_entity_id?: string;
    consumer_service_url?: string;
    name_id_format: application.ApplicationSaasAppNameIdFormat;
    default_relay_state?: string;
    name_id_transform_jsonata?: string;
    saml_attribute_transform_jsonata?: string;
    custom_attributes?: Array<unknown>;
    redirect_uris?: Array<string>;
    grant_types: Array<string>;
    scopes: Array<string>;
    app_launcher_url?: string;
    access_token_lifetime: string;
    refresh_token_options?: { lifetime?: string };
    custom_claims?: Array<unknown>;
    group_filter_regex?: string;
    allow_pkce_without_client_secret?: boolean;
    hybrid_and_implicit_options?: unknown;
    client_id: string;
    client_secret: string;
    sso_endpoint: string;
    idp_entity_id: string;
    public_key: string;
    setup_complete: boolean;
    created_at: string;
    updated_at: string;
  };
  created_at: string;
  updated_at: string;
};

/** The input of the method `getApplication`. */
export type GetApplicationInput = { account_id: string; app_id: string };

/** What the method `getApplication` returns. */
export type GetApplicationOutput = {
  id: string;
  uid: string;
  aud: string;
  name?: string;
  type?: application.ApplicationType;
  domain?: string;
  destinations: Array<{
    type?: application.ApplicationDestinationsType;
    uri?: string;
    hostname?: string;
    cidr?: string;
    port_range?: string;
    l4_protocol?: application.ApplicationDestinationsL4Protocol;
    vnet_id?: string;
    worker_id?: string;
    mcp_server_id?: string;
    overrides?: Array<{
      path_pattern?: string;
      behavior?: application.ApplicationDestinationsOverridesBehavior;
    }>;
  }>;
  self_hosted_domains?: Array<string>;
  policies: Array<{
    id?: string;
    precedence?: number;
    name?: string;
    decision?: application.ApplicationPoliciesDecision;
    include?: Array<unknown>;
    exclude?: Array<unknown>;
    require?: Array<unknown>;
    session_duration?: string;
    connection_rules?: unknown;
    purpose_justification_required?: boolean;
    purpose_justification_prompt?: string;
    approval_required?: boolean;
    approval_groups?: Array<unknown>;
    reusable: boolean;
    uid: string;
    created_at: string;
    updated_at: string;
  }>;
  session_duration: string;
  allowed_idps: Array<string>;
  auto_redirect_to_identity: boolean;
  tags: Array<string>;
  app_launcher_visible: boolean;
  logo_url?: string;
  custom_deny_message?: string;
  custom_deny_url?: string;
  custom_non_identity_deny_url?: string;
  cors_headers?: {
    allowed_origins?: Array<string>;
    allowed_methods?: Array<string>;
    allowed_headers?: Array<string>;
    allow_all_origins?: boolean;
    allow_all_methods?: boolean;
    allow_all_headers?: boolean;
    allow_credentials?: boolean;
    max_age?: number;
  };
  options_preflight_bypass: boolean;
  service_auth_401_redirect?: boolean;
  read_service_tokens_from_header?: string;
  enable_binding_cookie: boolean;
  http_only_cookie_attribute: boolean;
  same_site_cookie_attribute?: application.ApplicationSameSiteCookieAttribute;
  path_cookie_attribute?: boolean;
  eager_redirect_cookie_setting: boolean;
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
  oauth_configuration?: {
    enabled?: boolean;
    dynamic_client_registration?: {
      enabled?: boolean;
      allow_any_on_localhost?: boolean;
      allow_any_on_loopback?: boolean;
      allowed_uris?: Array<string>;
    };
    grant?: { access_token_lifetime?: string; session_duration?: string };
    device_authorization?: { enabled?: boolean };
  };
  target_criteria: Array<{
    port?: number;
    protocol?: application.ApplicationTargetCriteriaProtocol;
    target_attributes?: Record<string, unknown>;
    include?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    require?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    exclude?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
  }>;
  saas_app: {
    auth_type: application.ApplicationSaasAppAuthType;
    sp_entity_id?: string;
    consumer_service_url?: string;
    name_id_format: application.ApplicationSaasAppNameIdFormat;
    default_relay_state?: string;
    name_id_transform_jsonata?: string;
    saml_attribute_transform_jsonata?: string;
    custom_attributes?: Array<unknown>;
    redirect_uris?: Array<string>;
    grant_types: Array<string>;
    scopes: Array<string>;
    app_launcher_url?: string;
    access_token_lifetime: string;
    refresh_token_options?: { lifetime?: string };
    custom_claims?: Array<unknown>;
    group_filter_regex?: string;
    allow_pkce_without_client_secret?: boolean;
    hybrid_and_implicit_options?: unknown;
    client_id: string;
    sso_endpoint: string;
    idp_entity_id: string;
    public_key: string;
    setup_complete: boolean;
    created_at: string;
    updated_at: string;
  };
  created_at: string;
  updated_at: string;
};

/** The input of the method `listApplications`. */
export type ListApplicationsInput = {
  account_id: string;
  name?: string;
  domain?: string;
  aud?: string;
  search?: string;
  exact?: boolean;
  target_attributes?: string;
  page?: number;
  per_page?: number;
};

/** What the method `listApplications` returns. */
export type ListApplicationsOutput = {
  result: Array<{
    id: string;
    uid: string;
    aud: string;
    name?: string;
    type?: application.ApplicationType;
    domain?: string;
    destinations: Array<{
      type?: application.ApplicationDestinationsType;
      uri?: string;
      hostname?: string;
      cidr?: string;
      port_range?: string;
      l4_protocol?: application.ApplicationDestinationsL4Protocol;
      vnet_id?: string;
      worker_id?: string;
      mcp_server_id?: string;
      overrides?: Array<{
        path_pattern?: string;
        behavior?: application.ApplicationDestinationsOverridesBehavior;
      }>;
    }>;
    self_hosted_domains?: Array<string>;
    policies: Array<{
      id?: string;
      precedence?: number;
      name?: string;
      decision?: application.ApplicationPoliciesDecision;
      include?: Array<unknown>;
      exclude?: Array<unknown>;
      require?: Array<unknown>;
      session_duration?: string;
      connection_rules?: unknown;
      purpose_justification_required?: boolean;
      purpose_justification_prompt?: string;
      approval_required?: boolean;
      approval_groups?: Array<unknown>;
      reusable: boolean;
      uid: string;
      created_at: string;
      updated_at: string;
    }>;
    session_duration: string;
    allowed_idps: Array<string>;
    auto_redirect_to_identity: boolean;
    tags: Array<string>;
    app_launcher_visible: boolean;
    logo_url?: string;
    custom_deny_message?: string;
    custom_deny_url?: string;
    custom_non_identity_deny_url?: string;
    cors_headers?: {
      allowed_origins?: Array<string>;
      allowed_methods?: Array<string>;
      allowed_headers?: Array<string>;
      allow_all_origins?: boolean;
      allow_all_methods?: boolean;
      allow_all_headers?: boolean;
      allow_credentials?: boolean;
      max_age?: number;
    };
    options_preflight_bypass: boolean;
    service_auth_401_redirect?: boolean;
    read_service_tokens_from_header?: string;
    enable_binding_cookie: boolean;
    http_only_cookie_attribute: boolean;
    same_site_cookie_attribute?: application.ApplicationSameSiteCookieAttribute;
    path_cookie_attribute?: boolean;
    eager_redirect_cookie_setting: boolean;
    allow_iframe?: boolean;
    skip_interstitial?: boolean;
    oauth_configuration?: {
      enabled?: boolean;
      dynamic_client_registration?: {
        enabled?: boolean;
        allow_any_on_localhost?: boolean;
        allow_any_on_loopback?: boolean;
        allowed_uris?: Array<string>;
      };
      grant?: { access_token_lifetime?: string; session_duration?: string };
      device_authorization?: { enabled?: boolean };
    };
    target_criteria: Array<{
      port?: number;
      protocol?: application.ApplicationTargetCriteriaProtocol;
      target_attributes?: Record<string, unknown>;
      include?: {
        target_attributes?: Record<string, unknown>;
        tags?: Record<string, unknown>;
      };
      require?: {
        target_attributes?: Record<string, unknown>;
        tags?: Record<string, unknown>;
      };
      exclude?: {
        target_attributes?: Record<string, unknown>;
        tags?: Record<string, unknown>;
      };
    }>;
    saas_app: {
      auth_type: application.ApplicationSaasAppAuthType;
      sp_entity_id?: string;
      consumer_service_url?: string;
      name_id_format: application.ApplicationSaasAppNameIdFormat;
      default_relay_state?: string;
      name_id_transform_jsonata?: string;
      saml_attribute_transform_jsonata?: string;
      custom_attributes?: Array<unknown>;
      redirect_uris?: Array<string>;
      grant_types: Array<string>;
      scopes: Array<string>;
      app_launcher_url?: string;
      access_token_lifetime: string;
      refresh_token_options?: { lifetime?: string };
      custom_claims?: Array<unknown>;
      group_filter_regex?: string;
      allow_pkce_without_client_secret?: boolean;
      hybrid_and_implicit_options?: unknown;
      client_id: string;
      sso_endpoint: string;
      idp_entity_id: string;
      public_key: string;
      setup_complete: boolean;
      created_at: string;
      updated_at: string;
    };
    created_at: string;
    updated_at: string;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
  };
};

/** The input of the method `updateApplication`. */
export type UpdateApplicationInput = {
  account_id: string;
  app_id: string;
  name?: string;
  type: application.ApplicationType;
  domain?: string;
  destinations?: Array<{
    type?: application.ApplicationDestinationsType;
    uri?: string;
    hostname?: string;
    cidr?: string;
    port_range?: string;
    l4_protocol?: application.ApplicationDestinationsL4Protocol;
    vnet_id?: string;
    worker_id?: string;
    mcp_server_id?: string;
    overrides?: Array<{
      path_pattern?: string;
      behavior?: application.ApplicationDestinationsOverridesBehavior;
    }>;
  }>;
  self_hosted_domains?: Array<string>;
  policies?: Array<{
    id?: string;
    precedence?: number;
    name?: string;
    decision?: application.ApplicationPoliciesDecision;
    include?: Array<unknown>;
    exclude?: Array<unknown>;
    require?: Array<unknown>;
    session_duration?: string;
    connection_rules?: unknown;
    purpose_justification_required?: boolean;
    purpose_justification_prompt?: string;
    approval_required?: boolean;
    approval_groups?: Array<unknown>;
    isolation_required?: boolean;
    mfa_config?: unknown;
    policy_resolution_account_id?: string;
  }>;
  session_duration?: string;
  allowed_idps?: Array<string>;
  auto_redirect_to_identity?: boolean;
  tags?: Array<string>;
  app_launcher_visible?: boolean;
  logo_url?: string;
  custom_deny_message?: string;
  custom_deny_url?: string;
  custom_non_identity_deny_url?: string;
  custom_pages?: Array<string>;
  cors_headers?: {
    allowed_origins?: Array<string>;
    allowed_methods?: Array<string>;
    allowed_headers?: Array<string>;
    allow_all_origins?: boolean;
    allow_all_methods?: boolean;
    allow_all_headers?: boolean;
    allow_credentials?: boolean;
    max_age?: number;
  };
  options_preflight_bypass?: boolean;
  service_auth_401_redirect?: boolean;
  read_service_tokens_from_header?: string;
  enable_binding_cookie?: boolean;
  http_only_cookie_attribute?: boolean;
  same_site_cookie_attribute?: application.ApplicationSameSiteCookieAttribute;
  path_cookie_attribute?: boolean;
  eager_redirect_cookie_setting?: boolean;
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
  oauth_configuration?: {
    enabled?: boolean;
    dynamic_client_registration?: {
      enabled?: boolean;
      allow_any_on_localhost?: boolean;
      allow_any_on_loopback?: boolean;
      allowed_uris?: Array<string>;
    };
    grant?: { access_token_lifetime?: string; session_duration?: string };
    device_authorization?: { enabled?: boolean };
  };
  target_criteria?: Array<{
    port?: number;
    protocol?: application.ApplicationTargetCriteriaProtocol;
    target_attributes?: Record<string, unknown>;
    include?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    require?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    exclude?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
  }>;
  saas_app?: {
    auth_type?: application.ApplicationSaasAppAuthType;
    sp_entity_id?: string;
    consumer_service_url?: string;
    name_id_format?: application.ApplicationSaasAppNameIdFormat;
    default_relay_state?: string;
    name_id_transform_jsonata?: string;
    saml_attribute_transform_jsonata?: string;
    custom_attributes?: Array<unknown>;
    redirect_uris?: Array<string>;
    grant_types?: Array<string>;
    scopes?: Array<string>;
    app_launcher_url?: string;
    access_token_lifetime?: string;
    refresh_token_options?: { lifetime?: string };
    custom_claims?: Array<unknown>;
    group_filter_regex?: string;
    allow_pkce_without_client_secret?: boolean;
    hybrid_and_implicit_options?: unknown;
  };
  scim_config?: {
    enabled?: boolean;
    remote_uri?: string;
    idp_uid?: string;
    deactivate_on_delete?: boolean;
    authentication?: unknown;
    mappings?: Array<unknown>;
  };
  mfa_config?: {
    allowed_authenticators?: Array<string>;
    mfa_disabled?: boolean;
    session_duration?: string;
  };
  allow_authenticate_via_warp?: boolean;
  assertion_alg?: application.ApplicationAssertionAlg;
  use_clientless_isolation_app_launcher_url?: boolean;
};

/** What the method `updateApplication` returns. */
export type UpdateApplicationOutput = {
  id: string;
  uid: string;
  aud: string;
  name?: string;
  type?: application.ApplicationType;
  domain?: string;
  destinations: Array<{
    type?: application.ApplicationDestinationsType;
    uri?: string;
    hostname?: string;
    cidr?: string;
    port_range?: string;
    l4_protocol?: application.ApplicationDestinationsL4Protocol;
    vnet_id?: string;
    worker_id?: string;
    mcp_server_id?: string;
    overrides?: Array<{
      path_pattern?: string;
      behavior?: application.ApplicationDestinationsOverridesBehavior;
    }>;
  }>;
  self_hosted_domains?: Array<string>;
  policies: Array<{
    id?: string;
    precedence?: number;
    name?: string;
    decision?: application.ApplicationPoliciesDecision;
    include?: Array<unknown>;
    exclude?: Array<unknown>;
    require?: Array<unknown>;
    session_duration?: string;
    connection_rules?: unknown;
    purpose_justification_required?: boolean;
    purpose_justification_prompt?: string;
    approval_required?: boolean;
    approval_groups?: Array<unknown>;
    reusable: boolean;
    uid: string;
    created_at: string;
    updated_at: string;
  }>;
  session_duration: string;
  allowed_idps: Array<string>;
  auto_redirect_to_identity: boolean;
  tags: Array<string>;
  app_launcher_visible: boolean;
  logo_url?: string;
  custom_deny_message?: string;
  custom_deny_url?: string;
  custom_non_identity_deny_url?: string;
  cors_headers?: {
    allowed_origins?: Array<string>;
    allowed_methods?: Array<string>;
    allowed_headers?: Array<string>;
    allow_all_origins?: boolean;
    allow_all_methods?: boolean;
    allow_all_headers?: boolean;
    allow_credentials?: boolean;
    max_age?: number;
  };
  options_preflight_bypass: boolean;
  service_auth_401_redirect?: boolean;
  read_service_tokens_from_header?: string;
  enable_binding_cookie: boolean;
  http_only_cookie_attribute: boolean;
  same_site_cookie_attribute?: application.ApplicationSameSiteCookieAttribute;
  path_cookie_attribute?: boolean;
  eager_redirect_cookie_setting: boolean;
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
  oauth_configuration?: {
    enabled?: boolean;
    dynamic_client_registration?: {
      enabled?: boolean;
      allow_any_on_localhost?: boolean;
      allow_any_on_loopback?: boolean;
      allowed_uris?: Array<string>;
    };
    grant?: { access_token_lifetime?: string; session_duration?: string };
    device_authorization?: { enabled?: boolean };
  };
  target_criteria: Array<{
    port?: number;
    protocol?: application.ApplicationTargetCriteriaProtocol;
    target_attributes?: Record<string, unknown>;
    include?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    require?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    exclude?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
  }>;
  saas_app: {
    auth_type: application.ApplicationSaasAppAuthType;
    sp_entity_id?: string;
    consumer_service_url?: string;
    name_id_format: application.ApplicationSaasAppNameIdFormat;
    default_relay_state?: string;
    name_id_transform_jsonata?: string;
    saml_attribute_transform_jsonata?: string;
    custom_attributes?: Array<unknown>;
    redirect_uris?: Array<string>;
    grant_types: Array<string>;
    scopes: Array<string>;
    app_launcher_url?: string;
    access_token_lifetime: string;
    refresh_token_options?: { lifetime?: string };
    custom_claims?: Array<unknown>;
    group_filter_regex?: string;
    allow_pkce_without_client_secret?: boolean;
    hybrid_and_implicit_options?: unknown;
    client_id: string;
    sso_endpoint: string;
    idp_entity_id: string;
    public_key: string;
    setup_complete: boolean;
    created_at: string;
    updated_at: string;
  };
  created_at: string;
  updated_at: string;
};

/** The input of the method `deleteApplication`. */
export type DeleteApplicationInput = { account_id: string; app_id: string };

/** What the method `deleteApplication` returns. */
export type DeleteApplicationOutput = { id: string };

/** The input of the method `replaceApplicationSettings`. */
export type ReplaceApplicationSettingsInput = {
  account_id: string;
  app_id: string;
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
};

/** What the method `replaceApplicationSettings` returns. */
export type ReplaceApplicationSettingsOutput = {
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
};

/** The input of the method `updateApplicationSettings`. */
export type UpdateApplicationSettingsInput = {
  account_id: string;
  app_id: string;
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
};

/** What the method `updateApplicationSettings` returns. */
export type UpdateApplicationSettingsOutput = {
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
};

/** The input of the method `revokeApplicationTokens`. */
export type RevokeApplicationTokensInput = {
  account_id: string;
  app_id: string;
};

/** What the method `revokeApplicationTokens` returns. */
export type RevokeApplicationTokensOutput = unknown | null;

/** The input of the method `checkApplicationPolicies`. */
export type CheckApplicationPoliciesInput = {
  account_id: string;
  app_id: string;
  user_id: string;
};

/** What the method `checkApplicationPolicies` returns. */
export type CheckApplicationPoliciesOutput = {
  app_state: unknown;
  user_identity: unknown;
};

/** The input of the method `createZoneApplication`. */
export type CreateZoneApplicationInput = {
  zone_id: string;
  name?: string;
  type?: application.ApplicationType;
  domain?: string;
  destinations?: Array<{
    type?: application.ApplicationDestinationsType;
    uri?: string;
    hostname?: string;
    cidr?: string;
    port_range?: string;
    l4_protocol?: application.ApplicationDestinationsL4Protocol;
    vnet_id?: string;
    worker_id?: string;
    mcp_server_id?: string;
    overrides?: Array<{
      path_pattern?: string;
      behavior?: application.ApplicationDestinationsOverridesBehavior;
    }>;
  }>;
  self_hosted_domains?: Array<string>;
  policies?: Array<{
    id?: string;
    precedence?: number;
    name?: string;
    decision?: application.ApplicationPoliciesDecision;
    include?: Array<unknown>;
    exclude?: Array<unknown>;
    require?: Array<unknown>;
    session_duration?: string;
    connection_rules?: unknown;
    purpose_justification_required?: boolean;
    purpose_justification_prompt?: string;
    approval_required?: boolean;
    approval_groups?: Array<unknown>;
    isolation_required?: boolean;
    mfa_config?: unknown;
    policy_resolution_account_id?: string;
  }>;
  session_duration?: string;
  allowed_idps?: Array<string>;
  auto_redirect_to_identity?: boolean;
  tags?: Array<string>;
  app_launcher_visible?: boolean;
  logo_url?: string;
  custom_deny_message?: string;
  custom_deny_url?: string;
  custom_non_identity_deny_url?: string;
  custom_pages?: Array<string>;
  cors_headers?: {
    allowed_origins?: Array<string>;
    allowed_methods?: Array<string>;
    allowed_headers?: Array<string>;
    allow_all_origins?: boolean;
    allow_all_methods?: boolean;
    allow_all_headers?: boolean;
    allow_credentials?: boolean;
    max_age?: number;
  };
  options_preflight_bypass?: boolean;
  service_auth_401_redirect?: boolean;
  read_service_tokens_from_header?: string;
  enable_binding_cookie?: boolean;
  http_only_cookie_attribute?: boolean;
  same_site_cookie_attribute?: application.ApplicationSameSiteCookieAttribute;
  path_cookie_attribute?: boolean;
  eager_redirect_cookie_setting?: boolean;
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
  oauth_configuration?: {
    enabled?: boolean;
    dynamic_client_registration?: {
      enabled?: boolean;
      allow_any_on_localhost?: boolean;
      allow_any_on_loopback?: boolean;
      allowed_uris?: Array<string>;
    };
    grant?: { access_token_lifetime?: string; session_duration?: string };
    device_authorization?: { enabled?: boolean };
  };
  target_criteria?: Array<{
    port?: number;
    protocol?: application.ApplicationTargetCriteriaProtocol;
    target_attributes?: Record<string, unknown>;
    include?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    require?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    exclude?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
  }>;
  saas_app?: {
    auth_type?: application.ApplicationSaasAppAuthType;
    sp_entity_id?: string;
    consumer_service_url?: string;
    name_id_format?: application.ApplicationSaasAppNameIdFormat;
    default_relay_state?: string;
    name_id_transform_jsonata?: string;
    saml_attribute_transform_jsonata?: string;
    custom_attributes?: Array<unknown>;
    redirect_uris?: Array<string>;
    grant_types?: Array<string>;
    scopes?: Array<string>;
    app_launcher_url?: string;
    access_token_lifetime?: string;
    refresh_token_options?: { lifetime?: string };
    custom_claims?: Array<unknown>;
    group_filter_regex?: string;
    allow_pkce_without_client_secret?: boolean;
    hybrid_and_implicit_options?: unknown;
  };
  scim_config?: {
    enabled?: boolean;
    remote_uri?: string;
    idp_uid?: string;
    deactivate_on_delete?: boolean;
    authentication?: unknown;
    mappings?: Array<unknown>;
  };
  mfa_config?: {
    allowed_authenticators?: Array<string>;
    mfa_disabled?: boolean;
    session_duration?: string;
  };
  allow_authenticate_via_warp?: boolean;
  assertion_alg?: application.ApplicationAssertionAlg;
  use_clientless_isolation_app_launcher_url?: boolean;
};

/** What the method `createZoneApplication` returns. */
export type CreateZoneApplicationOutput = {
  id: string;
  uid: string;
  aud: string;
  name?: string;
  type?: application.ApplicationType;
  domain?: string;
  destinations: Array<{
    type?: application.ApplicationDestinationsType;
    uri?: string;
    hostname?: string;
    cidr?: string;
    port_range?: string;
    l4_protocol?: application.ApplicationDestinationsL4Protocol;
    vnet_id?: string;
    worker_id?: string;
    mcp_server_id?: string;
    overrides?: Array<{
      path_pattern?: string;
      behavior?: application.ApplicationDestinationsOverridesBehavior;
    }>;
  }>;
  self_hosted_domains?: Array<string>;
  policies: Array<{
    id?: string;
    precedence?: number;
    name?: string;
    decision?: application.ApplicationPoliciesDecision;
    include?: Array<unknown>;
    exclude?: Array<unknown>;
    require?: Array<unknown>;
    session_duration?: string;
    connection_rules?: unknown;
    purpose_justification_required?: boolean;
    purpose_justification_prompt?: string;
    approval_required?: boolean;
    approval_groups?: Array<unknown>;
    reusable: boolean;
    uid: string;
    created_at: string;
    updated_at: string;
  }>;
  session_duration: string;
  allowed_idps: Array<string>;
  auto_redirect_to_identity: boolean;
  tags: Array<string>;
  app_launcher_visible: boolean;
  logo_url?: string;
  custom_deny_message?: string;
  custom_deny_url?: string;
  custom_non_identity_deny_url?: string;
  cors_headers?: {
    allowed_origins?: Array<string>;
    allowed_methods?: Array<string>;
    allowed_headers?: Array<string>;
    allow_all_origins?: boolean;
    allow_all_methods?: boolean;
    allow_all_headers?: boolean;
    allow_credentials?: boolean;
    max_age?: number;
  };
  options_preflight_bypass: boolean;
  service_auth_401_redirect?: boolean;
  read_service_tokens_from_header?: string;
  enable_binding_cookie: boolean;
  http_only_cookie_attribute: boolean;
  same_site_cookie_attribute?: application.ApplicationSameSiteCookieAttribute;
  path_cookie_attribute?: boolean;
  eager_redirect_cookie_setting: boolean;
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
  oauth_configuration?: {
    enabled?: boolean;
    dynamic_client_registration?: {
      enabled?: boolean;
      allow_any_on_localhost?: boolean;
      allow_any_on_loopback?: boolean;
      allowed_uris?: Array<string>;
    };
    grant?: { access_token_lifetime?: string; session_duration?: string };
    device_authorization?: { enabled?: boolean };
  };
  target_criteria: Array<{
    port?: number;
    protocol?: application.ApplicationTargetCriteriaProtocol;
    target_attributes?: Record<string, unknown>;
    include?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    require?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    exclude?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
  }>;
  saas_app: {
    auth_type: application.ApplicationSaasAppAuthType;
    sp_entity_id?: string;
    consumer_service_url?: string;
    name_id_format: application.ApplicationSaasAppNameIdFormat;
    default_relay_state?: string;
    name_id_transform_jsonata?: string;
    saml_attribute_transform_jsonata?: string;
    custom_attributes?: Array<unknown>;
    redirect_uris?: Array<string>;
    grant_types: Array<string>;
    scopes: Array<string>;
    app_launcher_url?: string;
    access_token_lifetime: string;
    refresh_token_options?: { lifetime?: string };
    custom_claims?: Array<unknown>;
    group_filter_regex?: string;
    allow_pkce_without_client_secret?: boolean;
    hybrid_and_implicit_options?: unknown;
    client_id: string;
    client_secret: string;
    sso_endpoint: string;
    idp_entity_id: string;
    public_key: string;
    setup_complete: boolean;
    created_at: string;
    updated_at: string;
  };
  created_at: string;
  updated_at: string;
};

/** The input of the method `getZoneApplication`. */
export type GetZoneApplicationInput = { zone_id: string; app_id: string };

/** What the method `getZoneApplication` returns. */
export type GetZoneApplicationOutput = {
  id: string;
  uid: string;
  aud: string;
  name?: string;
  type?: application.ApplicationType;
  domain?: string;
  destinations: Array<{
    type?: application.ApplicationDestinationsType;
    uri?: string;
    hostname?: string;
    cidr?: string;
    port_range?: string;
    l4_protocol?: application.ApplicationDestinationsL4Protocol;
    vnet_id?: string;
    worker_id?: string;
    mcp_server_id?: string;
    overrides?: Array<{
      path_pattern?: string;
      behavior?: application.ApplicationDestinationsOverridesBehavior;
    }>;
  }>;
  self_hosted_domains?: Array<string>;
  policies: Array<{
    id?: string;
    precedence?: number;
    name?: string;
    decision?: application.ApplicationPoliciesDecision;
    include?: Array<unknown>;
    exclude?: Array<unknown>;
    require?: Array<unknown>;
    session_duration?: string;
    connection_rules?: unknown;
    purpose_justification_required?: boolean;
    purpose_justification_prompt?: string;
    approval_required?: boolean;
    approval_groups?: Array<unknown>;
    reusable: boolean;
    uid: string;
    created_at: string;
    updated_at: string;
  }>;
  session_duration: string;
  allowed_idps: Array<string>;
  auto_redirect_to_identity: boolean;
  tags: Array<string>;
  app_launcher_visible: boolean;
  logo_url?: string;
  custom_deny_message?: string;
  custom_deny_url?: string;
  custom_non_identity_deny_url?: string;
  cors_headers?: {
    allowed_origins?: Array<string>;
    allowed_methods?: Array<string>;
    allowed_headers?: Array<string>;
    allow_all_origins?: boolean;
    allow_all_methods?: boolean;
    allow_all_headers?: boolean;
    allow_credentials?: boolean;
    max_age?: number;
  };
  options_preflight_bypass: boolean;
  service_auth_401_redirect?: boolean;
  read_service_tokens_from_header?: string;
  enable_binding_cookie: boolean;
  http_only_cookie_attribute: boolean;
  same_site_cookie_attribute?: application.ApplicationSameSiteCookieAttribute;
  path_cookie_attribute?: boolean;
  eager_redirect_cookie_setting: boolean;
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
  oauth_configuration?: {
    enabled?: boolean;
    dynamic_client_registration?: {
      enabled?: boolean;
      allow_any_on_localhost?: boolean;
      allow_any_on_loopback?: boolean;
      allowed_uris?: Array<string>;
    };
    grant?: { access_token_lifetime?: string; session_duration?: string };
    device_authorization?: { enabled?: boolean };
  };
  target_criteria: Array<{
    port?: number;
    protocol?: application.ApplicationTargetCriteriaProtocol;
    target_attributes?: Record<string, unknown>;
    include?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    require?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    exclude?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
  }>;
  saas_app: {
    auth_type: application.ApplicationSaasAppAuthType;
    sp_entity_id?: string;
    consumer_service_url?: string;
    name_id_format: application.ApplicationSaasAppNameIdFormat;
    default_relay_state?: string;
    name_id_transform_jsonata?: string;
    saml_attribute_transform_jsonata?: string;
    custom_attributes?: Array<unknown>;
    redirect_uris?: Array<string>;
    grant_types: Array<string>;
    scopes: Array<string>;
    app_launcher_url?: string;
    access_token_lifetime: string;
    refresh_token_options?: { lifetime?: string };
    custom_claims?: Array<unknown>;
    group_filter_regex?: string;
    allow_pkce_without_client_secret?: boolean;
    hybrid_and_implicit_options?: unknown;
    client_id: string;
    sso_endpoint: string;
    idp_entity_id: string;
    public_key: string;
    setup_complete: boolean;
    created_at: string;
    updated_at: string;
  };
  created_at: string;
  updated_at: string;
};

/** The input of the method `listZoneApplications`. */
export type ListZoneApplicationsInput = {
  zone_id: string;
  name?: string;
  domain?: string;
  aud?: string;
  search?: string;
  exact?: boolean;
  page?: number;
  per_page?: number;
};

/** What the method `listZoneApplications` returns. */
export type ListZoneApplicationsOutput = {
  result: Array<{
    id: string;
    uid: string;
    aud: string;
    name?: string;
    type?: application.ApplicationType;
    domain?: string;
    destinations: Array<{
      type?: application.ApplicationDestinationsType;
      uri?: string;
      hostname?: string;
      cidr?: string;
      port_range?: string;
      l4_protocol?: application.ApplicationDestinationsL4Protocol;
      vnet_id?: string;
      worker_id?: string;
      mcp_server_id?: string;
      overrides?: Array<{
        path_pattern?: string;
        behavior?: application.ApplicationDestinationsOverridesBehavior;
      }>;
    }>;
    self_hosted_domains?: Array<string>;
    policies: Array<{
      id?: string;
      precedence?: number;
      name?: string;
      decision?: application.ApplicationPoliciesDecision;
      include?: Array<unknown>;
      exclude?: Array<unknown>;
      require?: Array<unknown>;
      session_duration?: string;
      connection_rules?: unknown;
      purpose_justification_required?: boolean;
      purpose_justification_prompt?: string;
      approval_required?: boolean;
      approval_groups?: Array<unknown>;
      reusable: boolean;
      uid: string;
      created_at: string;
      updated_at: string;
    }>;
    session_duration: string;
    allowed_idps: Array<string>;
    auto_redirect_to_identity: boolean;
    tags: Array<string>;
    app_launcher_visible: boolean;
    logo_url?: string;
    custom_deny_message?: string;
    custom_deny_url?: string;
    custom_non_identity_deny_url?: string;
    cors_headers?: {
      allowed_origins?: Array<string>;
      allowed_methods?: Array<string>;
      allowed_headers?: Array<string>;
      allow_all_origins?: boolean;
      allow_all_methods?: boolean;
      allow_all_headers?: boolean;
      allow_credentials?: boolean;
      max_age?: number;
    };
    options_preflight_bypass: boolean;
    service_auth_401_redirect?: boolean;
    read_service_tokens_from_header?: string;
    enable_binding_cookie: boolean;
    http_only_cookie_attribute: boolean;
    same_site_cookie_attribute?: application.ApplicationSameSiteCookieAttribute;
    path_cookie_attribute?: boolean;
    eager_redirect_cookie_setting: boolean;
    allow_iframe?: boolean;
    skip_interstitial?: boolean;
    oauth_configuration?: {
      enabled?: boolean;
      dynamic_client_registration?: {
        enabled?: boolean;
        allow_any_on_localhost?: boolean;
        allow_any_on_loopback?: boolean;
        allowed_uris?: Array<string>;
      };
      grant?: { access_token_lifetime?: string; session_duration?: string };
      device_authorization?: { enabled?: boolean };
    };
    target_criteria: Array<{
      port?: number;
      protocol?: application.ApplicationTargetCriteriaProtocol;
      target_attributes?: Record<string, unknown>;
      include?: {
        target_attributes?: Record<string, unknown>;
        tags?: Record<string, unknown>;
      };
      require?: {
        target_attributes?: Record<string, unknown>;
        tags?: Record<string, unknown>;
      };
      exclude?: {
        target_attributes?: Record<string, unknown>;
        tags?: Record<string, unknown>;
      };
    }>;
    saas_app: {
      auth_type: application.ApplicationSaasAppAuthType;
      sp_entity_id?: string;
      consumer_service_url?: string;
      name_id_format: application.ApplicationSaasAppNameIdFormat;
      default_relay_state?: string;
      name_id_transform_jsonata?: string;
      saml_attribute_transform_jsonata?: string;
      custom_attributes?: Array<unknown>;
      redirect_uris?: Array<string>;
      grant_types: Array<string>;
      scopes: Array<string>;
      app_launcher_url?: string;
      access_token_lifetime: string;
      refresh_token_options?: { lifetime?: string };
      custom_claims?: Array<unknown>;
      group_filter_regex?: string;
      allow_pkce_without_client_secret?: boolean;
      hybrid_and_implicit_options?: unknown;
      client_id: string;
      sso_endpoint: string;
      idp_entity_id: string;
      public_key: string;
      setup_complete: boolean;
      created_at: string;
      updated_at: string;
    };
    created_at: string;
    updated_at: string;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
  };
};

/** The input of the method `updateZoneApplication`. */
export type UpdateZoneApplicationInput = {
  zone_id: string;
  app_id: string;
  name?: string;
  type?: application.ApplicationType;
  domain?: string;
  destinations?: Array<{
    type?: application.ApplicationDestinationsType;
    uri?: string;
    hostname?: string;
    cidr?: string;
    port_range?: string;
    l4_protocol?: application.ApplicationDestinationsL4Protocol;
    vnet_id?: string;
    worker_id?: string;
    mcp_server_id?: string;
    overrides?: Array<{
      path_pattern?: string;
      behavior?: application.ApplicationDestinationsOverridesBehavior;
    }>;
  }>;
  self_hosted_domains?: Array<string>;
  policies?: Array<{
    id?: string;
    precedence?: number;
    name?: string;
    decision?: application.ApplicationPoliciesDecision;
    include?: Array<unknown>;
    exclude?: Array<unknown>;
    require?: Array<unknown>;
    session_duration?: string;
    connection_rules?: unknown;
    purpose_justification_required?: boolean;
    purpose_justification_prompt?: string;
    approval_required?: boolean;
    approval_groups?: Array<unknown>;
    isolation_required?: boolean;
    mfa_config?: unknown;
    policy_resolution_account_id?: string;
  }>;
  session_duration?: string;
  allowed_idps?: Array<string>;
  auto_redirect_to_identity?: boolean;
  tags?: Array<string>;
  app_launcher_visible?: boolean;
  logo_url?: string;
  custom_deny_message?: string;
  custom_deny_url?: string;
  custom_non_identity_deny_url?: string;
  custom_pages?: Array<string>;
  cors_headers?: {
    allowed_origins?: Array<string>;
    allowed_methods?: Array<string>;
    allowed_headers?: Array<string>;
    allow_all_origins?: boolean;
    allow_all_methods?: boolean;
    allow_all_headers?: boolean;
    allow_credentials?: boolean;
    max_age?: number;
  };
  options_preflight_bypass?: boolean;
  service_auth_401_redirect?: boolean;
  read_service_tokens_from_header?: string;
  enable_binding_cookie?: boolean;
  http_only_cookie_attribute?: boolean;
  same_site_cookie_attribute?: application.ApplicationSameSiteCookieAttribute;
  path_cookie_attribute?: boolean;
  eager_redirect_cookie_setting?: boolean;
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
  oauth_configuration?: {
    enabled?: boolean;
    dynamic_client_registration?: {
      enabled?: boolean;
      allow_any_on_localhost?: boolean;
      allow_any_on_loopback?: boolean;
      allowed_uris?: Array<string>;
    };
    grant?: { access_token_lifetime?: string; session_duration?: string };
    device_authorization?: { enabled?: boolean };
  };
  target_criteria?: Array<{
    port?: number;
    protocol?: application.ApplicationTargetCriteriaProtocol;
    target_attributes?: Record<string, unknown>;
    include?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    require?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    exclude?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
  }>;
  saas_app?: {
    auth_type?: application.ApplicationSaasAppAuthType;
    sp_entity_id?: string;
    consumer_service_url?: string;
    name_id_format?: application.ApplicationSaasAppNameIdFormat;
    default_relay_state?: string;
    name_id_transform_jsonata?: string;
    saml_attribute_transform_jsonata?: string;
    custom_attributes?: Array<unknown>;
    redirect_uris?: Array<string>;
    grant_types?: Array<string>;
    scopes?: Array<string>;
    app_launcher_url?: string;
    access_token_lifetime?: string;
    refresh_token_options?: { lifetime?: string };
    custom_claims?: Array<unknown>;
    group_filter_regex?: string;
    allow_pkce_without_client_secret?: boolean;
    hybrid_and_implicit_options?: unknown;
  };
  scim_config?: {
    enabled?: boolean;
    remote_uri?: string;
    idp_uid?: string;
    deactivate_on_delete?: boolean;
    authentication?: unknown;
    mappings?: Array<unknown>;
  };
  mfa_config?: {
    allowed_authenticators?: Array<string>;
    mfa_disabled?: boolean;
    session_duration?: string;
  };
  allow_authenticate_via_warp?: boolean;
  assertion_alg?: application.ApplicationAssertionAlg;
  use_clientless_isolation_app_launcher_url?: boolean;
};

/** What the method `updateZoneApplication` returns. */
export type UpdateZoneApplicationOutput = {
  id: string;
  uid: string;
  aud: string;
  name?: string;
  type?: application.ApplicationType;
  domain?: string;
  destinations: Array<{
    type?: application.ApplicationDestinationsType;
    uri?: string;
    hostname?: string;
    cidr?: string;
    port_range?: string;
    l4_protocol?: application.ApplicationDestinationsL4Protocol;
    vnet_id?: string;
    worker_id?: string;
    mcp_server_id?: string;
    overrides?: Array<{
      path_pattern?: string;
      behavior?: application.ApplicationDestinationsOverridesBehavior;
    }>;
  }>;
  self_hosted_domains?: Array<string>;
  policies: Array<{
    id?: string;
    precedence?: number;
    name?: string;
    decision?: application.ApplicationPoliciesDecision;
    include?: Array<unknown>;
    exclude?: Array<unknown>;
    require?: Array<unknown>;
    session_duration?: string;
    connection_rules?: unknown;
    purpose_justification_required?: boolean;
    purpose_justification_prompt?: string;
    approval_required?: boolean;
    approval_groups?: Array<unknown>;
    reusable: boolean;
    uid: string;
    created_at: string;
    updated_at: string;
  }>;
  session_duration: string;
  allowed_idps: Array<string>;
  auto_redirect_to_identity: boolean;
  tags: Array<string>;
  app_launcher_visible: boolean;
  logo_url?: string;
  custom_deny_message?: string;
  custom_deny_url?: string;
  custom_non_identity_deny_url?: string;
  cors_headers?: {
    allowed_origins?: Array<string>;
    allowed_methods?: Array<string>;
    allowed_headers?: Array<string>;
    allow_all_origins?: boolean;
    allow_all_methods?: boolean;
    allow_all_headers?: boolean;
    allow_credentials?: boolean;
    max_age?: number;
  };
  options_preflight_bypass: boolean;
  service_auth_401_redirect?: boolean;
  read_service_tokens_from_header?: string;
  enable_binding_cookie: boolean;
  http_only_cookie_attribute: boolean;
  same_site_cookie_attribute?: application.ApplicationSameSiteCookieAttribute;
  path_cookie_attribute?: boolean;
  eager_redirect_cookie_setting: boolean;
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
  oauth_configuration?: {
    enabled?: boolean;
    dynamic_client_registration?: {
      enabled?: boolean;
      allow_any_on_localhost?: boolean;
      allow_any_on_loopback?: boolean;
      allowed_uris?: Array<string>;
    };
    grant?: { access_token_lifetime?: string; session_duration?: string };
    device_authorization?: { enabled?: boolean };
  };
  target_criteria: Array<{
    port?: number;
    protocol?: application.ApplicationTargetCriteriaProtocol;
    target_attributes?: Record<string, unknown>;
    include?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    require?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    exclude?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
  }>;
  saas_app: {
    auth_type: application.ApplicationSaasAppAuthType;
    sp_entity_id?: string;
    consumer_service_url?: string;
    name_id_format: application.ApplicationSaasAppNameIdFormat;
    default_relay_state?: string;
    name_id_transform_jsonata?: string;
    saml_attribute_transform_jsonata?: string;
    custom_attributes?: Array<unknown>;
    redirect_uris?: Array<string>;
    grant_types: Array<string>;
    scopes: Array<string>;
    app_launcher_url?: string;
    access_token_lifetime: string;
    refresh_token_options?: { lifetime?: string };
    custom_claims?: Array<unknown>;
    group_filter_regex?: string;
    allow_pkce_without_client_secret?: boolean;
    hybrid_and_implicit_options?: unknown;
    client_id: string;
    sso_endpoint: string;
    idp_entity_id: string;
    public_key: string;
    setup_complete: boolean;
    created_at: string;
    updated_at: string;
  };
  created_at: string;
  updated_at: string;
};

/** The input of the method `deleteZoneApplication`. */
export type DeleteZoneApplicationInput = { zone_id: string; app_id: string };

/** What the method `deleteZoneApplication` returns. */
export type DeleteZoneApplicationOutput = { id: string };

/** The input of the method `replaceZoneApplicationSettings`. */
export type ReplaceZoneApplicationSettingsInput = {
  zone_id: string;
  app_id: string;
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
};

/** What the method `replaceZoneApplicationSettings` returns. */
export type ReplaceZoneApplicationSettingsOutput = {
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
};

/** The input of the method `updateZoneApplicationSettings`. */
export type UpdateZoneApplicationSettingsInput = {
  zone_id: string;
  app_id: string;
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
};

/** What the method `updateZoneApplicationSettings` returns. */
export type UpdateZoneApplicationSettingsOutput = {
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
};

/** The input of the method `revokeZoneApplicationTokens`. */
export type RevokeZoneApplicationTokensInput = {
  zone_id: string;
  app_id: string;
};

/** What the method `revokeZoneApplicationTokens` returns. */
export type RevokeZoneApplicationTokensOutput = unknown | null;

/** The input of the method `checkZoneApplicationPolicies`. */
export type CheckZoneApplicationPoliciesInput = {
  zone_id: string;
  app_id: string;
  user_id: string;
};

/** What the method `checkZoneApplicationPolicies` returns. */
export type CheckZoneApplicationPoliciesOutput = {
  app_state: unknown;
  user_identity: unknown;
};

/** The input of the method `createPolicy`. */
export type CreatePolicyInput = {
  account_id: string;
  name?: string;
  decision: policy.PolicyDecision;
  include: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  exclude?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  require?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh?: {
      usernames?: Array<string>;
      allow_email_alias?: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  isolation_required?: boolean;
  mfa_config?: {
    allowed_authenticators?: Array<string>;
    mfa_disabled?: boolean;
    session_duration?: string;
  };
  policy_resolution_account_id?: string;
};

/** What the method `createPolicy` returns. */
export type CreatePolicyOutput = {
  id: string;
  name?: string;
  decision: policy.PolicyDecision;
  include: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  exclude: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  require: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh: {
      usernames?: Array<string>;
      allow_email_alias: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  reusable: boolean;
  app_count: number;
  uid: string;
  created_at: string;
  updated_at: string;
};

/** The input of the method `getPolicy`. */
export type GetPolicyInput = { account_id: string; policy_id: string };

/** What the method `getPolicy` returns. */
export type GetPolicyOutput = {
  id: string;
  name?: string;
  decision: policy.PolicyDecision;
  include: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  exclude: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  require: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh: {
      usernames?: Array<string>;
      allow_email_alias: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  reusable: boolean;
  app_count: number;
  app_id?: string;
  uid: string;
  created_at: string;
  updated_at: string;
};

/** The input of the method `listPolicies`. */
export type ListPoliciesInput = {
  account_id: string;
  page?: number;
  per_page?: number;
};

/** What the method `listPolicies` returns. */
export type ListPoliciesOutput = {
  result: Array<{
    id: string;
    name?: string;
    decision: policy.PolicyDecision;
    include: Array<{
      group?: { id?: string };
      any_valid_service_token?: {};
      auth_context?: {
        id?: string;
        ac_id?: string;
        identity_provider_id?: string;
      };
      auth_method?: { auth_method?: string };
      azureAD?: { id?: string; identity_provider_id?: string };
      certificate?: {};
      common_name?: { common_name?: string };
      geo?: { country_code?: string };
      device_posture?: { integration_uid?: string; account_id?: string };
      email_domain?: { domain?: string };
      email_list?: { id?: string };
      email?: { email?: string };
      everyone?: {};
      external_evaluation?: { evaluate_url?: string; keys_url?: string };
      "github-organization"?: {
        name?: string;
        team?: string;
        identity_provider_id?: string;
      };
      gsuite?: { email?: string; identity_provider_id?: string };
      login_method?: { id?: string };
      ip_list?: { id?: string };
      ip?: { ip?: string };
      okta?: { name?: string; identity_provider_id?: string };
      saml?: {
        attribute_name?: string;
        attribute_value?: string;
        identity_provider_id?: string;
      };
      oidc?: {
        claim_name?: string;
        claim_value?: string;
        identity_provider_id?: string;
      };
      service_token?: { token_id?: string };
      service_token_tag?: { key?: string; value?: string };
      linked_app_token?: { app_uid?: string };
      user_risk_score?: { user_risk_score?: Array<string> };
      cloudflare_account_member?: { account_id?: string };
    }>;
    exclude: Array<{
      group?: { id?: string };
      any_valid_service_token?: {};
      auth_context?: {
        id?: string;
        ac_id?: string;
        identity_provider_id?: string;
      };
      auth_method?: { auth_method?: string };
      azureAD?: { id?: string; identity_provider_id?: string };
      certificate?: {};
      common_name?: { common_name?: string };
      geo?: { country_code?: string };
      device_posture?: { integration_uid?: string; account_id?: string };
      email_domain?: { domain?: string };
      email_list?: { id?: string };
      email?: { email?: string };
      everyone?: {};
      external_evaluation?: { evaluate_url?: string; keys_url?: string };
      "github-organization"?: {
        name?: string;
        team?: string;
        identity_provider_id?: string;
      };
      gsuite?: { email?: string; identity_provider_id?: string };
      login_method?: { id?: string };
      ip_list?: { id?: string };
      ip?: { ip?: string };
      okta?: { name?: string; identity_provider_id?: string };
      saml?: {
        attribute_name?: string;
        attribute_value?: string;
        identity_provider_id?: string;
      };
      oidc?: {
        claim_name?: string;
        claim_value?: string;
        identity_provider_id?: string;
      };
      service_token?: { token_id?: string };
      service_token_tag?: { key?: string; value?: string };
      linked_app_token?: { app_uid?: string };
      user_risk_score?: { user_risk_score?: Array<string> };
      cloudflare_account_member?: { account_id?: string };
    }>;
    require: Array<{
      group?: { id?: string };
      any_valid_service_token?: {};
      auth_context?: {
        id?: string;
        ac_id?: string;
        identity_provider_id?: string;
      };
      auth_method?: { auth_method?: string };
      azureAD?: { id?: string; identity_provider_id?: string };
      certificate?: {};
      common_name?: { common_name?: string };
      geo?: { country_code?: string };
      device_posture?: { integration_uid?: string; account_id?: string };
      email_domain?: { domain?: string };
      email_list?: { id?: string };
      email?: { email?: string };
      everyone?: {};
      external_evaluation?: { evaluate_url?: string; keys_url?: string };
      "github-organization"?: {
        name?: string;
        team?: string;
        identity_provider_id?: string;
      };
      gsuite?: { email?: string; identity_provider_id?: string };
      login_method?: { id?: string };
      ip_list?: { id?: string };
      ip?: { ip?: string };
      okta?: { name?: string; identity_provider_id?: string };
      saml?: {
        attribute_name?: string;
        attribute_value?: string;
        identity_provider_id?: string;
      };
      oidc?: {
        claim_name?: string;
        claim_value?: string;
        identity_provider_id?: string;
      };
      service_token?: { token_id?: string };
      service_token_tag?: { key?: string; value?: string };
      linked_app_token?: { app_uid?: string };
      user_risk_score?: { user_risk_score?: Array<string> };
      cloudflare_account_member?: { account_id?: string };
    }>;
    session_duration?: string;
    purpose_justification_required?: boolean;
    purpose_justification_prompt?: string;
    approval_required?: boolean;
    approval_groups?: Array<{
      approvals_needed?: number;
      email_addresses?: Array<string>;
      email_list_uuid?: string;
    }>;
    connection_rules?: {
      ssh: {
        usernames?: Array<string>;
        allow_email_alias: boolean;
        capabilities?: {
          shell?: boolean;
          exec?: boolean;
          sftp?: boolean;
          local_port_forwarding?: boolean;
        };
      };
      rdp?: {
        allowed_clipboard_local_to_remote_formats?: Array<string>;
        allowed_clipboard_remote_to_local_formats?: Array<string>;
      };
    };
    reusable: boolean;
    app_count: number;
    uid: string;
    created_at: string;
    updated_at: string;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
  };
};

/** The input of the method `updatePolicy`. */
export type UpdatePolicyInput = {
  account_id: string;
  policy_id: string;
  name?: string;
  decision: policy.PolicyDecision;
  include: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  exclude?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  require?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh?: {
      usernames?: Array<string>;
      allow_email_alias?: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  isolation_required?: boolean;
  mfa_config?: {
    allowed_authenticators?: Array<string>;
    mfa_disabled?: boolean;
    session_duration?: string;
  };
  policy_resolution_account_id?: string;
};

/** What the method `updatePolicy` returns. */
export type UpdatePolicyOutput = {
  id: string;
  name?: string;
  decision: policy.PolicyDecision;
  include: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  exclude: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  require: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh: {
      usernames?: Array<string>;
      allow_email_alias: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  reusable: boolean;
  app_count: number;
  uid: string;
  created_at: string;
  updated_at: string;
};

/** The input of the method `deletePolicy`. */
export type DeletePolicyInput = { account_id: string; policy_id: string };

/** What the method `deletePolicy` returns. */
export type DeletePolicyOutput = { id: string };

/** The input of the method `getPolicyUsage`. */
export type GetPolicyUsageInput = {
  account_id: string;
  policy_id: string;
  page?: number;
  per_page?: number;
};

/** What the method `getPolicyUsage` returns. */
export type GetPolicyUsageOutput = {
  result: {
    apps: Array<{ id: string; name: string }>;
    cross_account: Array<{ account_tag: string; app_count: number }>;
  };
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
  };
};

/**
 * A client of Cloudflare Access. Each method makes one call, as `call` from the
 * package's `transport` module does, and returns the `result` of
 * Cloudflare's answer, or `{ result, result_info }` when the answer has
 * the cursor of a list's pages. A failed call throws its own
 * `CloudflareError`, of the class of the kind of the call's blueprint
 * error that it matched, such as `CloudflareNotFoundError`, or a
 * `CloudflareNetworkError` when no answer arrived. The error has the
 * blueprint error, which `matchError` reads, and the details of the call,
 * which `errorMetadata` reads. A call that its signal stops throws a
 * `CloudflareCancelledError`, and one whose token function throws throws
 * that function's error as it is.
 */
export class Access extends CloudflareClient {
  /** `POST /accounts/{account_id}/access/apps/{app_id}/ca` */
  readonly createApplicationCa = method<
    CreateApplicationCaInput,
    CreateApplicationCaOutput,
    Errors<"createApplicationCa">
  >(
    this,
    "POST /accounts/{account_id}/access/apps/{app_id}/ca",
    errors.createApplicationCa,
    (input) => ({
      path: { account_id: input.account_id, app_id: input.app_id },
    }),
  );

  /** `GET /accounts/{account_id}/access/apps/{app_id}/ca` */
  readonly getApplicationCa = method<
    GetApplicationCaInput,
    GetApplicationCaOutput,
    Errors<"getApplicationCa">
  >(
    this,
    "GET /accounts/{account_id}/access/apps/{app_id}/ca",
    errors.getApplicationCa,
    (input) => ({
      path: { account_id: input.account_id, app_id: input.app_id },
    }),
  );

  /** `DELETE /accounts/{account_id}/access/apps/{app_id}/ca` */
  readonly deleteApplicationCa = method<
    DeleteApplicationCaInput,
    DeleteApplicationCaOutput,
    Errors<"deleteApplicationCa">
  >(
    this,
    "DELETE /accounts/{account_id}/access/apps/{app_id}/ca",
    errors.deleteApplicationCa,
    (input) => ({
      path: { account_id: input.account_id, app_id: input.app_id },
    }),
  );

  /** `GET /accounts/{account_id}/access/apps/ca` */
  readonly listApplicationCas = pagedMethod<
    ListApplicationCasInput,
    ListApplicationCasOutput,
    Errors<"listApplicationCas">
  >(
    this,
    "GET /accounts/{account_id}/access/apps/ca",
    errors.listApplicationCas,
    (input) => ({
      path: { account_id: input.account_id },
      query: { page: input.page, per_page: input.per_page },
    }),
  );

  /** `POST /zones/{zone_id}/access/apps/{app_id}/ca` */
  readonly createZoneApplicationCa = method<
    CreateZoneApplicationCaInput,
    CreateZoneApplicationCaOutput,
    Errors<"createZoneApplicationCa">
  >(
    this,
    "POST /zones/{zone_id}/access/apps/{app_id}/ca",
    errors.createZoneApplicationCa,
    (input) => ({ path: { zone_id: input.zone_id, app_id: input.app_id } }),
  );

  /** `GET /zones/{zone_id}/access/apps/{app_id}/ca` */
  readonly getZoneApplicationCa = method<
    GetZoneApplicationCaInput,
    GetZoneApplicationCaOutput,
    Errors<"getZoneApplicationCa">
  >(
    this,
    "GET /zones/{zone_id}/access/apps/{app_id}/ca",
    errors.getZoneApplicationCa,
    (input) => ({ path: { zone_id: input.zone_id, app_id: input.app_id } }),
  );

  /** `DELETE /zones/{zone_id}/access/apps/{app_id}/ca` */
  readonly deleteZoneApplicationCa = method<
    DeleteZoneApplicationCaInput,
    DeleteZoneApplicationCaOutput,
    Errors<"deleteZoneApplicationCa">
  >(
    this,
    "DELETE /zones/{zone_id}/access/apps/{app_id}/ca",
    errors.deleteZoneApplicationCa,
    (input) => ({ path: { zone_id: input.zone_id, app_id: input.app_id } }),
  );

  /** `GET /zones/{zone_id}/access/apps/ca` */
  readonly listZoneApplicationCas = pagedMethod<
    ListZoneApplicationCasInput,
    ListZoneApplicationCasOutput,
    Errors<"listZoneApplicationCas">
  >(
    this,
    "GET /zones/{zone_id}/access/apps/ca",
    errors.listZoneApplicationCas,
    (input) => ({
      path: { zone_id: input.zone_id },
      query: { page: input.page, per_page: input.per_page },
    }),
  );

  /** `POST /accounts/{account_id}/access/apps/{app_id}/policies` */
  readonly createApplicationPolicy = method<
    CreateApplicationPolicyInput,
    CreateApplicationPolicyOutput,
    Errors<"createApplicationPolicy">
  >(
    this,
    "POST /accounts/{account_id}/access/apps/{app_id}/policies",
    errors.createApplicationPolicy,
    (input) => ({
      path: { account_id: input.account_id, app_id: input.app_id },
      body: {
        precedence: input.precedence,
        name: input.name,
        decision: input.decision,
        include: input.include,
        exclude: input.exclude,
        require: input.require,
        session_duration: input.session_duration,
        purpose_justification_required: input.purpose_justification_required,
        purpose_justification_prompt: input.purpose_justification_prompt,
        approval_required: input.approval_required,
        approval_groups: input.approval_groups,
        connection_rules: input.connection_rules,
        isolation_required: input.isolation_required,
        mfa_config: input.mfa_config,
        policy_resolution_account_id: input.policy_resolution_account_id,
      },
    }),
  );

  /** `GET /accounts/{account_id}/access/apps/{app_id}/policies/{policy_id}` */
  readonly getApplicationPolicy = method<
    GetApplicationPolicyInput,
    GetApplicationPolicyOutput,
    Errors<"getApplicationPolicy">
  >(
    this,
    "GET /accounts/{account_id}/access/apps/{app_id}/policies/{policy_id}",
    errors.getApplicationPolicy,
    (input) => ({
      path: {
        account_id: input.account_id,
        app_id: input.app_id,
        policy_id: input.policy_id,
      },
    }),
  );

  /** `GET /accounts/{account_id}/access/apps/{app_id}/policies` */
  readonly listApplicationPolicies = pagedMethod<
    ListApplicationPoliciesInput,
    ListApplicationPoliciesOutput,
    Errors<"listApplicationPolicies">
  >(
    this,
    "GET /accounts/{account_id}/access/apps/{app_id}/policies",
    errors.listApplicationPolicies,
    (input) => ({
      path: { account_id: input.account_id, app_id: input.app_id },
      query: { page: input.page, per_page: input.per_page },
    }),
  );

  /** `PUT /accounts/{account_id}/access/apps/{app_id}/policies/{policy_id}` */
  readonly updateApplicationPolicy = method<
    UpdateApplicationPolicyInput,
    UpdateApplicationPolicyOutput,
    Errors<"updateApplicationPolicy">
  >(
    this,
    "PUT /accounts/{account_id}/access/apps/{app_id}/policies/{policy_id}",
    errors.updateApplicationPolicy,
    (input) => ({
      path: {
        account_id: input.account_id,
        app_id: input.app_id,
        policy_id: input.policy_id,
      },
      body: {
        precedence: input.precedence,
        name: input.name,
        decision: input.decision,
        include: input.include,
        exclude: input.exclude,
        require: input.require,
        session_duration: input.session_duration,
        purpose_justification_required: input.purpose_justification_required,
        purpose_justification_prompt: input.purpose_justification_prompt,
        approval_required: input.approval_required,
        approval_groups: input.approval_groups,
        connection_rules: input.connection_rules,
        isolation_required: input.isolation_required,
        mfa_config: input.mfa_config,
        policy_resolution_account_id: input.policy_resolution_account_id,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/access/apps/{app_id}/policies/{policy_id}` */
  readonly deleteApplicationPolicy = method<
    DeleteApplicationPolicyInput,
    DeleteApplicationPolicyOutput,
    Errors<"deleteApplicationPolicy">
  >(
    this,
    "DELETE /accounts/{account_id}/access/apps/{app_id}/policies/{policy_id}",
    errors.deleteApplicationPolicy,
    (input) => ({
      path: {
        account_id: input.account_id,
        app_id: input.app_id,
        policy_id: input.policy_id,
      },
    }),
  );

  /** `POST /zones/{zone_id}/access/apps/{app_id}/policies` */
  readonly createZoneApplicationPolicy = method<
    CreateZoneApplicationPolicyInput,
    CreateZoneApplicationPolicyOutput,
    Errors<"createZoneApplicationPolicy">
  >(
    this,
    "POST /zones/{zone_id}/access/apps/{app_id}/policies",
    errors.createZoneApplicationPolicy,
    (input) => ({
      path: { zone_id: input.zone_id, app_id: input.app_id },
      body: {
        precedence: input.precedence,
        name: input.name,
        decision: input.decision,
        include: input.include,
        exclude: input.exclude,
        require: input.require,
        session_duration: input.session_duration,
        purpose_justification_required: input.purpose_justification_required,
        purpose_justification_prompt: input.purpose_justification_prompt,
        approval_required: input.approval_required,
        approval_groups: input.approval_groups,
        connection_rules: input.connection_rules,
        isolation_required: input.isolation_required,
        mfa_config: input.mfa_config,
        policy_resolution_account_id: input.policy_resolution_account_id,
      },
    }),
  );

  /** `GET /zones/{zone_id}/access/apps/{app_id}/policies/{policy_id}` */
  readonly getZoneApplicationPolicy = method<
    GetZoneApplicationPolicyInput,
    GetZoneApplicationPolicyOutput,
    Errors<"getZoneApplicationPolicy">
  >(
    this,
    "GET /zones/{zone_id}/access/apps/{app_id}/policies/{policy_id}",
    errors.getZoneApplicationPolicy,
    (input) => ({
      path: {
        zone_id: input.zone_id,
        app_id: input.app_id,
        policy_id: input.policy_id,
      },
    }),
  );

  /** `GET /zones/{zone_id}/access/apps/{app_id}/policies` */
  readonly listZoneApplicationPolicies = pagedMethod<
    ListZoneApplicationPoliciesInput,
    ListZoneApplicationPoliciesOutput,
    Errors<"listZoneApplicationPolicies">
  >(
    this,
    "GET /zones/{zone_id}/access/apps/{app_id}/policies",
    errors.listZoneApplicationPolicies,
    (input) => ({
      path: { zone_id: input.zone_id, app_id: input.app_id },
      query: { page: input.page, per_page: input.per_page },
    }),
  );

  /** `PUT /zones/{zone_id}/access/apps/{app_id}/policies/{policy_id}` */
  readonly updateZoneApplicationPolicy = method<
    UpdateZoneApplicationPolicyInput,
    UpdateZoneApplicationPolicyOutput,
    Errors<"updateZoneApplicationPolicy">
  >(
    this,
    "PUT /zones/{zone_id}/access/apps/{app_id}/policies/{policy_id}",
    errors.updateZoneApplicationPolicy,
    (input) => ({
      path: {
        zone_id: input.zone_id,
        app_id: input.app_id,
        policy_id: input.policy_id,
      },
      body: {
        precedence: input.precedence,
        name: input.name,
        decision: input.decision,
        include: input.include,
        exclude: input.exclude,
        require: input.require,
        session_duration: input.session_duration,
        purpose_justification_required: input.purpose_justification_required,
        purpose_justification_prompt: input.purpose_justification_prompt,
        approval_required: input.approval_required,
        approval_groups: input.approval_groups,
        connection_rules: input.connection_rules,
        isolation_required: input.isolation_required,
        mfa_config: input.mfa_config,
        policy_resolution_account_id: input.policy_resolution_account_id,
      },
    }),
  );

  /** `DELETE /zones/{zone_id}/access/apps/{app_id}/policies/{policy_id}` */
  readonly deleteZoneApplicationPolicy = method<
    DeleteZoneApplicationPolicyInput,
    DeleteZoneApplicationPolicyOutput,
    Errors<"deleteZoneApplicationPolicy">
  >(
    this,
    "DELETE /zones/{zone_id}/access/apps/{app_id}/policies/{policy_id}",
    errors.deleteZoneApplicationPolicy,
    (input) => ({
      path: {
        zone_id: input.zone_id,
        app_id: input.app_id,
        policy_id: input.policy_id,
      },
    }),
  );

  /** `PUT /accounts/{account_id}/access/apps/{app_id}/policies/{policy_id}/make_reusable` */
  readonly makeApplicationPolicyReusable = method<
    MakeApplicationPolicyReusableInput,
    MakeApplicationPolicyReusableOutput,
    Errors<"makeApplicationPolicyReusable">
  >(
    this,
    "PUT /accounts/{account_id}/access/apps/{app_id}/policies/{policy_id}/make_reusable",
    errors.makeApplicationPolicyReusable,
    (input) => ({
      path: {
        account_id: input.account_id,
        app_id: input.app_id,
        policy_id: input.policy_id,
      },
    }),
  );

  /** `POST /accounts/{account_id}/access/apps` */
  readonly createApplication = method<
    CreateApplicationInput,
    CreateApplicationOutput,
    Errors<"createApplication">
  >(
    this,
    "POST /accounts/{account_id}/access/apps",
    errors.createApplication,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        name: input.name,
        type: input.type,
        domain: input.domain,
        destinations: input.destinations,
        self_hosted_domains: input.self_hosted_domains,
        policies: input.policies,
        session_duration: input.session_duration,
        allowed_idps: input.allowed_idps,
        auto_redirect_to_identity: input.auto_redirect_to_identity,
        tags: input.tags,
        app_launcher_visible: input.app_launcher_visible,
        logo_url: input.logo_url,
        custom_deny_message: input.custom_deny_message,
        custom_deny_url: input.custom_deny_url,
        custom_non_identity_deny_url: input.custom_non_identity_deny_url,
        custom_pages: input.custom_pages,
        cors_headers: input.cors_headers,
        options_preflight_bypass: input.options_preflight_bypass,
        service_auth_401_redirect: input.service_auth_401_redirect,
        read_service_tokens_from_header: input.read_service_tokens_from_header,
        enable_binding_cookie: input.enable_binding_cookie,
        http_only_cookie_attribute: input.http_only_cookie_attribute,
        same_site_cookie_attribute: input.same_site_cookie_attribute,
        path_cookie_attribute: input.path_cookie_attribute,
        eager_redirect_cookie_setting: input.eager_redirect_cookie_setting,
        allow_iframe: input.allow_iframe,
        skip_interstitial: input.skip_interstitial,
        oauth_configuration: input.oauth_configuration,
        target_criteria: input.target_criteria,
        saas_app: input.saas_app,
        scim_config: input.scim_config,
        mfa_config: input.mfa_config,
        allow_authenticate_via_warp: input.allow_authenticate_via_warp,
        assertion_alg: input.assertion_alg,
        use_clientless_isolation_app_launcher_url:
          input.use_clientless_isolation_app_launcher_url,
      },
    }),
  );

  /** `GET /accounts/{account_id}/access/apps/{app_id}` */
  readonly getApplication = method<
    GetApplicationInput,
    GetApplicationOutput,
    Errors<"getApplication">
  >(
    this,
    "GET /accounts/{account_id}/access/apps/{app_id}",
    errors.getApplication,
    (input) => ({
      path: { account_id: input.account_id, app_id: input.app_id },
    }),
  );

  /** `GET /accounts/{account_id}/access/apps` */
  readonly listApplications = pagedMethod<
    ListApplicationsInput,
    ListApplicationsOutput,
    Errors<"listApplications">
  >(
    this,
    "GET /accounts/{account_id}/access/apps",
    errors.listApplications,
    (input) => ({
      path: { account_id: input.account_id },
      query: {
        name: input.name,
        domain: input.domain,
        aud: input.aud,
        search: input.search,
        exact: input.exact,
        target_attributes: input.target_attributes,
        page: input.page,
        per_page: input.per_page,
      },
    }),
  );

  /** `PUT /accounts/{account_id}/access/apps/{app_id}` */
  readonly updateApplication = method<
    UpdateApplicationInput,
    UpdateApplicationOutput,
    Errors<"updateApplication">
  >(
    this,
    "PUT /accounts/{account_id}/access/apps/{app_id}",
    errors.updateApplication,
    (input) => ({
      path: { account_id: input.account_id, app_id: input.app_id },
      body: {
        name: input.name,
        type: input.type,
        domain: input.domain,
        destinations: input.destinations,
        self_hosted_domains: input.self_hosted_domains,
        policies: input.policies,
        session_duration: input.session_duration,
        allowed_idps: input.allowed_idps,
        auto_redirect_to_identity: input.auto_redirect_to_identity,
        tags: input.tags,
        app_launcher_visible: input.app_launcher_visible,
        logo_url: input.logo_url,
        custom_deny_message: input.custom_deny_message,
        custom_deny_url: input.custom_deny_url,
        custom_non_identity_deny_url: input.custom_non_identity_deny_url,
        custom_pages: input.custom_pages,
        cors_headers: input.cors_headers,
        options_preflight_bypass: input.options_preflight_bypass,
        service_auth_401_redirect: input.service_auth_401_redirect,
        read_service_tokens_from_header: input.read_service_tokens_from_header,
        enable_binding_cookie: input.enable_binding_cookie,
        http_only_cookie_attribute: input.http_only_cookie_attribute,
        same_site_cookie_attribute: input.same_site_cookie_attribute,
        path_cookie_attribute: input.path_cookie_attribute,
        eager_redirect_cookie_setting: input.eager_redirect_cookie_setting,
        allow_iframe: input.allow_iframe,
        skip_interstitial: input.skip_interstitial,
        oauth_configuration: input.oauth_configuration,
        target_criteria: input.target_criteria,
        saas_app: input.saas_app,
        scim_config: input.scim_config,
        mfa_config: input.mfa_config,
        allow_authenticate_via_warp: input.allow_authenticate_via_warp,
        assertion_alg: input.assertion_alg,
        use_clientless_isolation_app_launcher_url:
          input.use_clientless_isolation_app_launcher_url,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/access/apps/{app_id}` */
  readonly deleteApplication = method<
    DeleteApplicationInput,
    DeleteApplicationOutput,
    Errors<"deleteApplication">
  >(
    this,
    "DELETE /accounts/{account_id}/access/apps/{app_id}",
    errors.deleteApplication,
    (input) => ({
      path: { account_id: input.account_id, app_id: input.app_id },
    }),
  );

  /** `PUT /accounts/{account_id}/access/apps/{app_id}/settings` */
  readonly replaceApplicationSettings = method<
    ReplaceApplicationSettingsInput,
    ReplaceApplicationSettingsOutput,
    Errors<"replaceApplicationSettings">
  >(
    this,
    "PUT /accounts/{account_id}/access/apps/{app_id}/settings",
    errors.replaceApplicationSettings,
    (input) => ({
      path: { account_id: input.account_id, app_id: input.app_id },
      body: {
        allow_iframe: input.allow_iframe,
        skip_interstitial: input.skip_interstitial,
      },
    }),
  );

  /** `PATCH /accounts/{account_id}/access/apps/{app_id}/settings` */
  readonly updateApplicationSettings = method<
    UpdateApplicationSettingsInput,
    UpdateApplicationSettingsOutput,
    Errors<"updateApplicationSettings">
  >(
    this,
    "PATCH /accounts/{account_id}/access/apps/{app_id}/settings",
    errors.updateApplicationSettings,
    (input) => ({
      path: { account_id: input.account_id, app_id: input.app_id },
      body: {
        allow_iframe: input.allow_iframe,
        skip_interstitial: input.skip_interstitial,
      },
    }),
  );

  /** `POST /accounts/{account_id}/access/apps/{app_id}/revoke_tokens` */
  readonly revokeApplicationTokens = method<
    RevokeApplicationTokensInput,
    RevokeApplicationTokensOutput,
    Errors<"revokeApplicationTokens">
  >(
    this,
    "POST /accounts/{account_id}/access/apps/{app_id}/revoke_tokens",
    errors.revokeApplicationTokens,
    (input) => ({
      path: { account_id: input.account_id, app_id: input.app_id },
    }),
  );

  /** `GET /accounts/{account_id}/access/apps/{app_id}/user_policy_checks` */
  readonly checkApplicationPolicies = method<
    CheckApplicationPoliciesInput,
    CheckApplicationPoliciesOutput,
    Errors<"checkApplicationPolicies">
  >(
    this,
    "GET /accounts/{account_id}/access/apps/{app_id}/user_policy_checks",
    errors.checkApplicationPolicies,
    (input) => ({
      path: { account_id: input.account_id, app_id: input.app_id },
      query: { user_id: input.user_id },
    }),
  );

  /** `POST /zones/{zone_id}/access/apps` */
  readonly createZoneApplication = method<
    CreateZoneApplicationInput,
    CreateZoneApplicationOutput,
    Errors<"createZoneApplication">
  >(
    this,
    "POST /zones/{zone_id}/access/apps",
    errors.createZoneApplication,
    (input) => ({
      path: { zone_id: input.zone_id },
      body: {
        name: input.name,
        type: input.type,
        domain: input.domain,
        destinations: input.destinations,
        self_hosted_domains: input.self_hosted_domains,
        policies: input.policies,
        session_duration: input.session_duration,
        allowed_idps: input.allowed_idps,
        auto_redirect_to_identity: input.auto_redirect_to_identity,
        tags: input.tags,
        app_launcher_visible: input.app_launcher_visible,
        logo_url: input.logo_url,
        custom_deny_message: input.custom_deny_message,
        custom_deny_url: input.custom_deny_url,
        custom_non_identity_deny_url: input.custom_non_identity_deny_url,
        custom_pages: input.custom_pages,
        cors_headers: input.cors_headers,
        options_preflight_bypass: input.options_preflight_bypass,
        service_auth_401_redirect: input.service_auth_401_redirect,
        read_service_tokens_from_header: input.read_service_tokens_from_header,
        enable_binding_cookie: input.enable_binding_cookie,
        http_only_cookie_attribute: input.http_only_cookie_attribute,
        same_site_cookie_attribute: input.same_site_cookie_attribute,
        path_cookie_attribute: input.path_cookie_attribute,
        eager_redirect_cookie_setting: input.eager_redirect_cookie_setting,
        allow_iframe: input.allow_iframe,
        skip_interstitial: input.skip_interstitial,
        oauth_configuration: input.oauth_configuration,
        target_criteria: input.target_criteria,
        saas_app: input.saas_app,
        scim_config: input.scim_config,
        mfa_config: input.mfa_config,
        allow_authenticate_via_warp: input.allow_authenticate_via_warp,
        assertion_alg: input.assertion_alg,
        use_clientless_isolation_app_launcher_url:
          input.use_clientless_isolation_app_launcher_url,
      },
    }),
  );

  /** `GET /zones/{zone_id}/access/apps/{app_id}` */
  readonly getZoneApplication = method<
    GetZoneApplicationInput,
    GetZoneApplicationOutput,
    Errors<"getZoneApplication">
  >(
    this,
    "GET /zones/{zone_id}/access/apps/{app_id}",
    errors.getZoneApplication,
    (input) => ({ path: { zone_id: input.zone_id, app_id: input.app_id } }),
  );

  /** `GET /zones/{zone_id}/access/apps` */
  readonly listZoneApplications = pagedMethod<
    ListZoneApplicationsInput,
    ListZoneApplicationsOutput,
    Errors<"listZoneApplications">
  >(
    this,
    "GET /zones/{zone_id}/access/apps",
    errors.listZoneApplications,
    (input) => ({
      path: { zone_id: input.zone_id },
      query: {
        name: input.name,
        domain: input.domain,
        aud: input.aud,
        search: input.search,
        exact: input.exact,
        page: input.page,
        per_page: input.per_page,
      },
    }),
  );

  /** `PUT /zones/{zone_id}/access/apps/{app_id}` */
  readonly updateZoneApplication = method<
    UpdateZoneApplicationInput,
    UpdateZoneApplicationOutput,
    Errors<"updateZoneApplication">
  >(
    this,
    "PUT /zones/{zone_id}/access/apps/{app_id}",
    errors.updateZoneApplication,
    (input) => ({
      path: { zone_id: input.zone_id, app_id: input.app_id },
      body: {
        name: input.name,
        type: input.type,
        domain: input.domain,
        destinations: input.destinations,
        self_hosted_domains: input.self_hosted_domains,
        policies: input.policies,
        session_duration: input.session_duration,
        allowed_idps: input.allowed_idps,
        auto_redirect_to_identity: input.auto_redirect_to_identity,
        tags: input.tags,
        app_launcher_visible: input.app_launcher_visible,
        logo_url: input.logo_url,
        custom_deny_message: input.custom_deny_message,
        custom_deny_url: input.custom_deny_url,
        custom_non_identity_deny_url: input.custom_non_identity_deny_url,
        custom_pages: input.custom_pages,
        cors_headers: input.cors_headers,
        options_preflight_bypass: input.options_preflight_bypass,
        service_auth_401_redirect: input.service_auth_401_redirect,
        read_service_tokens_from_header: input.read_service_tokens_from_header,
        enable_binding_cookie: input.enable_binding_cookie,
        http_only_cookie_attribute: input.http_only_cookie_attribute,
        same_site_cookie_attribute: input.same_site_cookie_attribute,
        path_cookie_attribute: input.path_cookie_attribute,
        eager_redirect_cookie_setting: input.eager_redirect_cookie_setting,
        allow_iframe: input.allow_iframe,
        skip_interstitial: input.skip_interstitial,
        oauth_configuration: input.oauth_configuration,
        target_criteria: input.target_criteria,
        saas_app: input.saas_app,
        scim_config: input.scim_config,
        mfa_config: input.mfa_config,
        allow_authenticate_via_warp: input.allow_authenticate_via_warp,
        assertion_alg: input.assertion_alg,
        use_clientless_isolation_app_launcher_url:
          input.use_clientless_isolation_app_launcher_url,
      },
    }),
  );

  /** `DELETE /zones/{zone_id}/access/apps/{app_id}` */
  readonly deleteZoneApplication = method<
    DeleteZoneApplicationInput,
    DeleteZoneApplicationOutput,
    Errors<"deleteZoneApplication">
  >(
    this,
    "DELETE /zones/{zone_id}/access/apps/{app_id}",
    errors.deleteZoneApplication,
    (input) => ({ path: { zone_id: input.zone_id, app_id: input.app_id } }),
  );

  /** `PUT /zones/{zone_id}/access/apps/{app_id}/settings` */
  readonly replaceZoneApplicationSettings = method<
    ReplaceZoneApplicationSettingsInput,
    ReplaceZoneApplicationSettingsOutput,
    Errors<"replaceZoneApplicationSettings">
  >(
    this,
    "PUT /zones/{zone_id}/access/apps/{app_id}/settings",
    errors.replaceZoneApplicationSettings,
    (input) => ({
      path: { zone_id: input.zone_id, app_id: input.app_id },
      body: {
        allow_iframe: input.allow_iframe,
        skip_interstitial: input.skip_interstitial,
      },
    }),
  );

  /** `PATCH /zones/{zone_id}/access/apps/{app_id}/settings` */
  readonly updateZoneApplicationSettings = method<
    UpdateZoneApplicationSettingsInput,
    UpdateZoneApplicationSettingsOutput,
    Errors<"updateZoneApplicationSettings">
  >(
    this,
    "PATCH /zones/{zone_id}/access/apps/{app_id}/settings",
    errors.updateZoneApplicationSettings,
    (input) => ({
      path: { zone_id: input.zone_id, app_id: input.app_id },
      body: {
        allow_iframe: input.allow_iframe,
        skip_interstitial: input.skip_interstitial,
      },
    }),
  );

  /** `POST /zones/{zone_id}/access/apps/{app_id}/revoke_tokens` */
  readonly revokeZoneApplicationTokens = method<
    RevokeZoneApplicationTokensInput,
    RevokeZoneApplicationTokensOutput,
    Errors<"revokeZoneApplicationTokens">
  >(
    this,
    "POST /zones/{zone_id}/access/apps/{app_id}/revoke_tokens",
    errors.revokeZoneApplicationTokens,
    (input) => ({ path: { zone_id: input.zone_id, app_id: input.app_id } }),
  );

  /** `GET /zones/{zone_id}/access/apps/{app_id}/user_policy_checks` */
  readonly checkZoneApplicationPolicies = method<
    CheckZoneApplicationPoliciesInput,
    CheckZoneApplicationPoliciesOutput,
    Errors<"checkZoneApplicationPolicies">
  >(
    this,
    "GET /zones/{zone_id}/access/apps/{app_id}/user_policy_checks",
    errors.checkZoneApplicationPolicies,
    (input) => ({
      path: { zone_id: input.zone_id, app_id: input.app_id },
      query: { user_id: input.user_id },
    }),
  );

  /** `POST /accounts/{account_id}/access/policies` */
  readonly createPolicy = method<
    CreatePolicyInput,
    CreatePolicyOutput,
    Errors<"createPolicy">
  >(
    this,
    "POST /accounts/{account_id}/access/policies",
    errors.createPolicy,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        name: input.name,
        decision: input.decision,
        include: input.include,
        exclude: input.exclude,
        require: input.require,
        session_duration: input.session_duration,
        purpose_justification_required: input.purpose_justification_required,
        purpose_justification_prompt: input.purpose_justification_prompt,
        approval_required: input.approval_required,
        approval_groups: input.approval_groups,
        connection_rules: input.connection_rules,
        isolation_required: input.isolation_required,
        mfa_config: input.mfa_config,
        policy_resolution_account_id: input.policy_resolution_account_id,
      },
    }),
  );

  /** `GET /accounts/{account_id}/access/policies/{policy_id}` */
  readonly getPolicy = method<
    GetPolicyInput,
    GetPolicyOutput,
    Errors<"getPolicy">
  >(
    this,
    "GET /accounts/{account_id}/access/policies/{policy_id}",
    errors.getPolicy,
    (input) => ({
      path: { account_id: input.account_id, policy_id: input.policy_id },
    }),
  );

  /** `GET /accounts/{account_id}/access/policies` */
  readonly listPolicies = pagedMethod<
    ListPoliciesInput,
    ListPoliciesOutput,
    Errors<"listPolicies">
  >(
    this,
    "GET /accounts/{account_id}/access/policies",
    errors.listPolicies,
    (input) => ({
      path: { account_id: input.account_id },
      query: { page: input.page, per_page: input.per_page },
    }),
  );

  /** `PUT /accounts/{account_id}/access/policies/{policy_id}` */
  readonly updatePolicy = method<
    UpdatePolicyInput,
    UpdatePolicyOutput,
    Errors<"updatePolicy">
  >(
    this,
    "PUT /accounts/{account_id}/access/policies/{policy_id}",
    errors.updatePolicy,
    (input) => ({
      path: { account_id: input.account_id, policy_id: input.policy_id },
      body: {
        name: input.name,
        decision: input.decision,
        include: input.include,
        exclude: input.exclude,
        require: input.require,
        session_duration: input.session_duration,
        purpose_justification_required: input.purpose_justification_required,
        purpose_justification_prompt: input.purpose_justification_prompt,
        approval_required: input.approval_required,
        approval_groups: input.approval_groups,
        connection_rules: input.connection_rules,
        isolation_required: input.isolation_required,
        mfa_config: input.mfa_config,
        policy_resolution_account_id: input.policy_resolution_account_id,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/access/policies/{policy_id}` */
  readonly deletePolicy = method<
    DeletePolicyInput,
    DeletePolicyOutput,
    Errors<"deletePolicy">
  >(
    this,
    "DELETE /accounts/{account_id}/access/policies/{policy_id}",
    errors.deletePolicy,
    (input) => ({
      path: { account_id: input.account_id, policy_id: input.policy_id },
    }),
  );

  /** `GET /accounts/{account_id}/access/policies/{policy_id}/usage` */
  readonly getPolicyUsage = pagedMethod<
    GetPolicyUsageInput,
    GetPolicyUsageOutput,
    Errors<"getPolicyUsage">
  >(
    this,
    "GET /accounts/{account_id}/access/policies/{policy_id}/usage",
    errors.getPolicyUsage,
    (input) => ({
      path: { account_id: input.account_id, policy_id: input.policy_id },
      query: { page: input.page, per_page: input.per_page },
    }),
  );
}
