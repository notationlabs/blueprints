// Generated from the blueprints of aws/iam by `pok generate`. Do not edit.

import {
  IAMClient,
  AttachRolePolicyCommand,
  DetachRolePolicyCommand,
  ListAttachedRolePoliciesCommand,
  PutRolePolicyCommand,
  GetRolePolicyCommand,
  DeleteRolePolicyCommand,
  ListRolePoliciesCommand,
  CreateRoleCommand,
  GetRoleCommand,
  ListRolesCommand,
  UpdateRoleCommand,
  UpdateRoleDescriptionCommand,
  UpdateAssumeRolePolicyCommand,
  PutRolePermissionsBoundaryCommand,
  DeleteRolePermissionsBoundaryCommand,
  TagRoleCommand,
  UntagRoleCommand,
  ListRoleTagsCommand,
  DeleteRoleCommand,
} from "@aws-sdk/client-iam";
import type { ErrorEntry } from "@notation/blueprints-core";
import {
  AwsClient,
  type AwsClientOptions,
  sdkOptions,
  serviceMethod,
} from "./client.ts";
import type * as role from "./role.ts";

export * from "@notation/blueprints-core";
export {
  AwsError,
  AwsNotFoundError,
  AwsAlreadyExistsError,
  AwsPreconditionError,
  AwsUnavailableError,
  AwsQuotaExceededError,
  AwsInvalidInputError,
  AwsPermissionError,
  AwsNetworkError,
  AwsCancelledError,
  type AwsClientOptions,
  type CallOptions,
  type Credentials,
} from "./client.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  attachRolePolicy: [
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "The specified value for roleName is invalid. It must contain only alphanumeric characters and/or the following: +=,.@_-",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'roleName' failed to satisfy constraint: Member must have length less than or equal to 64",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "NoSuchEntityException",
      status: 404,
      message: "The role with name {RoleName} cannot be found.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message: "ARN {PolicyArn} is not valid.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'policyArn' failed to satisfy constraint: Member must have length greater than or equal to 20",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      message: "Cannot exceed quota for PoliciesPerRole: {quota}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "NoSuchEntityException",
      status: 404,
      message: "Policy {PolicyArn} does not exist or is not attachable.",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "UnmodifiableEntityException",
      status: 400,
      message:
        "Cannot perform the operation on the protected role '{RoleName}' - this role is only modifiable by AWS",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "PolicyNotAttachableException",
      status: 400,
      message: "Cannot attach AWS reserved policy to an IAM role.",
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "NoSuchEntityException", status: 404 },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "InvalidInputException", status: 400 },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  detachRolePolicy: [
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message: "Invalid ARN:  Could not be parsed!",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NoSuchEntityException",
      status: 404,
      message: "Policy {PolicyArn} was not found.",
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      message: "Cannot exceed quota for PoliciesPerRole: {quota}",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "UnmodifiableEntityException",
      status: 400,
      message:
        "Cannot perform the operation on the protected role '{RoleName}' - this role is only modifiable by AWS",
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "NoSuchEntityException", status: 404 },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "InvalidInputException", status: 400 },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  listAttachedRolePolicies: [
    { kind: "not found", code: "NoSuchEntityException", status: 404 },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "InvalidInputException", status: 400 },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  putRolePolicy: [
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'policyName' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'policyName' failed to satisfy constraint: Member must have length less than or equal to 128",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "The specified value for policyName is invalid. It must contain only alphanumeric characters and/or the following: +=,.@_-",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'policyDocument' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      message: "Syntax errors in policy.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      message: "Policy document should not specify a principal.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      message: "Policy statement must contain resources.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      message:
        "Statement IDs (SID) must be alpha-numeric. Check that your input satisfies the regular expression [0-9A-Za-z]*",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "The specified value for policyDocument is invalid. It must contain only printable ASCII characters.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'policyDocument' failed to satisfy constraint: Member must have length less than or equal to 131072",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      message:
        "Maximum policy size of 10240 bytes exceeded for role {RoleName}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "NoSuchEntityException",
      status: 404,
      message: "The role with name {RoleName} cannot be found.",
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "UnmodifiableEntityException",
      status: 400,
      message:
        "Cannot perform the operation on the protected role '{RoleName}' - this role is only modifiable by AWS",
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "NoSuchEntityException", status: 404 },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  getRolePolicy: [
    {
      kind: "not found",
      code: "NoSuchEntityException",
      status: 404,
      message: "The role policy with name {PolicyName} cannot be found.",
    },
    { kind: "not found", code: "NoSuchEntityException", status: 404 },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  deleteRolePolicy: [
    {
      kind: "not found",
      code: "NoSuchEntityException",
      status: 404,
      message: "The role policy with name {PolicyName} cannot be found.",
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      message:
        "Maximum policy size of 10240 bytes exceeded for role {RoleName}",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "UnmodifiableEntityException",
      status: 400,
      message:
        "Cannot perform the operation on the protected role '{RoleName}' - this role is only modifiable by AWS",
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "NoSuchEntityException", status: 404 },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  listRolePolicies: [
    { kind: "not found", code: "NoSuchEntityException", status: 404 },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  createRole: [
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'roleName' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'roleName' failed to satisfy constraint: Member must have length less than or equal to 64",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "The specified value for roleName is invalid. It must contain only alphanumeric characters and/or the following: +=,.@_-",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "The specified value for path is invalid. It must begin and end with / and contain only alphanumeric characters and/or / characters.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "The specified value for path is invalid. It must begin and end with / and must be alphanumeric, including the following common characters: equal (=), comma (,), period (.), at (@), and hyphen (-)",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'path' failed to satisfy constraint: Member must have length less than or equal to 512",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'assumeRolePolicyDocument' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      message: "This policy contains invalid Json",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      message: 'Invalid principal in policy: "{principal_type}":"{principal}"',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      message: "Missing required field Principal",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      message: "Policy has no statements",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "The specified value for assumeRolePolicyDocument is invalid. It must contain only printable ASCII characters.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'assumeRolePolicyDocument' failed to satisfy constraint: Member must have length less than or equal to 131072",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'description' failed to satisfy constraint: Member must have length less than or equal to 1000",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'description' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\u0009\\u000A\\u000D\\u0020-\\u007E\\u00A1-\\u00FF]*",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'maxSessionDuration' failed to satisfy constraint: Member must have value greater than or equal to 3600",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'maxSessionDuration' failed to satisfy constraint: Member must have value less than or equal to 43200",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'maxSigninSessionDuration' failed to satisfy constraint: Member must have value greater than or equal to 3600",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'maxSigninSessionDuration' failed to satisfy constraint: Member must have value less than or equal to 7776000",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message: "Invalid ARN:  Could not be parsed!",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'tags' failed to satisfy constraint: Member must have length less than or equal to 50",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidInputException",
      status: 400,
      message:
        "Duplicate tag keys found. Please note that Tag keys are case insensitive.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'tags.{position}.member.key' failed to satisfy constraint: Member must have length less than or equal to 128",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidInputException",
      status: 400,
      message: "Tag keys beginning with aws: are reserved for system use.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'tags.{position}.member.value' failed to satisfy constraint: Member must have length less than or equal to 256",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      message: "Cannot exceed quota for ACLSizePerRole: {quota}",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      message: "The number of tags has reached the maximum limit.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "NoSuchEntityException",
      status: 404,
      message:
        "Scope ARN: {PermissionsBoundaryArn} does not exist or is not attachable.",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "EntityAlreadyExistsException",
      status: 409,
      message: "Role with name {RoleName} already exists.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidInputException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ConcurrentModificationException", status: 409 },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  getRole: [
    {
      kind: "not found",
      code: "NoSuchEntityException",
      status: 404,
      message: "The role with name {RoleName} cannot be found.",
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  listRoles: [
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  updateRole: [
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'description' failed to satisfy constraint: Member must have length less than or equal to 1000",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'description' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\u0009\\u000A\\u000D\\u0020-\\u007E\\u00A1-\\u00FF]*",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'maxSessionDuration' failed to satisfy constraint: Member must have value greater than or equal to 3600",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'maxSessionDuration' failed to satisfy constraint: Member must have value less than or equal to 43200",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'maxSigninSessionDuration' failed to satisfy constraint: Member must have value greater than or equal to 3600",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'maxSigninSessionDuration' failed to satisfy constraint: Member must have value less than or equal to 7776000",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidInputException",
      status: 400,
      message:
        "MaxSigninSessionDuration and ResetMaxSigninSessionDuration cannot both be specified.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NoSuchEntityException",
      status: 404,
      message: "The role with name {RoleName} cannot be found.",
    },
    {
      kind: "invalid input",
      code: "InvalidInputException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  updateRoleDescription: [
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'description' failed to satisfy constraint: Member must have length less than or equal to 1000",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'description' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\u0009\\u000A\\u000D\\u0020-\\u007E\\u00A1-\\u00FF]*",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NoSuchEntityException",
      status: 404,
      message: "The role with name {RoleName} cannot be found.",
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  updateAssumeRolePolicy: [
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      message: "This policy contains invalid Json",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      message: 'Invalid principal in policy: "{principal_type}":"{principal}"',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      message: "Missing required field Principal",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      message: "Missing required field Action",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      message: "Has prohibited field Resource",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      message: "Could not parse the policy: Statement is empty!",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'policyDocument' failed to satisfy constraint: Member must have length less than or equal to 131072",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      message: "Cannot exceed quota for ACLSizePerRole: {quota}",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      message: "The number of tags has reached the maximum limit.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NoSuchEntityException",
      status: 404,
      message: "The role with name {RoleName} cannot be found.",
    },
    {
      kind: "invalid input",
      code: "MalformedPolicyDocumentException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "UnmodifiableEntityException",
      status: 400,
      message:
        "Cannot perform the operation on the protected role '{RoleName}' - this role is only modifiable by AWS",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  putRolePermissionsBoundary: [
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message: "Invalid ARN:  Could not be parsed!",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'permissionsBoundary' failed to satisfy constraint: Member must have length greater than or equal to 20",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidInputException",
      status: 400,
      message: "ARN {PermissionsBoundaryArn} is not valid.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NoSuchEntityException",
      status: 404,
      message: "The role with name {RoleName} cannot be found.",
    },
    {
      kind: "invalid input",
      code: "NoSuchEntityException",
      status: 404,
      message:
        "Scope ARN: {PermissionsBoundaryArn} does not exist or is not attachable.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidInputException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "UnmodifiableEntityException",
      status: 400,
      message:
        "Cannot perform the operation on the protected role '{RoleName}' - this role is only modifiable by AWS",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "PolicyNotAttachableException",
      status: 400,
      message: "Cannot attach AWS reserved policy to an IAM role.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  deleteRolePermissionsBoundary: [
    {
      kind: "not found",
      code: "NoSuchEntityException",
      status: 404,
      message: "The role with name {RoleName} cannot be found.",
    },
    {
      kind: "refused",
      code: "NoSuchEntityException",
      status: 404,
      message: "Principal {RoleId} does not have scope",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "UnmodifiableEntityException",
      status: 400,
      message:
        "Cannot perform the operation on the protected role '{RoleName}' - this role is only modifiable by AWS",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  tagRole: [
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'tags' failed to satisfy constraint: Member must have length less than or equal to 50",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidInputException",
      status: 400,
      message: "Error occurred while validating input. ",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidInputException",
      status: 400,
      message:
        "Duplicate tag keys found. Please note that Tag keys are case insensitive.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'tags.{position}.member.key' failed to satisfy constraint: Member must have length less than or equal to 128",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidInputException",
      status: 400,
      message: "Tag keys beginning with aws: are reserved for system use.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'tags.{position}.member.value' failed to satisfy constraint: Member must have length less than or equal to 256",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      message: "Cannot exceed quota for ACLSizePerRole: {quota}",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      message: "The number of tags has reached the maximum limit.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NoSuchEntityException",
      status: 404,
      message: "The role with name {RoleName} cannot be found.",
    },
    {
      kind: "invalid input",
      code: "InvalidInputException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ConcurrentModificationException", status: 409 },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  untagRole: [
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'tags.{position}.member.key' failed to satisfy constraint: Member must have length less than or equal to 128",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "1 validation error detected: Value at 'tags.{position}.member.value' failed to satisfy constraint: Member must have length less than or equal to 256",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NoSuchEntityException",
      status: 404,
      message: "The role with name {RoleName} cannot be found.",
    },
    { kind: "retry", code: "ConcurrentModificationException", status: 409 },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  listRoleTags: [
    {
      kind: "not found",
      code: "NoSuchEntityException",
      status: 404,
      message: "The role with name {RoleName} cannot be found.",
    },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
  deleteRole: [
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      message: "Cannot exceed quota for ACLSizePerRole: {quota}",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      message: "The number of tags has reached the maximum limit.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NoSuchEntityException",
      status: 404,
      message: "The role with name {RoleName} cannot be found.",
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 409,
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "DeleteConflictException",
      status: 409,
      message: "Cannot delete entity, must {remedy} first.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "UnmodifiableEntityException",
      status: 400,
      message:
        "Cannot perform the operation on the protected role '{RoleName}' - this role is only modifiable by AWS",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ConcurrentModificationException", status: 409 },
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ServiceFailureException", status: 500 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action. Go to {details_url} for complete details, or call the GetRequestAuthorizationDetails API with the following authorization id: {authorization_id}",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "InvalidClientTokenId",
      status: 403,
      message: "The security token included in the request is invalid.",
    },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `attachRolePolicy`. */
export type AttachRolePolicyInput = { RoleName: string; PolicyArn: string };

/** What the method `attachRolePolicy` returns. */
export type AttachRolePolicyOutput = {};

/** The input of the method `detachRolePolicy`. */
export type DetachRolePolicyInput = { RoleName: string; PolicyArn: string };

/** What the method `detachRolePolicy` returns. */
export type DetachRolePolicyOutput = {};

/** The input of the method `listAttachedRolePolicies`. */
export type ListAttachedRolePoliciesInput = {
  RoleName: string;
  PathPrefix?: string;
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listAttachedRolePolicies` returns. */
export type ListAttachedRolePoliciesOutput = {
  AttachedPolicies: Array<{ PolicyArn: string; PolicyName: string }>;
  IsTruncated: boolean;
  Marker?: string;
};

/** The input of the method `putRolePolicy`. */
export type PutRolePolicyInput = {
  RoleName: string;
  PolicyName: string;
  PolicyDocument: string;
};

/** What the method `putRolePolicy` returns. */
export type PutRolePolicyOutput = {};

/** The input of the method `getRolePolicy`. */
export type GetRolePolicyInput = { RoleName: string; PolicyName: string };

/** What the method `getRolePolicy` returns. */
export type GetRolePolicyOutput = {
  RoleName: string;
  PolicyName: string;
  PolicyDocument: string;
};

/** The input of the method `deleteRolePolicy`. */
export type DeleteRolePolicyInput = { RoleName: string; PolicyName: string };

/** What the method `deleteRolePolicy` returns. */
export type DeleteRolePolicyOutput = {};

/** The input of the method `listRolePolicies`. */
export type ListRolePoliciesInput = {
  RoleName: string;
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listRolePolicies` returns. */
export type ListRolePoliciesOutput = {
  PolicyNames: Array<string>;
  IsTruncated: boolean;
  Marker?: string;
};

/** The input of the method `createRole`. */
export type CreateRoleInput = {
  RoleName: string;
  Path?: string;
  AssumeRolePolicyDocument: string;
  Description?: string;
  MaxSessionDuration?: number;
  MaxSigninSessionDuration?: number;
  PermissionsBoundary?: string;
  Tags?: Array<{ Key: string; Value: string }>;
};

/** What the method `createRole` returns. */
export type CreateRoleOutput = {
  Role: {
    RoleName: string;
    Path: string;
    AssumeRolePolicyDocument: string;
    Arn: string;
    RoleId: string;
    CreateDate: Date;
    MaxSigninSessionDuration?: number;
    PermissionsBoundary?: {
      PermissionsBoundaryArn?: string;
      PermissionsBoundaryType: role.RolePermissionsBoundaryPermissionsBoundaryType;
    };
    Tags?: Array<{ Key?: string; Value?: string }>;
  };
};

/** The input of the method `getRole`. */
export type GetRoleInput = { RoleName: string };

/** What the method `getRole` returns. */
export type GetRoleOutput = {
  Role: {
    RoleName: string;
    Path: string;
    AssumeRolePolicyDocument: string;
    Description?: string;
    MaxSessionDuration: number;
    MaxSigninSessionDuration: number;
    PermissionsBoundary?: {
      PermissionsBoundaryArn?: string;
      PermissionsBoundaryType: role.RolePermissionsBoundaryPermissionsBoundaryType;
    };
    Tags?: Array<{ Key?: string; Value?: string }>;
    Arn: string;
    RoleId: string;
    CreateDate: Date;
    SourceRoleTemplate?: { TemplateArn: string; TemplateMinorVersion: number };
    RoleLastUsed: { LastUsedDate?: Date; Region?: string };
  };
};

/** The input of the method `listRoles`. */
export type ListRolesInput = {
  PathPrefix?: string;
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listRoles` returns. */
export type ListRolesOutput = {
  Roles: Array<{
    RoleName: string;
    Path: string;
    AssumeRolePolicyDocument: string;
    Description?: string;
    MaxSessionDuration: number;
    MaxSigninSessionDuration: number;
    Arn: string;
    RoleId: string;
    CreateDate: Date;
  }>;
  IsTruncated: boolean;
  Marker?: string;
};

/** The input of the method `updateRole`. */
export type UpdateRoleInput = {
  RoleName: string;
  Description?: string;
  MaxSessionDuration?: number;
  MaxSigninSessionDuration?: number;
  ResetMaxSigninSessionDuration?: boolean;
};

/** What the method `updateRole` returns. */
export type UpdateRoleOutput = {};

/** The input of the method `updateRoleDescription`. */
export type UpdateRoleDescriptionInput = {
  RoleName: string;
  Description: string;
};

/** What the method `updateRoleDescription` returns. */
export type UpdateRoleDescriptionOutput = {
  Role: {
    RoleName: string;
    Path: string;
    AssumeRolePolicyDocument: string;
    Description?: string;
    Arn: string;
    RoleId: string;
    CreateDate: Date;
  };
};

/** The input of the method `updateAssumeRolePolicy`. */
export type UpdateAssumeRolePolicyInput = {
  RoleName: string;
  PolicyDocument: string;
};

/** What the method `updateAssumeRolePolicy` returns. */
export type UpdateAssumeRolePolicyOutput = {};

/** The input of the method `putRolePermissionsBoundary`. */
export type PutRolePermissionsBoundaryInput = {
  RoleName: string;
  PermissionsBoundary: string;
};

/** What the method `putRolePermissionsBoundary` returns. */
export type PutRolePermissionsBoundaryOutput = {};

/** The input of the method `deleteRolePermissionsBoundary`. */
export type DeleteRolePermissionsBoundaryInput = { RoleName: string };

/** What the method `deleteRolePermissionsBoundary` returns. */
export type DeleteRolePermissionsBoundaryOutput = {};

/** The input of the method `tagRole`. */
export type TagRoleInput = {
  RoleName: string;
  Tags: Array<{ Key: string; Value: string }>;
};

/** What the method `tagRole` returns. */
export type TagRoleOutput = {};

/** The input of the method `untagRole`. */
export type UntagRoleInput = { RoleName: string; TagKeys: Array<string> };

/** What the method `untagRole` returns. */
export type UntagRoleOutput = {};

/** The input of the method `listRoleTags`. */
export type ListRoleTagsInput = {
  RoleName: string;
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listRoleTags` returns. */
export type ListRoleTagsOutput = {
  Tags?: Array<{ Key?: string; Value?: string }>;
  IsTruncated: boolean;
  Marker?: string;
};

/** The input of the method `deleteRole`. */
export type DeleteRoleInput = { RoleName: string };

/** What the method `deleteRole` returns. */
export type DeleteRoleOutput = {};

const method = serviceMethod("iam");

/**
 * A client of AWS IAM, such as `new IAM({ region })`. It sends each
 * call with the AWS SDK v3's `IAMClient`. A method returns the SDK's
 * response as it is, so it also has the SDK's `$metadata`, which its type
 * leaves out. A failed call throws its own `AwsError`, of the class of
 * the kind of the call's blueprint error that it matched, such as
 * `AwsNotFoundError`, or an `AwsNetworkError` when no answer arrived.
 * The error has the SDK's error as its `cause`, the blueprint error,
 * which `matchError` reads, and the details of the call, which
 * `errorMetadata` reads. A call that its signal stops throws an
 * `AwsCancelledError`. A call without credentials throws the error of
 * the client's credentials function, or the SDK's own when it finds none,
 * as it is.
 */
export class IAM extends AwsClient {
  constructor(options: AwsClientOptions = {}) {
    super(new IAMClient(sdkOptions(options)), options);
  }

  /** `AttachRolePolicy` */
  readonly attachRolePolicy = method<
    AttachRolePolicyInput,
    AttachRolePolicyOutput,
    Errors<"attachRolePolicy">
  >(
    this,
    "AttachRolePolicy",
    errors.attachRolePolicy,
    (input) => new AttachRolePolicyCommand(input),
  );

  /** `DetachRolePolicy` */
  readonly detachRolePolicy = method<
    DetachRolePolicyInput,
    DetachRolePolicyOutput,
    Errors<"detachRolePolicy">
  >(
    this,
    "DetachRolePolicy",
    errors.detachRolePolicy,
    (input) => new DetachRolePolicyCommand(input),
  );

  /** `ListAttachedRolePolicies` */
  readonly listAttachedRolePolicies = method<
    ListAttachedRolePoliciesInput,
    ListAttachedRolePoliciesOutput,
    Errors<"listAttachedRolePolicies">
  >(
    this,
    "ListAttachedRolePolicies",
    errors.listAttachedRolePolicies,
    (input) => new ListAttachedRolePoliciesCommand(input),
  );

  /** `PutRolePolicy` */
  readonly putRolePolicy = method<
    PutRolePolicyInput,
    PutRolePolicyOutput,
    Errors<"putRolePolicy">
  >(
    this,
    "PutRolePolicy",
    errors.putRolePolicy,
    (input) => new PutRolePolicyCommand(input),
  );

  /** `GetRolePolicy` */
  readonly getRolePolicy = method<
    GetRolePolicyInput,
    GetRolePolicyOutput,
    Errors<"getRolePolicy">
  >(
    this,
    "GetRolePolicy",
    errors.getRolePolicy,
    (input) => new GetRolePolicyCommand(input),
  );

  /** `DeleteRolePolicy` */
  readonly deleteRolePolicy = method<
    DeleteRolePolicyInput,
    DeleteRolePolicyOutput,
    Errors<"deleteRolePolicy">
  >(
    this,
    "DeleteRolePolicy",
    errors.deleteRolePolicy,
    (input) => new DeleteRolePolicyCommand(input),
  );

  /** `ListRolePolicies` */
  readonly listRolePolicies = method<
    ListRolePoliciesInput,
    ListRolePoliciesOutput,
    Errors<"listRolePolicies">
  >(
    this,
    "ListRolePolicies",
    errors.listRolePolicies,
    (input) => new ListRolePoliciesCommand(input),
  );

  /** `CreateRole` */
  readonly createRole = method<
    CreateRoleInput,
    CreateRoleOutput,
    Errors<"createRole">
  >(
    this,
    "CreateRole",
    errors.createRole,
    (input) => new CreateRoleCommand(input),
  );

  /** `GetRole` */
  readonly getRole = method<GetRoleInput, GetRoleOutput, Errors<"getRole">>(
    this,
    "GetRole",
    errors.getRole,
    (input) => new GetRoleCommand(input),
  );

  /** `ListRoles` */
  readonly listRoles = method<
    ListRolesInput,
    ListRolesOutput,
    Errors<"listRoles">
  >(
    this,
    "ListRoles",
    errors.listRoles,
    (input) => new ListRolesCommand(input),
  );

  /** `UpdateRole` */
  readonly updateRole = method<
    UpdateRoleInput,
    UpdateRoleOutput,
    Errors<"updateRole">
  >(
    this,
    "UpdateRole",
    errors.updateRole,
    (input) => new UpdateRoleCommand(input),
  );

  /** `UpdateRoleDescription` */
  readonly updateRoleDescription = method<
    UpdateRoleDescriptionInput,
    UpdateRoleDescriptionOutput,
    Errors<"updateRoleDescription">
  >(
    this,
    "UpdateRoleDescription",
    errors.updateRoleDescription,
    (input) => new UpdateRoleDescriptionCommand(input),
  );

  /** `UpdateAssumeRolePolicy` */
  readonly updateAssumeRolePolicy = method<
    UpdateAssumeRolePolicyInput,
    UpdateAssumeRolePolicyOutput,
    Errors<"updateAssumeRolePolicy">
  >(
    this,
    "UpdateAssumeRolePolicy",
    errors.updateAssumeRolePolicy,
    (input) => new UpdateAssumeRolePolicyCommand(input),
  );

  /** `PutRolePermissionsBoundary` */
  readonly putRolePermissionsBoundary = method<
    PutRolePermissionsBoundaryInput,
    PutRolePermissionsBoundaryOutput,
    Errors<"putRolePermissionsBoundary">
  >(
    this,
    "PutRolePermissionsBoundary",
    errors.putRolePermissionsBoundary,
    (input) => new PutRolePermissionsBoundaryCommand(input),
  );

  /** `DeleteRolePermissionsBoundary` */
  readonly deleteRolePermissionsBoundary = method<
    DeleteRolePermissionsBoundaryInput,
    DeleteRolePermissionsBoundaryOutput,
    Errors<"deleteRolePermissionsBoundary">
  >(
    this,
    "DeleteRolePermissionsBoundary",
    errors.deleteRolePermissionsBoundary,
    (input) => new DeleteRolePermissionsBoundaryCommand(input),
  );

  /** `TagRole` */
  readonly tagRole = method<TagRoleInput, TagRoleOutput, Errors<"tagRole">>(
    this,
    "TagRole",
    errors.tagRole,
    (input) => new TagRoleCommand(input),
  );

  /** `UntagRole` */
  readonly untagRole = method<
    UntagRoleInput,
    UntagRoleOutput,
    Errors<"untagRole">
  >(
    this,
    "UntagRole",
    errors.untagRole,
    (input) => new UntagRoleCommand(input),
  );

  /** `ListRoleTags` */
  readonly listRoleTags = method<
    ListRoleTagsInput,
    ListRoleTagsOutput,
    Errors<"listRoleTags">
  >(
    this,
    "ListRoleTags",
    errors.listRoleTags,
    (input) => new ListRoleTagsCommand(input),
  );

  /** `DeleteRole` */
  readonly deleteRole = method<
    DeleteRoleInput,
    DeleteRoleOutput,
    Errors<"deleteRole">
  >(
    this,
    "DeleteRole",
    errors.deleteRole,
    (input) => new DeleteRoleCommand(input),
  );
}
