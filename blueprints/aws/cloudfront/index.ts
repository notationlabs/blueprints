// Generated from the blueprints of aws/cloudfront by `pok generate`. Do not edit.

import {
  CloudFrontClient,
  CreateAnycastIpListCommand,
  GetAnycastIpListCommand,
  UpdateAnycastIpListCommand,
  DeleteAnycastIpListCommand,
  ListAnycastIpListsCommand,
  CreateCachePolicyCommand,
  GetCachePolicyCommand,
  GetCachePolicyConfigCommand,
  UpdateCachePolicyCommand,
  DeleteCachePolicyCommand,
  ListCachePoliciesCommand,
  CreateConnectionFunctionCommand,
  DescribeConnectionFunctionCommand,
  GetConnectionFunctionCommand,
  UpdateConnectionFunctionCommand,
  DeleteConnectionFunctionCommand,
  PublishConnectionFunctionCommand,
  TestConnectionFunctionCommand,
  ListConnectionFunctionsCommand,
  CreateConnectionGroupCommand,
  GetConnectionGroupCommand,
  GetConnectionGroupByRoutingEndpointCommand,
  UpdateConnectionGroupCommand,
  DeleteConnectionGroupCommand,
  ListConnectionGroupsCommand,
  CreateContinuousDeploymentPolicyCommand,
  GetContinuousDeploymentPolicyCommand,
  GetContinuousDeploymentPolicyConfigCommand,
  UpdateContinuousDeploymentPolicyCommand,
  DeleteContinuousDeploymentPolicyCommand,
  ListContinuousDeploymentPoliciesCommand,
  CreateInvalidationForDistributionTenantCommand,
  GetInvalidationForDistributionTenantCommand,
  ListInvalidationsForDistributionTenantCommand,
  CreateDistributionTenantCommand,
  GetDistributionTenantCommand,
  GetDistributionTenantByDomainCommand,
  UpdateDistributionTenantCommand,
  DeleteDistributionTenantCommand,
  ListDistributionTenantsCommand,
  ListDistributionTenantsByCustomizationCommand,
  AssociateDistributionTenantWebACLCommand,
  DisassociateDistributionTenantWebACLCommand,
  GetManagedCertificateDetailsCommand,
  VerifyDnsConfigurationCommand,
  ListDomainConflictsCommand,
  UpdateDomainAssociationCommand,
  CreateDistributionCommand,
  CreateDistributionWithTagsCommand,
  GetDistributionCommand,
  GetDistributionConfigCommand,
  UpdateDistributionCommand,
  DeleteDistributionCommand,
  ListDistributionsCommand,
  ListDistributionsByAnycastIpListIdCommand,
  ListDistributionsByConnectionFunctionCommand,
  ListDistributionsByConnectionModeCommand,
  ListDistributionsByRealtimeLogConfigCommand,
  ListDistributionsByTrustStoreCommand,
  ListDistributionsByWebACLIdCommand,
  ListDistributionsByCachePolicyIdCommand,
  ListDistributionsByKeyGroupCommand,
  ListDistributionsByOriginRequestPolicyIdCommand,
  ListDistributionsByResponseHeadersPolicyIdCommand,
  ListDistributionsByVpcOriginIdCommand,
  ListDistributionsByOwnedResourceCommand,
  CopyDistributionCommand,
  UpdateDistributionWithStagingConfigCommand,
  AssociateAliasCommand,
  ListConflictingAliasesCommand,
  AssociateDistributionWebACLCommand,
  DisassociateDistributionWebACLCommand,
  CreateFieldLevelEncryptionConfigCommand,
  GetFieldLevelEncryptionCommand,
  GetFieldLevelEncryptionConfigCommand,
  UpdateFieldLevelEncryptionConfigCommand,
  DeleteFieldLevelEncryptionConfigCommand,
  ListFieldLevelEncryptionConfigsCommand,
  CreateFieldLevelEncryptionProfileCommand,
  GetFieldLevelEncryptionProfileCommand,
  GetFieldLevelEncryptionProfileConfigCommand,
  UpdateFieldLevelEncryptionProfileCommand,
  DeleteFieldLevelEncryptionProfileCommand,
  ListFieldLevelEncryptionProfilesCommand,
  CreateFunctionCommand,
  DescribeFunctionCommand,
  GetFunctionCommand,
  UpdateFunctionCommand,
  DeleteFunctionCommand,
  PublishFunctionCommand,
  TestFunctionCommand,
  ListFunctionsCommand,
  CreateInvalidationCommand,
  GetInvalidationCommand,
  ListInvalidationsCommand,
  CreateKeyGroupCommand,
  GetKeyGroupCommand,
  GetKeyGroupConfigCommand,
  UpdateKeyGroupCommand,
  DeleteKeyGroupCommand,
  ListKeyGroupsCommand,
  CreateKeyValueStoreCommand,
  DescribeKeyValueStoreCommand,
  ListKeyValueStoresCommand,
  UpdateKeyValueStoreCommand,
  DeleteKeyValueStoreCommand,
  CreateMonitoringSubscriptionCommand,
  GetMonitoringSubscriptionCommand,
  DeleteMonitoringSubscriptionCommand,
  CreateOriginAccessControlCommand,
  GetOriginAccessControlCommand,
  GetOriginAccessControlConfigCommand,
  UpdateOriginAccessControlCommand,
  DeleteOriginAccessControlCommand,
  ListOriginAccessControlsCommand,
  CreateCloudFrontOriginAccessIdentityCommand,
  GetCloudFrontOriginAccessIdentityCommand,
  GetCloudFrontOriginAccessIdentityConfigCommand,
  UpdateCloudFrontOriginAccessIdentityCommand,
  DeleteCloudFrontOriginAccessIdentityCommand,
  ListCloudFrontOriginAccessIdentitiesCommand,
  CreateOriginRequestPolicyCommand,
  GetOriginRequestPolicyCommand,
  GetOriginRequestPolicyConfigCommand,
  UpdateOriginRequestPolicyCommand,
  DeleteOriginRequestPolicyCommand,
  ListOriginRequestPoliciesCommand,
  CreatePublicKeyCommand,
  GetPublicKeyCommand,
  GetPublicKeyConfigCommand,
  UpdatePublicKeyCommand,
  DeletePublicKeyCommand,
  ListPublicKeysCommand,
  CreateRealtimeLogConfigCommand,
  GetRealtimeLogConfigCommand,
  UpdateRealtimeLogConfigCommand,
  DeleteRealtimeLogConfigCommand,
  ListRealtimeLogConfigsCommand,
  PutResourcePolicyCommand,
  GetResourcePolicyCommand,
  DeleteResourcePolicyCommand,
  CreateResponseHeadersPolicyCommand,
  GetResponseHeadersPolicyCommand,
  GetResponseHeadersPolicyConfigCommand,
  UpdateResponseHeadersPolicyCommand,
  DeleteResponseHeadersPolicyCommand,
  ListResponseHeadersPoliciesCommand,
  ListTagsForResourceCommand,
  TagResourceCommand,
  UntagResourceCommand,
  CreateTrustStoreCommand,
  GetTrustStoreCommand,
  UpdateTrustStoreCommand,
  DeleteTrustStoreCommand,
  ListTrustStoresCommand,
  CreateVpcOriginCommand,
  GetVpcOriginCommand,
  UpdateVpcOriginCommand,
  DeleteVpcOriginCommand,
  ListVpcOriginsCommand,
} from "@aws-sdk/client-cloudfront";
import type { ErrorEntry } from "@notation/blueprints-core";
import {
  AwsClient,
  type AwsClientOptions,
  sdkOptions,
  serviceMethod,
} from "./client.ts";
import type * as anycastIpList from "./anycast-ip-list.ts";
import type * as cachePolicy from "./cache-policy.ts";
import type * as connectionFunction from "./connection-function.ts";
import type * as connectionGroup from "./connection-group.ts";
import type * as continuousDeploymentPolicy from "./continuous-deployment-policy.ts";
import type * as distributionTenant from "./distribution-tenant.ts";
import type * as distribution from "./distribution.ts";
import type * as fieldLevelEncryption from "./field-level-encryption-config.ts";
import type * as function_ from "./function.ts";
import type * as keyValueStore from "./key-value-store.ts";
import type * as monitoringSubscription from "./monitoring-subscription.ts";
import type * as originAccessControl from "./origin-access-control.ts";
import type * as originRequestPolicy from "./origin-request-policy.ts";
import type * as realtimeLogConfig from "./realtime-log-config.ts";
import type * as responseHeadersPolicy from "./response-headers-policy.ts";
import type * as trustStore from "./trust-store.ts";
import type * as vpcOrigin from "./vpc-origin.ts";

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
  createAnycastIpList: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Name format is invalid",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ipCount' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Quantity Invalid quantity provided. The quantity of IPs in an AnycastIpList should be either 3 or 21.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{IpAddressType}' at 'ipAddressType' failed to satisfy constraint: Member must satisfy enum value set: [ipv4, ipv6, dualstack]",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter ipAddressType invalid IPAddressType.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter IpamCidrConfigs Invalid CIDR(s): {cidr}.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{key}' at 'tags.items.{n}.member.key' failed to satisfy constraint: Member must satisfy regular expression pattern: ([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*)",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message: "1 validation error detected: {details}",
    },
    {
      kind: "quota",
      code: "EntityLimitExceeded",
      status: 400,
      message:
        "To request a limit increase for your Anycast static IP list, contact AWS Support: {url}",
      callMayHaveApplied: false,
    },
    { kind: "already exists", code: "EntityAlreadyExists", status: 409 },
    { kind: "invalid input", code: "InvalidTagging", status: 400 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: cloudfront:{action} on resource: {resource} because no identity-based policy allows the cloudfront:{action} action",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  getAnycastIpList: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Id format is invalid",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified Anycast IP list does not exist",
    },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: cloudfront:{action} on resource: {resource} because no identity-based policy allows the cloudfront:{action} action",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  updateAnycastIpList: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Id format is invalid",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified Anycast IP list does not exist",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message: "1 validation error detected: {details}",
    },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    { kind: "refused", code: "PreconditionFailed", status: 412 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: cloudfront:{action} on resource: {resource} because no identity-based policy allows the cloudfront:{action} action",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  deleteAnycastIpList: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Id format is invalid",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified Anycast IP list does not exist",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message: "1 validation error detected: {details}",
    },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    { kind: "refused", code: "PreconditionFailed", status: 412 },
    { kind: "refused", code: "CannotDeleteEntityWhileInUse", status: 409 },
    { kind: "refused", code: "IllegalDelete", status: 400 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: cloudfront:{action} on resource: {resource} because no identity-based policy allows the cloudfront:{action} action",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  listAnycastIpLists: [
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: cloudfront:{action} on resource: {resource} because no identity-based policy allows the cloudfront:{action} action",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  createCachePolicy: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'cachePolicyConfig.name' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Name contains characters other than alphanumericals, dashes, and underscores.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Name starts with prefix reserved for managed policies.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'cachePolicyConfig.minTTL' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "MinTTL, MaxTTL and DefaultTTL should follow order MinTTL less than or equal to DefaultTTL less than or equal to MaxTTL",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter MinTTL is not within allowed range.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter DefaultTTL is not within allowed range.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter MaxTTL is not within allowed range.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter EnableAcceptEncodingGzip is invalid for policy with caching disabled.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter EnableAcceptEncodingBrotli is invalid for policy with caching disabled.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at '{path}' failed to satisfy constraint: Member must satisfy enum value set: [{values}]",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter HeaderBehavior is invalid for policy with caching disabled.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers needs to be provided when HeaderBehavior is {value}.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers must be empty for provided HeaderBehavior value.",
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of Headers ({Quantity}) does not match the actual quantity supplied ({count}).",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers contains {name} that has illegal characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers contains {name} that is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Headers contains {name} that is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers contains items which are too long or too many.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers needs to have at least one item when HeaderBehavior is {value}.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter CookieBehavior is invalid for policy with caching disabled.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies needs to be provided when CookieBehavior is {value}.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies must be empty for provided CookieBehavior value.",
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of Cookies ({Quantity}) does not match the actual quantity supplied ({count}).",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies is invalid. {name} contains illegal characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter cookie name is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter cookie name is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies contains items which are too long or too many.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies needs to have at least one item when CookieBehavior is {value}.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStringBehavior is invalid for policy with caching disabled.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings needs to be provided when QueryStringBehavior is {value}.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings must be empty for provided QueryStringBehavior value.",
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of QueryStrings ({Quantity}) does not match the actual quantity supplied ({count}).",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter QueryStrings contains illegal characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter QueryStrings is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter QueryStrings is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings contains items which are too long or too many.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings needs to have at least one item when QueryStringBehavior is {value}.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter {list} contains items which are too long or too many.",
    },
    {
      kind: "already exists",
      code: "CachePolicyAlreadyExists",
      status: 409,
      message:
        "Another cache policy with the same name already exists within the aws account.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of {list} ({quantity}) does not match the actual quantity supplied ({count}).",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "quota", code: "TooManyCachePolicies", status: 400 },
    {
      kind: "quota",
      code: "TooManyHeadersInCachePolicy",
      status: 400,
      message:
        "Your request contains more headers in the Cache Policy than are allowed.",
    },
    {
      kind: "quota",
      code: "TooManyCookiesInCachePolicy",
      status: 400,
      message:
        "Your request contains more cookies in the Cache Policy than are allowed.",
    },
    {
      kind: "quota",
      code: "TooManyQueryStringsInCachePolicy",
      status: 400,
      message:
        "Your request contains more query strings in the Cache Policy than are allowed.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getCachePolicy: [
    {
      kind: "not found",
      code: "NoSuchCachePolicy",
      status: 404,
      message: "The specified cache policy does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getCachePolicyConfig: [
    {
      kind: "not found",
      code: "NoSuchCachePolicy",
      status: 404,
      message: "The specified cache policy does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  updateCachePolicy: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'cachePolicyConfig.name' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Name contains characters other than alphanumericals, dashes, and underscores.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Name starts with prefix reserved for managed policies.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'cachePolicyConfig.minTTL' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "MinTTL, MaxTTL and DefaultTTL should follow order MinTTL less than or equal to DefaultTTL less than or equal to MaxTTL",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter MinTTL is not within allowed range.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter DefaultTTL is required.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter DefaultTTL is not within allowed range.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter MaxTTL is required.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter MaxTTL is not within allowed range.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter ParametersInCacheKeyAndForwardedToOrigin is required.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter EnableAcceptEncodingGzip is invalid for policy with caching disabled.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter EnableAcceptEncodingBrotli is invalid for policy with caching disabled.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at '{path}' failed to satisfy constraint: Member must satisfy enum value set: [{values}]",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter HeaderBehavior is invalid for policy with caching disabled.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers needs to be provided when HeaderBehavior is {value}.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers must be empty for provided HeaderBehavior value.",
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of Headers ({Quantity}) does not match the actual quantity supplied ({count}).",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers contains {name} that has illegal characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers contains {name} that is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Headers contains {name} that is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers contains items which are too long or too many.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers needs to have at least one item when HeaderBehavior is {value}.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter CookieBehavior is invalid for policy with caching disabled.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies needs to be provided when CookieBehavior is {value}.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies must be empty for provided CookieBehavior value.",
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of Cookies ({Quantity}) does not match the actual quantity supplied ({count}).",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies is invalid. {name} contains illegal characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter cookie name is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter cookie name is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies contains items which are too long or too many.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies needs to have at least one item when CookieBehavior is {value}.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStringBehavior is invalid for policy with caching disabled.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings needs to be provided when QueryStringBehavior is {value}.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings must be empty for provided QueryStringBehavior value.",
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of QueryStrings ({Quantity}) does not match the actual quantity supplied ({count}).",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter QueryStrings contains illegal characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter QueryStrings is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter QueryStrings is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings contains items which are too long or too many.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings needs to have at least one item when QueryStringBehavior is {value}.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter {list} contains items which are too long or too many.",
    },
    {
      kind: "already exists",
      code: "CachePolicyAlreadyExists",
      status: 409,
      message:
        "Another cache policy with the same name already exists within the aws account.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of {list} ({quantity}) does not match the actual quantity supplied ({count}).",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "quota",
      code: "TooManyHeadersInCachePolicy",
      status: 400,
      message:
        "Your request contains more headers in the Cache Policy than are allowed.",
    },
    {
      kind: "quota",
      code: "TooManyCookiesInCachePolicy",
      status: 400,
      message:
        "Your request contains more cookies in the Cache Policy than are allowed.",
    },
    {
      kind: "quota",
      code: "TooManyQueryStringsInCachePolicy",
      status: 400,
      message:
        "Your request contains more query strings in the Cache Policy than are allowed.",
    },
    {
      kind: "refused",
      code: "IllegalUpdate",
      status: 400,
      message:
        "The request failed because update is not allowed for this policy.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions for this operation.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NoSuchCachePolicy",
      status: 404,
      message: "The specified cache policy does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  deleteCachePolicy: [
    {
      kind: "refused",
      code: "CachePolicyInUse",
      status: 409,
      message:
        "The specified cache policy is currently associated with a cache behavior. Please disassociate the policy before deleting.",
    },
    {
      kind: "refused",
      code: "IllegalDelete",
      status: 400,
      message:
        "The request failed because delete is not allowed for this policy.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions for this operation.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NoSuchCachePolicy",
      status: 404,
      message: "The specified cache policy does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listCachePolicies: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter {list} contains items which are too long or too many.",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "invalid input",
      code: "NoSuchCachePolicy",
      status: 404,
      message: "The request contains an invalid cache policy marker.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  createConnectionFunction: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Name format is invalid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'connectionFunctionConfig' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'connectionFunctionConfig.comment' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Invalid parameter received. Comment",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'connectionFunctionConfig.runtime' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Invalid parameter received. runtime ",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'connectionFunctionConfig.runtime' failed to satisfy constraint: Member must satisfy enum value set: [cloudfront-js-1.0, cloudfront-js-2.0]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Invalid parameter received. KeyValueStoreAssociations",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Invalid parameter received. KeyValueStoreAssociationArn",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value at 'connectionFunctionCode' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'tags.items.{n}.member.key' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "EntityAlreadyExists",
      status: 409,
      message:
        "A connection function with the same name already exists in this AWS account.",
      callMayHaveApplied: false,
    },
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    {
      kind: "invalid input",
      code: "EntitySizeLimitExceeded",
      status: 413,
      message:
        "Processing your request will cause you to exceed the maximum size allowed for connection function code.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "InvalidTagging", status: 400 },
    {
      kind: "invalid input",
      code: "InternalFailure",
      status: 500,
      message: "UnknownError",
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  describeConnectionFunction: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection function does not exist.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  getConnectionFunction: [
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection function does not exist.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  updateConnectionFunction: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'connectionFunctionConfig' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'connectionFunctionConfig.comment' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Invalid parameter received. Comment",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'connectionFunctionConfig.runtime' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Invalid parameter received. runtime ",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'connectionFunctionConfig.runtime' failed to satisfy constraint: Member must satisfy enum value set: [cloudfront-js-1.0, cloudfront-js-2.0]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Invalid parameter received. KeyValueStoreAssociations",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Invalid parameter received. KeyValueStoreAssociationArn",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value at 'connectionFunctionCode' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "EntitySizeLimitExceeded",
      status: 413,
      message:
        "Processing your request will cause you to exceed the maximum size allowed for connection function code.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection function does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "Your request is missing requirements for this operation. Update your request and try again.",
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  deleteConnectionFunction: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection function does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "Your request is missing requirements for this operation. Update your request and try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "CannotDeleteEntityWhileInUse",
      status: 409,
      message:
        "The specified connection function is currently associated with a distribution. You must disassociate the connection function before you can delete it.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  publishConnectionFunction: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection function does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "Your request is missing requirements for this operation. Update your request and try again.",
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  testConnectionFunction: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection function does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "Your request is missing requirements for this operation. Update your request and try again.",
      callMayHaveApplied: false,
    },
    { kind: "unknown", code: "TestFunctionFailed", status: 500 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  listConnectionFunctions: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  createConnectionGroup: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Name format is invalid",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "AnycastIpListId format is invalid",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified Anycast IP list does not exist",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "ViewerFallback requires a connection group with an AnycastIpListId.",
    },
    {
      kind: "already exists",
      code: "EntityAlreadyExists",
      status: 409,
      message:
        "A connection group with the same name already exists in this AWS account.",
    },
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "InvalidTagging", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getConnectionGroup: [
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection group does not exist.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getConnectionGroupByRoutingEndpoint: [
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection group does not exist.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  updateConnectionGroup: [
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified Anycast IP list does not exist",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "ViewerFallback requires a connection group with an AnycastIpListId.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection group does not exist.",
    },
    {
      kind: "already exists",
      code: "EntityAlreadyExists",
      status: 409,
      message:
        "A connection group with the same name already exists in this AWS account.",
    },
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
    },
    {
      kind: "refused",
      code: "ResourceInUse",
      status: 409,
      message:
        "You can't disable the specified connection group. Distribution tenants are currently using the connection group.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at '{member}' failed to satisfy constraint: Member must not be null",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  deleteConnectionGroup: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection group does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
    },
    {
      kind: "refused",
      code: "CannotDeleteEntityWhileInUse",
      status: 409,
      message:
        "The specified connection group is currently associated with a distribution tenant. You must disassociate the connection group before you can delete it.",
    },
    {
      kind: "refused",
      code: "ResourceNotDisabled",
      status: 409,
      message:
        "You must disable the specified connection group before you can delete it.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at '{member}' failed to satisfy constraint: Member must not be null",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listConnectionGroups: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  createContinuousDeploymentPolicy: [
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of StagingDistributionDnsNames ({quantity}) does not match the actual quantity supplied ({actual}).",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter StagingDistributionDnsNames is null or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter StagingDistributionDnsNames contains more than one staging distribution.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Staging distributions contains invalid staging distributions.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Staging distributions contains disabled distributions.",
    },
    {
      kind: "refused",
      code: "StagingDistributionInUse",
      status: 409,
      message:
        "One or more staging distributions are associated with another continuous deployment policy in your account.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter StagingDistributionDnsNames is not a default CloudFront domain name.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Weight is null or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Weight is higher than the maximum allowed value.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Weight is lower than the minimum allowed value.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Weight must have less or equal to 2 decimal places.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Idle TTL is lower than the minimum allowed value.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Idle TTL is higher than the maximum allowed value.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Maximum TTL is lower than the minimum allowed value.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Maximum TTL is higher than the maximum allowed value.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Maximum TTL must be larger than Inactive Session TTL.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Header is null or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Header contains {header} that is not allowed.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Header contains {header} that contains uppercase characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Header contains {header} that has illegal characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Header contains {header} that is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Value is null or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Value contains {value} that has illegal characters.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'continuousDeploymentPolicyConfig.trafficConfig.type' failed to satisfy constraint: Member must satisfy enum value set: [SingleWeight, SingleHeader]",
    },
    {
      kind: "already exists",
      code: "ContinuousDeploymentPolicyAlreadyExists",
      status: 409,
    },
    { kind: "invalid input", code: "InconsistentQuantities", status: 400 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "refused", code: "StagingDistributionInUse", status: 409 },
    { kind: "quota", code: "TooManyContinuousDeploymentPolicies", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getContinuousDeploymentPolicy: [
    {
      kind: "not found",
      code: "NoSuchContinuousDeploymentPolicy",
      status: 404,
      message: "The specified continuous deployment policy does not exist.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getContinuousDeploymentPolicyConfig: [
    {
      kind: "not found",
      code: "NoSuchContinuousDeploymentPolicy",
      status: 404,
      message: "The specified continuous deployment policy does not exist.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  updateContinuousDeploymentPolicy: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Weight is null or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Header is null or empty.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions for this operation.",
    },
    { kind: "invalid input", code: "InconsistentQuantities", status: 400 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "not found",
      code: "NoSuchContinuousDeploymentPolicy",
      status: 404,
      message: "The specified continuous deployment policy does not exist.",
    },
    { kind: "refused", code: "PreconditionFailed", status: 412 },
    { kind: "refused", code: "StagingDistributionInUse", status: 409 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  deleteContinuousDeploymentPolicy: [
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions for this operation.",
    },
    {
      kind: "refused",
      code: "ContinuousDeploymentPolicyInUse",
      status: 409,
      message:
        "The specified continuous deployment policy is currently associated with a distribution.",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "not found",
      code: "NoSuchContinuousDeploymentPolicy",
      status: 404,
      message: "The specified continuous deployment policy does not exist.",
    },
    { kind: "refused", code: "PreconditionFailed", status: 412 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listContinuousDeploymentPolicies: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "not found",
      code: "NoSuchContinuousDeploymentPolicy",
      status: 404,
      message: "The specified continuous deployment policy does not exist.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  createInvalidationForDistributionTenant: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Id format is invalid",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "Your request contains a caller reference that was used for a previous invalidation batch for the same distribution.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "BatchTooLarge", status: 413 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    { kind: "invalid input", code: "InconsistentQuantities", status: 400 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MissingBody", status: 400 },
    { kind: "quota", code: "TooManyInvalidationsInProgress", status: 400 },
  ],
  getInvalidationForDistributionTenant: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    { kind: "not found", code: "NoSuchInvalidation", status: 404 },
  ],
  listInvalidationsForDistributionTenant: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Id format is invalid",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
  ],
  createDistributionTenant: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Name format is invalid",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified distribution does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The specified distribution is an invalid type for the request.",
    },
    {
      kind: "refused",
      code: "InvalidAssociation",
      status: 409,
      message: "The specified multi-tenant distribution is disabled.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'domains' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The provided Domain Name is not valid. Failed Domain Name correctnesss check.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The provided Domain Name is not valid. No wildcard Domain Names are allowed.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "A parameter referenced in the multi-tenant distribution configuration is missing. Specify the parameter and try again.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter list contains duplicate parameter keys. Delete the duplicates and try again.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '' at 'parameters.{index}.member.value' failed to satisfy constraint: Member must have length greater than or equal to 1",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'customizations.webAcl.action' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The distribution tenant contains one or more customizations where a value is missing for an override action.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The distribution tenant contains one or more customizations where a value is specified for a customization that you want to disable.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The specified web ACL isn't valid. Specify a web ACL that was previously validated and try again.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The specified SSL certificate doesn't exist, isn't in us-east-1 region, isn't valid, or doesn't include a valid certificate chain.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "You can't activate the CloudFront managed ACM certificate and update a managed certificate request at the same time.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'customizations.geoRestrictions.restrictionType' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Your request contains invalid Restriction parameters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Your request contains one or more invalid location codes.",
    },
    {
      kind: "refused",
      code: "InvalidAssociation",
      status: 409,
      message: "The specified connection group is disabled.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "ConnectionGroupId format is invalid",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection group does not exist.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'managedCertificateRequest.validationTokenHost' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The provided Domain Name is not valid. Could not verify Domain Name ownership. It may not be pointing to a valid CloudFront resource.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The specified Primary Domain Name is not valid. Either is is not part of the Domain Names of the Distribution Tenant or it is too long.",
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message: "Duplicate tag key: '{key}'.",
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message: "Tag key cannot start with 'aws:'.",
    },
    {
      kind: "already exists",
      code: "EntityAlreadyExists",
      status: 409,
      message:
        "A distribution tenant with the same name already exists in this AWS account.",
    },
    { kind: "already exists", code: "CNAMEAlreadyExists", status: 409 },
    { kind: "already exists", code: "EntityAlreadyExists", status: 409 },
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "refused",
      code: "InvalidAssociation",
      status: 409,
      message: "The specified {resource} is disabled.",
    },
    { kind: "invalid input", code: "InvalidTagging", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getDistributionTenant: [
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified distribution tenant doesn't exist.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getDistributionTenantByDomain: [
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified distribution tenant doesn't exist.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  updateDistributionTenant: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The specified distribution is an invalid type for the request.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "You can't update a connection group or multi-tenant distribution while a CloudFront managed ACM certificate is pending.",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified distribution does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "A parameter referenced in the multi-tenant distribution configuration is missing. Specify the parameter and try again.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'customizations.webAcl.action' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The distribution tenant contains one or more customizations where a value is missing for an override action.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The distribution tenant contains one or more customizations where a value is specified for a customization that you want to disable.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The specified web ACL isn't valid. Specify a web ACL that was previously validated and try again.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'customizations.geoRestrictions.restrictionType' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Your request contains invalid Restriction parameters.",
    },
    {
      kind: "refused",
      code: "InvalidAssociation",
      status: 409,
      message: "The specified connection group is disabled.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "ConnectionGroupId format is invalid",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection group does not exist.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified distribution tenant doesn't exist.",
    },
    { kind: "already exists", code: "CNAMEAlreadyExists", status: 409 },
    { kind: "already exists", code: "EntityAlreadyExists", status: 409 },
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "refused",
      code: "InvalidAssociation",
      status: 409,
      message: "The specified {resource} is disabled.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "Your request is missing requirements for this operation. Update your request and try again.",
    },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  deleteDistributionTenant: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified distribution tenant doesn't exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "Your request is missing requirements for this operation. Update your request and try again.",
    },
    {
      kind: "refused",
      code: "ResourceNotDisabled",
      status: 409,
      message:
        "You must disable the distribution tenant before you can delete it.",
    },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDistributionTenants: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDistributionTenantsByCustomization: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  associateDistributionTenantWebACL: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The distribution tenant contains one or more customizations where a value is missing for an override action.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The specified web ACL isn't valid. Specify a web ACL that was previously validated and try again.",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified distribution tenant doesn't exist.",
    },
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "Your request is missing requirements for this operation. Update your request and try again.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  disassociateDistributionTenantWebACL: [
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified distribution tenant doesn't exist.",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "Your request is missing requirements for this operation. Update your request and try again.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getManagedCertificateDetails: [
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified distribution tenant doesn't exist.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  verifyDnsConfiguration: [
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified distribution tenant doesn't exist.",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDomainConflicts: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  updateDomainAssociation: [
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "refused",
      code: "InvalidAssociation",
      status: 409,
      message: "The specified {resource} is disabled.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "Your request is missing requirements for this operation. Update your request and try again.",
    },
    { kind: "invalid input", code: "IllegalUpdate", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  createDistribution: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'distributionConfig.callerReference' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of Aliases ({quantity}) does not match the actual quantity supplied ({actual}).",
    },
    {
      kind: "invalid input",
      code: "InvalidViewerCertificate",
      status: 400,
      message:
        "To add an alternate domain name (CNAME) to a CloudFront distribution, you must attach a trusted certificate that validates your authorization to use the domain name. For more details, see: https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/CNAMEs.html#alternate-domain-names-requirements",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'distributionConfig.origins' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of Origins ({quantity}) does not match the actual quantity supplied ({actual}).",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'distributionConfig.origins.items' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter origin name must be a domain name.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter originPath contains one or more parameters that are not valid.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter origin port is not within allowed range.",
    },
    {
      kind: "invalid input",
      code: "InvalidOriginReadTimeout",
      status: 400,
      message:
        "Your request of setting originReadTimeout is not within the valid range.",
    },
    {
      kind: "invalid input",
      code: "InvalidOriginKeepaliveTimeout",
      status: 400,
      message:
        "Your request of setting originKeepaliveTimeout is not within the valid range.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Origin connection attempts  out of range: [1,3].",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Origin connection timeout  out of range: [1,10].",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{region}' at 'distributionConfig.origins.items.{index}.member.originShield.originShieldRegion' failed to satisfy constraint: Member must satisfy regular expression pattern: ([a-z]+-){2,3}\\d+",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter region {region}  does not exist!.",
    },
    {
      kind: "invalid input",
      code: "InvalidOriginAccessControl",
      status: 400,
      message:
        "The specified origin access control does not exist or is not valid.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'distributionConfig.defaultCacheBehavior' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "not found",
      code: "NoSuchOrigin",
      status: 404,
      message:
        "One or more of your cache behavior target origins or origin groups do not exist.",
    },
    {
      kind: "not found",
      code: "TrustedKeyGroupDoesNotExist",
      status: 400,
      message: "One or more of your trusted keygroups do not exist.",
    },
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionConfig",
      status: 404,
      message: "The specified field level encryption config does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter RealtimeLogConfigArn is invalid or does not exist.",
    },
    {
      kind: "not found",
      code: "NoSuchCachePolicy",
      status: 404,
      message: "The specified cache policy does not exist.",
    },
    {
      kind: "not found",
      code: "NoSuchOriginRequestPolicy",
      status: 404,
      message: "The specified origin request policy does not exist.",
    },
    {
      kind: "not found",
      code: "NoSuchResponseHeadersPolicy",
      status: 404,
      message: "The specified response headers policy does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter ForwardedValues is required.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter ForwardedValues cannot be used when a cache policy is associated to the cache behavior.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter MinTTL is required.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter MinTTL cannot be used when a cache policy is associated to the cache behavior.",
    },
    {
      kind: "invalid input",
      code: "InvalidTTLOrder",
      status: 400,
      message:
        "MinTTL, MaxTTL and DefaultTTL should follow order MinTTL less than or equal to DefaultTTL less than or equal to MaxTTL",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter ErrorCode is invalid.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value at 'distributionConfig.comment' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'distributionConfig.priceClass' failed to satisfy constraint: Member must satisfy enum value set: [PriceClass_100, PriceClass_200, PriceClass_All, None]",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'distributionConfig.enabled' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidViewerCertificate",
      status: 400,
      message:
        "The specified SSL certificate doesn't exist, isn't in us-east-1 region, isn't valid, or doesn't include a valid certificate chain.",
    },
    {
      kind: "invalid input",
      code: "InvalidLocationCode",
      status: 400,
      message: "Your request contains one or more invalid location codes.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'distributionConfig.httpVersion' failed to satisfy constraint: Member must satisfy enum value set: [http2and3, http2, http3, http1.1]",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "Continuous deployment policy is not supported during distribution creation.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "already exists", code: "CNAMEAlreadyExists", status: 409 },
    { kind: "refused", code: "ContinuousDeploymentPolicyInUse", status: 409 },
    { kind: "already exists", code: "DistributionAlreadyExists", status: 409 },
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "invalid input",
      code: "IllegalFieldLevelEncryptionConfigAssociationWithCacheBehavior",
      status: 400,
    },
    {
      kind: "invalid input",
      code: "IllegalOriginAccessConfiguration",
      status: 400,
    },
    { kind: "invalid input", code: "InconsistentQuantities", status: 400 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "InvalidDefaultRootObject", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidDomainNameForOriginAccessControl",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidErrorCode", status: 400 },
    { kind: "invalid input", code: "InvalidForwardCookies", status: 400 },
    { kind: "invalid input", code: "InvalidFunctionAssociation", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidGeoRestrictionParameter",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidHeadersForS3Origin", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidLambdaFunctionAssociation",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidLocationCode", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidMinimumProtocolVersion",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidOrigin", status: 400 },
    { kind: "invalid input", code: "InvalidOriginAccessControl", status: 400 },
    { kind: "invalid input", code: "InvalidOriginAccessIdentity", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidOriginKeepaliveTimeout",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidOriginReadTimeout", status: 400 },
    { kind: "invalid input", code: "InvalidProtocolSettings", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidQueryStringParameters",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidRelativePath", status: 400 },
    { kind: "invalid input", code: "InvalidRequiredProtocol", status: 400 },
    { kind: "invalid input", code: "InvalidResponseCode", status: 400 },
    { kind: "invalid input", code: "InvalidTTLOrder", status: 400 },
    { kind: "invalid input", code: "InvalidViewerCertificate", status: 400 },
    { kind: "invalid input", code: "InvalidWebACLId", status: 400 },
    { kind: "invalid input", code: "MissingBody", status: 400 },
    { kind: "not found", code: "NoSuchCachePolicy", status: 404 },
    {
      kind: "not found",
      code: "NoSuchContinuousDeploymentPolicy",
      status: 404,
    },
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionConfig",
      status: 404,
    },
    { kind: "not found", code: "NoSuchOrigin", status: 404 },
    { kind: "not found", code: "NoSuchOriginRequestPolicy", status: 404 },
    { kind: "not found", code: "NoSuchRealtimeLogConfig", status: 404 },
    { kind: "not found", code: "NoSuchResponseHeadersPolicy", status: 404 },
    {
      kind: "invalid input",
      code: "RealtimeLogConfigOwnerMismatch",
      status: 401,
    },
    { kind: "quota", code: "TooManyCacheBehaviors", status: 400 },
    { kind: "quota", code: "TooManyCertificates", status: 400 },
    { kind: "quota", code: "TooManyCookieNamesInWhiteList", status: 400 },
    { kind: "quota", code: "TooManyDistributionCNAMEs", status: 400 },
    { kind: "quota", code: "TooManyDistributions", status: 400 },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToCachePolicy",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToFieldLevelEncryptionConfig",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToKeyGroup",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToOriginAccessControl",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToOriginRequestPolicy",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToResponseHeadersPolicy",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsWithFunctionAssociations",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsWithLambdaAssociations",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsWithSingleFunctionARN",
      status: 400,
    },
    { kind: "quota", code: "TooManyFunctionAssociations", status: 400 },
    { kind: "quota", code: "TooManyHeadersInForwardedValues", status: 400 },
    {
      kind: "quota",
      code: "TooManyKeyGroupsAssociatedToDistribution",
      status: 400,
    },
    { kind: "quota", code: "TooManyLambdaFunctionAssociations", status: 400 },
    { kind: "quota", code: "TooManyOriginCustomHeaders", status: 400 },
    { kind: "quota", code: "TooManyOriginGroupsPerDistribution", status: 400 },
    { kind: "quota", code: "TooManyOrigins", status: 400 },
    { kind: "quota", code: "TooManyQueryStringParameters", status: 400 },
    { kind: "quota", code: "TooManyTrustedSigners", status: 400 },
    { kind: "not found", code: "TrustedKeyGroupDoesNotExist", status: 400 },
    { kind: "not found", code: "TrustedSignerDoesNotExist", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  createDistributionWithTags: [
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of Aliases ({quantity}) does not match the actual quantity supplied ({actual}).",
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of Origins ({quantity}) does not match the actual quantity supplied ({actual}).",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter origin name must be a domain name.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter originPath contains one or more parameters that are not valid.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter origin port is not within allowed range.",
    },
    {
      kind: "invalid input",
      code: "InvalidOriginReadTimeout",
      status: 400,
      message:
        "Your request of setting originReadTimeout is not within the valid range.",
    },
    {
      kind: "invalid input",
      code: "InvalidOriginKeepaliveTimeout",
      status: 400,
      message:
        "Your request of setting originKeepaliveTimeout is not within the valid range.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Origin connection attempts  out of range: [1,3].",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Origin connection timeout  out of range: [1,10].",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{region}' at 'distributionConfig.origins.items.{index}.member.originShield.originShieldRegion' failed to satisfy constraint: Member must satisfy regular expression pattern: ([a-z]+-){2,3}\\d+",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter region {region}  does not exist!.",
    },
    {
      kind: "invalid input",
      code: "InvalidOriginAccessControl",
      status: 400,
      message:
        "The specified origin access control does not exist or is not valid.",
    },
    {
      kind: "not found",
      code: "NoSuchOrigin",
      status: 404,
      message:
        "One or more of your cache behavior target origins or origin groups do not exist.",
    },
    {
      kind: "not found",
      code: "TrustedKeyGroupDoesNotExist",
      status: 400,
      message: "One or more of your trusted keygroups do not exist.",
    },
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionConfig",
      status: 404,
      message: "The specified field level encryption config does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter RealtimeLogConfigArn is invalid or does not exist.",
    },
    {
      kind: "not found",
      code: "NoSuchCachePolicy",
      status: 404,
      message: "The specified cache policy does not exist.",
    },
    {
      kind: "not found",
      code: "NoSuchOriginRequestPolicy",
      status: 404,
      message: "The specified origin request policy does not exist.",
    },
    {
      kind: "not found",
      code: "NoSuchResponseHeadersPolicy",
      status: 404,
      message: "The specified response headers policy does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter ForwardedValues is required.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter ForwardedValues cannot be used when a cache policy is associated to the cache behavior.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter MinTTL is required.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter MinTTL cannot be used when a cache policy is associated to the cache behavior.",
    },
    {
      kind: "invalid input",
      code: "InvalidTTLOrder",
      status: 400,
      message:
        "MinTTL, MaxTTL and DefaultTTL should follow order MinTTL less than or equal to DefaultTTL less than or equal to MaxTTL",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter ErrorCode is invalid.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'distributionConfig.priceClass' failed to satisfy constraint: Member must satisfy enum value set: [PriceClass_100, PriceClass_200, PriceClass_All, None]",
    },
    {
      kind: "invalid input",
      code: "InvalidLocationCode",
      status: 400,
      message: "Your request contains one or more invalid location codes.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'distributionConfig.httpVersion' failed to satisfy constraint: Member must satisfy enum value set: [http2and3, http2, http3, http1.1]",
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message: "Duplicate tag key: '{key}'.",
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message: "Tag key cannot start with 'aws:'.",
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message:
        'Invalid System Tag: {key} must be prefixed with "aws:" in lowercase.',
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message: "Too many tags.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "already exists", code: "CNAMEAlreadyExists", status: 409 },
    { kind: "refused", code: "ContinuousDeploymentPolicyInUse", status: 409 },
    { kind: "already exists", code: "DistributionAlreadyExists", status: 409 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "invalid input",
      code: "IllegalFieldLevelEncryptionConfigAssociationWithCacheBehavior",
      status: 400,
    },
    {
      kind: "invalid input",
      code: "IllegalOriginAccessConfiguration",
      status: 400,
    },
    { kind: "invalid input", code: "InconsistentQuantities", status: 400 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "InvalidDefaultRootObject", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidDomainNameForOriginAccessControl",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidErrorCode", status: 400 },
    { kind: "invalid input", code: "InvalidForwardCookies", status: 400 },
    { kind: "invalid input", code: "InvalidFunctionAssociation", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidGeoRestrictionParameter",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidHeadersForS3Origin", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidLambdaFunctionAssociation",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidLocationCode", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidMinimumProtocolVersion",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidOrigin", status: 400 },
    { kind: "invalid input", code: "InvalidOriginAccessControl", status: 400 },
    { kind: "invalid input", code: "InvalidOriginAccessIdentity", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidOriginKeepaliveTimeout",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidOriginReadTimeout", status: 400 },
    { kind: "invalid input", code: "InvalidProtocolSettings", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidQueryStringParameters",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidRelativePath", status: 400 },
    { kind: "invalid input", code: "InvalidRequiredProtocol", status: 400 },
    { kind: "invalid input", code: "InvalidResponseCode", status: 400 },
    { kind: "invalid input", code: "InvalidTTLOrder", status: 400 },
    { kind: "invalid input", code: "InvalidTagging", status: 400 },
    { kind: "invalid input", code: "InvalidViewerCertificate", status: 400 },
    { kind: "invalid input", code: "InvalidWebACLId", status: 400 },
    { kind: "invalid input", code: "MissingBody", status: 400 },
    { kind: "not found", code: "NoSuchCachePolicy", status: 404 },
    {
      kind: "not found",
      code: "NoSuchContinuousDeploymentPolicy",
      status: 404,
    },
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionConfig",
      status: 404,
    },
    { kind: "not found", code: "NoSuchOrigin", status: 404 },
    { kind: "not found", code: "NoSuchOriginRequestPolicy", status: 404 },
    { kind: "not found", code: "NoSuchRealtimeLogConfig", status: 404 },
    { kind: "not found", code: "NoSuchResponseHeadersPolicy", status: 404 },
    {
      kind: "invalid input",
      code: "RealtimeLogConfigOwnerMismatch",
      status: 401,
    },
    { kind: "quota", code: "TooManyCacheBehaviors", status: 400 },
    { kind: "quota", code: "TooManyCertificates", status: 400 },
    { kind: "quota", code: "TooManyCookieNamesInWhiteList", status: 400 },
    { kind: "quota", code: "TooManyDistributionCNAMEs", status: 400 },
    { kind: "quota", code: "TooManyDistributions", status: 400 },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToCachePolicy",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToFieldLevelEncryptionConfig",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToKeyGroup",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToOriginAccessControl",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToOriginRequestPolicy",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToResponseHeadersPolicy",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsWithFunctionAssociations",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsWithLambdaAssociations",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsWithSingleFunctionARN",
      status: 400,
    },
    { kind: "quota", code: "TooManyFunctionAssociations", status: 400 },
    { kind: "quota", code: "TooManyHeadersInForwardedValues", status: 400 },
    {
      kind: "quota",
      code: "TooManyKeyGroupsAssociatedToDistribution",
      status: 400,
    },
    { kind: "quota", code: "TooManyLambdaFunctionAssociations", status: 400 },
    { kind: "quota", code: "TooManyOriginCustomHeaders", status: 400 },
    { kind: "quota", code: "TooManyOriginGroupsPerDistribution", status: 400 },
    { kind: "quota", code: "TooManyOrigins", status: 400 },
    { kind: "quota", code: "TooManyQueryStringParameters", status: 400 },
    { kind: "quota", code: "TooManyTrustedSigners", status: 400 },
    { kind: "not found", code: "TrustedKeyGroupDoesNotExist", status: 400 },
    { kind: "not found", code: "TrustedSignerDoesNotExist", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getDistribution: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "NoSuchDistribution", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getDistributionConfig: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "NoSuchDistribution", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  updateDistribution: [
    {
      kind: "refused",
      code: "IllegalUpdate",
      status: 400,
      message: "The caller reference cannot be modified.",
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of Aliases ({quantity}) does not match the actual quantity supplied ({actual}).",
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of Origins ({quantity}) does not match the actual quantity supplied ({actual}).",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter origin name must be a domain name.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter originPath contains one or more parameters that are not valid.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter origin port is not within allowed range.",
    },
    {
      kind: "invalid input",
      code: "InvalidOriginReadTimeout",
      status: 400,
      message:
        "Your request of setting originReadTimeout is not within the valid range.",
    },
    {
      kind: "invalid input",
      code: "InvalidOriginKeepaliveTimeout",
      status: 400,
      message:
        "Your request of setting originKeepaliveTimeout is not within the valid range.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Origin connection attempts  out of range: [1,3].",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Origin connection timeout  out of range: [1,10].",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{region}' at 'distributionConfig.origins.items.{index}.member.originShield.originShieldRegion' failed to satisfy constraint: Member must satisfy regular expression pattern: ([a-z]+-){2,3}\\d+",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter region {region}  does not exist!.",
    },
    {
      kind: "invalid input",
      code: "InvalidOriginAccessControl",
      status: 400,
      message:
        "The specified origin access control does not exist or is not valid.",
    },
    {
      kind: "not found",
      code: "NoSuchOrigin",
      status: 404,
      message:
        "One or more of your cache behavior target origins or origin groups do not exist.",
    },
    {
      kind: "not found",
      code: "TrustedKeyGroupDoesNotExist",
      status: 400,
      message: "One or more of your trusted keygroups do not exist.",
    },
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionConfig",
      status: 404,
      message: "The specified field level encryption config does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter RealtimeLogConfigArn is invalid or does not exist.",
    },
    {
      kind: "not found",
      code: "NoSuchCachePolicy",
      status: 404,
      message: "The specified cache policy does not exist.",
    },
    {
      kind: "not found",
      code: "NoSuchOriginRequestPolicy",
      status: 404,
      message: "The specified origin request policy does not exist.",
    },
    {
      kind: "not found",
      code: "NoSuchResponseHeadersPolicy",
      status: 404,
      message: "The specified response headers policy does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter ForwardedValues is required.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter ForwardedValues cannot be used when a cache policy is associated to the cache behavior.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter MinTTL is required.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter MinTTL cannot be used when a cache policy is associated to the cache behavior.",
    },
    {
      kind: "invalid input",
      code: "InvalidTTLOrder",
      status: 400,
      message:
        "MinTTL, MaxTTL and DefaultTTL should follow order MinTTL less than or equal to DefaultTTL less than or equal to MaxTTL",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter ErrorCode is invalid.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'distributionConfig.priceClass' failed to satisfy constraint: Member must satisfy enum value set: [PriceClass_100, PriceClass_200, PriceClass_All, None]",
    },
    {
      kind: "refused",
      code: "IllegalUpdate",
      status: 400,
      message:
        "One or more fields updated are not supported for continuous deployment. The fields are [priceClass].",
    },
    {
      kind: "refused",
      code: "StagingDistributionInUse",
      status: 409,
      message:
        "The specified staging distribution is currently used by a continuous deployment policy. Please update the policy before deleting.",
    },
    {
      kind: "invalid input",
      code: "InvalidLocationCode",
      status: 400,
      message: "Your request contains one or more invalid location codes.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'distributionConfig.httpVersion' failed to satisfy constraint: Member must satisfy enum value set: [http2and3, http2, http3, http1.1]",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "You can't specify the IsIPV6Enabled field for a multi-tenant distribution.",
    },
    {
      kind: "refused",
      code: "IllegalUpdate",
      status: 400,
      message:
        "The continuous deployment policy id cannot be changed for a staging distribution.",
    },
    {
      kind: "refused",
      code: "ContinuousDeploymentPolicyInUse",
      status: 409,
      message:
        "The specified continuous deployment policy is currently associated with a distribution.",
    },
    {
      kind: "refused",
      code: "IllegalUpdate",
      status: 400,
      message: "The isStaging status cannot be changed.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter TenantConfig cannot be set for a direct distribution.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "already exists", code: "CNAMEAlreadyExists", status: 409 },
    { kind: "refused", code: "ContinuousDeploymentPolicyInUse", status: 409 },
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "invalid input",
      code: "IllegalFieldLevelEncryptionConfigAssociationWithCacheBehavior",
      status: 400,
    },
    {
      kind: "invalid input",
      code: "IllegalOriginAccessConfiguration",
      status: 400,
    },
    { kind: "refused", code: "IllegalUpdate", status: 400 },
    { kind: "invalid input", code: "InconsistentQuantities", status: 400 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "InvalidDefaultRootObject", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidDomainNameForOriginAccessControl",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidErrorCode", status: 400 },
    { kind: "invalid input", code: "InvalidForwardCookies", status: 400 },
    { kind: "invalid input", code: "InvalidFunctionAssociation", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidGeoRestrictionParameter",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidHeadersForS3Origin", status: 400 },
    { kind: "invalid input", code: "InvalidIfMatchVersion", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidLambdaFunctionAssociation",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidLocationCode", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidMinimumProtocolVersion",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidOriginAccessControl", status: 400 },
    { kind: "invalid input", code: "InvalidOriginAccessIdentity", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidOriginKeepaliveTimeout",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidOriginReadTimeout", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidQueryStringParameters",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidRelativePath", status: 400 },
    { kind: "invalid input", code: "InvalidRequiredProtocol", status: 400 },
    { kind: "invalid input", code: "InvalidResponseCode", status: 400 },
    { kind: "invalid input", code: "InvalidTTLOrder", status: 400 },
    { kind: "invalid input", code: "InvalidViewerCertificate", status: 400 },
    { kind: "invalid input", code: "InvalidWebACLId", status: 400 },
    { kind: "invalid input", code: "MissingBody", status: 400 },
    { kind: "not found", code: "NoSuchCachePolicy", status: 404 },
    {
      kind: "not found",
      code: "NoSuchContinuousDeploymentPolicy",
      status: 404,
    },
    { kind: "not found", code: "NoSuchDistribution", status: 404 },
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionConfig",
      status: 404,
    },
    { kind: "not found", code: "NoSuchOrigin", status: 404 },
    { kind: "not found", code: "NoSuchOriginRequestPolicy", status: 404 },
    { kind: "not found", code: "NoSuchRealtimeLogConfig", status: 404 },
    { kind: "not found", code: "NoSuchResponseHeadersPolicy", status: 404 },
    { kind: "refused", code: "PreconditionFailed", status: 412 },
    {
      kind: "invalid input",
      code: "RealtimeLogConfigOwnerMismatch",
      status: 401,
    },
    { kind: "refused", code: "StagingDistributionInUse", status: 409 },
    { kind: "quota", code: "TooManyCacheBehaviors", status: 400 },
    { kind: "quota", code: "TooManyCertificates", status: 400 },
    { kind: "quota", code: "TooManyCookieNamesInWhiteList", status: 400 },
    { kind: "quota", code: "TooManyDistributionCNAMEs", status: 400 },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToCachePolicy",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToFieldLevelEncryptionConfig",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToKeyGroup",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToOriginAccessControl",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToOriginRequestPolicy",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToResponseHeadersPolicy",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsWithFunctionAssociations",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsWithLambdaAssociations",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsWithSingleFunctionARN",
      status: 400,
    },
    { kind: "quota", code: "TooManyFunctionAssociations", status: 400 },
    { kind: "quota", code: "TooManyHeadersInForwardedValues", status: 400 },
    {
      kind: "quota",
      code: "TooManyKeyGroupsAssociatedToDistribution",
      status: 400,
    },
    { kind: "quota", code: "TooManyLambdaFunctionAssociations", status: 400 },
    { kind: "quota", code: "TooManyOriginCustomHeaders", status: 400 },
    { kind: "quota", code: "TooManyOriginGroupsPerDistribution", status: 400 },
    { kind: "quota", code: "TooManyOrigins", status: 400 },
    { kind: "quota", code: "TooManyQueryStringParameters", status: 400 },
    { kind: "quota", code: "TooManyTrustedSigners", status: 400 },
    { kind: "not found", code: "TrustedKeyGroupDoesNotExist", status: 400 },
    { kind: "not found", code: "TrustedSignerDoesNotExist", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "retry", code: "ServiceUnavailable", status: 503 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  deleteDistribution: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "DistributionNotDisabled", status: 409 },
    { kind: "invalid input", code: "InvalidIfMatchVersion", status: 400 },
    { kind: "not found", code: "NoSuchDistribution", status: 404 },
    { kind: "refused", code: "PreconditionFailed", status: 412 },
    { kind: "refused", code: "ResourceInUse", status: 409 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDistributions: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDistributionsByAnycastIpListId: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDistributionsByConnectionFunction: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDistributionsByConnectionMode: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDistributionsByRealtimeLogConfig: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDistributionsByTrustStore: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDistributionsByWebACLId: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "InvalidWebACLId", status: 400 },
    { kind: "invalid input", code: "InvalidAction", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDistributionsByCachePolicyId: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "not found", code: "NoSuchCachePolicy", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDistributionsByKeyGroup: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "not found", code: "NoSuchResource", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDistributionsByOriginRequestPolicyId: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "not found", code: "NoSuchOriginRequestPolicy", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDistributionsByResponseHeadersPolicyId: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "not found", code: "NoSuchResponseHeadersPolicy", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDistributionsByVpcOriginId: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listDistributionsByOwnedResource: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  copyDistribution: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Your request must specify Staging as true.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "already exists", code: "CNAMEAlreadyExists", status: 409 },
    { kind: "already exists", code: "DistributionAlreadyExists", status: 409 },
    {
      kind: "invalid input",
      code: "IllegalFieldLevelEncryptionConfigAssociationWithCacheBehavior",
      status: 400,
    },
    { kind: "invalid input", code: "InconsistentQuantities", status: 400 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "InvalidDefaultRootObject", status: 400 },
    { kind: "invalid input", code: "InvalidErrorCode", status: 400 },
    { kind: "invalid input", code: "InvalidForwardCookies", status: 400 },
    { kind: "invalid input", code: "InvalidFunctionAssociation", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidGeoRestrictionParameter",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidHeadersForS3Origin", status: 400 },
    { kind: "invalid input", code: "InvalidIfMatchVersion", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidLambdaFunctionAssociation",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidLocationCode", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidMinimumProtocolVersion",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidOrigin", status: 400 },
    { kind: "invalid input", code: "InvalidOriginAccessControl", status: 400 },
    { kind: "invalid input", code: "InvalidOriginAccessIdentity", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidOriginKeepaliveTimeout",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidOriginReadTimeout", status: 400 },
    { kind: "invalid input", code: "InvalidProtocolSettings", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidQueryStringParameters",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidRelativePath", status: 400 },
    { kind: "invalid input", code: "InvalidRequiredProtocol", status: 400 },
    { kind: "invalid input", code: "InvalidResponseCode", status: 400 },
    { kind: "invalid input", code: "InvalidTTLOrder", status: 400 },
    { kind: "invalid input", code: "InvalidViewerCertificate", status: 400 },
    { kind: "invalid input", code: "InvalidWebACLId", status: 400 },
    { kind: "invalid input", code: "MissingBody", status: 400 },
    { kind: "not found", code: "NoSuchCachePolicy", status: 404 },
    { kind: "not found", code: "NoSuchDistribution", status: 404 },
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionConfig",
      status: 404,
    },
    { kind: "not found", code: "NoSuchOrigin", status: 404 },
    { kind: "not found", code: "NoSuchOriginRequestPolicy", status: 404 },
    { kind: "not found", code: "NoSuchRealtimeLogConfig", status: 404 },
    { kind: "not found", code: "NoSuchResponseHeadersPolicy", status: 404 },
    { kind: "refused", code: "PreconditionFailed", status: 412 },
    {
      kind: "invalid input",
      code: "RealtimeLogConfigOwnerMismatch",
      status: 401,
    },
    { kind: "quota", code: "TooManyCacheBehaviors", status: 400 },
    { kind: "quota", code: "TooManyCertificates", status: 400 },
    { kind: "quota", code: "TooManyCookieNamesInWhiteList", status: 400 },
    { kind: "quota", code: "TooManyDistributionCNAMEs", status: 400 },
    { kind: "quota", code: "TooManyDistributions", status: 400 },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToCachePolicy",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToFieldLevelEncryptionConfig",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToKeyGroup",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToOriginAccessControl",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToOriginRequestPolicy",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToResponseHeadersPolicy",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsWithFunctionAssociations",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsWithLambdaAssociations",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsWithSingleFunctionARN",
      status: 400,
    },
    { kind: "quota", code: "TooManyFunctionAssociations", status: 400 },
    { kind: "quota", code: "TooManyHeadersInForwardedValues", status: 400 },
    {
      kind: "quota",
      code: "TooManyKeyGroupsAssociatedToDistribution",
      status: 400,
    },
    { kind: "quota", code: "TooManyLambdaFunctionAssociations", status: 400 },
    { kind: "quota", code: "TooManyOriginCustomHeaders", status: 400 },
    { kind: "quota", code: "TooManyOriginGroupsPerDistribution", status: 400 },
    { kind: "quota", code: "TooManyOrigins", status: 400 },
    { kind: "quota", code: "TooManyQueryStringParameters", status: 400 },
    { kind: "quota", code: "TooManyTrustedSigners", status: 400 },
    { kind: "not found", code: "TrustedKeyGroupDoesNotExist", status: 400 },
    { kind: "not found", code: "TrustedSignerDoesNotExist", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  updateDistributionWithStagingConfig: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "already exists", code: "CNAMEAlreadyExists", status: 409 },
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "invalid input",
      code: "IllegalFieldLevelEncryptionConfigAssociationWithCacheBehavior",
      status: 400,
    },
    { kind: "refused", code: "IllegalUpdate", status: 400 },
    { kind: "invalid input", code: "InconsistentQuantities", status: 400 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "InvalidDefaultRootObject", status: 400 },
    { kind: "invalid input", code: "InvalidErrorCode", status: 400 },
    { kind: "invalid input", code: "InvalidForwardCookies", status: 400 },
    { kind: "invalid input", code: "InvalidFunctionAssociation", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidGeoRestrictionParameter",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidHeadersForS3Origin", status: 400 },
    { kind: "invalid input", code: "InvalidIfMatchVersion", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidLambdaFunctionAssociation",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidLocationCode", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidMinimumProtocolVersion",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidOriginAccessControl", status: 400 },
    { kind: "invalid input", code: "InvalidOriginAccessIdentity", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidOriginKeepaliveTimeout",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidOriginReadTimeout", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidQueryStringParameters",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidRelativePath", status: 400 },
    { kind: "invalid input", code: "InvalidRequiredProtocol", status: 400 },
    { kind: "invalid input", code: "InvalidResponseCode", status: 400 },
    { kind: "invalid input", code: "InvalidTTLOrder", status: 400 },
    { kind: "invalid input", code: "InvalidViewerCertificate", status: 400 },
    { kind: "invalid input", code: "InvalidWebACLId", status: 400 },
    { kind: "invalid input", code: "MissingBody", status: 400 },
    { kind: "not found", code: "NoSuchCachePolicy", status: 404 },
    { kind: "not found", code: "NoSuchDistribution", status: 404 },
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionConfig",
      status: 404,
    },
    { kind: "not found", code: "NoSuchOrigin", status: 404 },
    { kind: "not found", code: "NoSuchOriginRequestPolicy", status: 404 },
    { kind: "not found", code: "NoSuchRealtimeLogConfig", status: 404 },
    { kind: "not found", code: "NoSuchResponseHeadersPolicy", status: 404 },
    { kind: "refused", code: "PreconditionFailed", status: 412 },
    {
      kind: "invalid input",
      code: "RealtimeLogConfigOwnerMismatch",
      status: 401,
    },
    { kind: "quota", code: "TooManyCacheBehaviors", status: 400 },
    { kind: "quota", code: "TooManyCertificates", status: 400 },
    { kind: "quota", code: "TooManyCookieNamesInWhiteList", status: 400 },
    { kind: "quota", code: "TooManyDistributionCNAMEs", status: 400 },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToCachePolicy",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToFieldLevelEncryptionConfig",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToKeyGroup",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToOriginAccessControl",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToOriginRequestPolicy",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsAssociatedToResponseHeadersPolicy",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsWithFunctionAssociations",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsWithLambdaAssociations",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyDistributionsWithSingleFunctionARN",
      status: 400,
    },
    { kind: "quota", code: "TooManyFunctionAssociations", status: 400 },
    { kind: "quota", code: "TooManyHeadersInForwardedValues", status: 400 },
    {
      kind: "quota",
      code: "TooManyKeyGroupsAssociatedToDistribution",
      status: 400,
    },
    { kind: "quota", code: "TooManyLambdaFunctionAssociations", status: 400 },
    { kind: "quota", code: "TooManyOriginCustomHeaders", status: 400 },
    { kind: "quota", code: "TooManyOriginGroupsPerDistribution", status: 400 },
    { kind: "quota", code: "TooManyOrigins", status: 400 },
    { kind: "quota", code: "TooManyQueryStringParameters", status: 400 },
    { kind: "quota", code: "TooManyTrustedSigners", status: 400 },
    { kind: "not found", code: "TrustedKeyGroupDoesNotExist", status: 400 },
    { kind: "not found", code: "TrustedSignerDoesNotExist", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  associateAlias: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "IllegalUpdate", status: 400 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "not found", code: "NoSuchDistribution", status: 404 },
    { kind: "quota", code: "TooManyDistributionCNAMEs", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listConflictingAliases: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "not found", code: "NoSuchDistribution", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  associateDistributionWebACL: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "InvalidIfMatchVersion", status: 400 },
    { kind: "refused", code: "PreconditionFailed", status: 412 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  disassociateDistributionWebACL: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "InvalidIfMatchVersion", status: 400 },
    { kind: "refused", code: "PreconditionFailed", status: 412 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  createFieldLevelEncryptionConfig: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter CallerReference is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter CallerReference is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryArgProfile:queryArg should be unique within a FieldLevelEncryptionConfig.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryArgProfile:queryArgName is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter QueryArgProfile:queryArgName is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryArgProfile:queryArg contains illegal characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter ContentTypeProfile:contentType should be unique within a FieldLevelEncryptionConfig.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{Format}' at 'fieldLevelEncryptionConfig.contentTypeProfileConfig.contentTypeProfiles.items.{n}.member.format' failed to satisfy constraint: Member must satisfy enum value set: [URLEncoded]",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter ContentTypeProfile:ContentType should be one of [application/x-www-form-urlencoded].",
    },
    {
      kind: "already exists",
      code: "FieldLevelEncryptionConfigAlreadyExists",
      status: 409,
      message:
        "The caller reference that you are using to create a field level encryption config is associated with another field level encryption config in your account.",
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of {property} ({quantity}) does not match the actual quantity supplied ({actual}).",
    },
    {
      kind: "invalid input",
      code: "NoSuchFieldLevelEncryptionProfile",
      status: 404,
      message: "The specified field level encryption profile does not exist.",
    },
    {
      kind: "invalid input",
      code: "QueryArgProfileEmpty",
      status: 400,
      message:
        "The query arg profile in field level encryption config cannot be empty when content type profile is empty or when no default profile id is given in any content type profile.",
    },
    {
      kind: "quota",
      code: "TooManyFieldLevelEncryptionQueryArgProfiles",
      status: 400,
      message:
        "Processing your request will cause you to exceed the maximum number of query arg profiles allowed in a field level encryption config.",
    },
    {
      kind: "quota",
      code: "TooManyFieldLevelEncryptionContentTypeProfiles",
      status: 400,
    },
    {
      kind: "quota",
      code: "TooManyFieldLevelEncryptionConfigs",
      status: 400,
      message:
        "Processing your request will cause you to exceed the maximum number of field level encryption configs allowed.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  getFieldLevelEncryption: [
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionConfig",
      status: 404,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  getFieldLevelEncryptionConfig: [
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionConfig",
      status: 404,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  updateFieldLevelEncryptionConfig: [
    {
      kind: "invalid input",
      code: "IllegalUpdate",
      status: 400,
      message: "You cannot update the value of CallerReference.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    {
      kind: "invalid input",
      code: "IllegalUpdate",
      status: 400,
      message: "QueryArgProfileConfig is required for updates",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "IllegalUpdate",
      status: 400,
      message: "QueryArgProfiles is required for updates",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryArgProfile:queryArgName is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter QueryArgProfile:queryArgName is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryArgProfile:queryArg contains illegal characters.",
    },
    {
      kind: "invalid input",
      code: "IllegalUpdate",
      status: 400,
      message: "ContentTypeProfileConfig is required for updates",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "IllegalUpdate",
      status: 400,
      message: "ContentTypeProfiles is required for updates",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter ContentTypeProfile:contentType should be unique within a FieldLevelEncryptionConfig.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{Format}' at 'fieldLevelEncryptionConfig.contentTypeProfileConfig.contentTypeProfiles.items.{n}.member.format' failed to satisfy constraint: Member must satisfy enum value set: [URLEncoded]",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter ContentTypeProfile:ContentType should be one of [application/x-www-form-urlencoded].",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter FieldLevelEncryption profile id in content type profile config is required.",
    },
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionConfig",
      status: 404,
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of {property} ({quantity}) does not match the actual quantity supplied ({actual}).",
    },
    {
      kind: "invalid input",
      code: "NoSuchFieldLevelEncryptionProfile",
      status: 404,
      message: "The specified field level encryption profile does not exist.",
    },
    {
      kind: "invalid input",
      code: "QueryArgProfileEmpty",
      status: 400,
      message:
        "The query arg profile in field level encryption config cannot be empty when content type profile is empty or when no default profile id is given in any content type profile.",
    },
    {
      kind: "quota",
      code: "TooManyFieldLevelEncryptionQueryArgProfiles",
      status: 400,
      message:
        "Processing your request will cause you to exceed the maximum number of query arg profiles allowed in a field level encryption config.",
    },
    {
      kind: "quota",
      code: "TooManyFieldLevelEncryptionContentTypeProfiles",
      status: 400,
    },
    {
      kind: "invalid input",
      code: "IllegalUpdate",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  deleteFieldLevelEncryptionConfig: [
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionConfig",
      status: 404,
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "FieldLevelEncryptionConfigInUse",
      status: 409,
      message:
        "The field level encryption config is currently associated with a cache behavior. Please disassociate the config before deleting.",
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  listFieldLevelEncryptionConfigs: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  createFieldLevelEncryptionProfile: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter FieldLevelEncryptionProfileName is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter FieldLevelEncryptionProfileName is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter FieldLevelEncryptionProfile:Name contains illegal characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter CallerReference is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter CallerReference is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter EncryptionEntities should have at least one value.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter EncryptionEntity:providerId is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter EncryptionEntity:providerId is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter EncryptionEntity:providerId contains illegal characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter FieldPatterns should have at least one value.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter FieldPattern is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter FieldPattern is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter FieldPattern contains illegal characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter FieldPattern cannot start with a prefix field pattern already present in the encryption entity.",
    },
    {
      kind: "already exists",
      code: "FieldLevelEncryptionProfileAlreadyExists",
      status: 409,
      message:
        "The {property} that you are using to create a field level encryption profile is associated with another field level encryption profile in your account.",
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of {property} ({quantity}) does not match the actual quantity supplied ({actual}).",
    },
    {
      kind: "invalid input",
      code: "NoSuchPublicKey",
      status: 404,
      message: "The specified CloudFront public key does not exist.",
    },
    {
      kind: "quota",
      code: "TooManyFieldLevelEncryptionEncryptionEntities",
      status: 400,
      message:
        "Processing your request will cause you to exceed the maximum number of encryption entities allowed in a field level encryption profile.",
    },
    {
      kind: "quota",
      code: "TooManyFieldLevelEncryptionFieldPatterns",
      status: 400,
      message:
        "Processing your request will cause you to exceed the maximum number of field patterns allowed in a field level encryption encryption entity.",
    },
    {
      kind: "quota",
      code: "TooManyFieldLevelEncryptionProfiles",
      status: 400,
      message:
        "Processing your request will cause you to exceed the maximum number of field level encryption profiles allowed.",
    },
    {
      kind: "invalid input",
      code: "FieldLevelEncryptionProfileSizeExceeded",
      status: 400,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  getFieldLevelEncryptionProfile: [
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionProfile",
      status: 404,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  getFieldLevelEncryptionProfileConfig: [
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionProfile",
      status: 404,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  updateFieldLevelEncryptionProfile: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter FieldLevelEncryptionProfileName is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter FieldLevelEncryptionProfileName is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter FieldLevelEncryptionProfile:Name contains illegal characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter EncryptionEntities should have at least one value.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter EncryptionEntity:providerId is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter EncryptionEntity:providerId is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter EncryptionEntity:providerId contains illegal characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter FieldPatterns should have at least one value.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter FieldPattern is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter FieldPattern is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter FieldPattern contains illegal characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter FieldPattern cannot start with a prefix field pattern already present in the encryption entity.",
    },
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionProfile",
      status: 404,
    },
    {
      kind: "already exists",
      code: "FieldLevelEncryptionProfileAlreadyExists",
      status: 409,
      message:
        "The {property} that you are using to create a field level encryption profile is associated with another field level encryption profile in your account.",
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of {property} ({quantity}) does not match the actual quantity supplied ({actual}).",
    },
    {
      kind: "invalid input",
      code: "NoSuchPublicKey",
      status: 404,
      message: "The specified CloudFront public key does not exist.",
    },
    {
      kind: "quota",
      code: "TooManyFieldLevelEncryptionEncryptionEntities",
      status: 400,
      message:
        "Processing your request will cause you to exceed the maximum number of encryption entities allowed in a field level encryption profile.",
    },
    {
      kind: "quota",
      code: "TooManyFieldLevelEncryptionFieldPatterns",
      status: 400,
      message:
        "Processing your request will cause you to exceed the maximum number of field patterns allowed in a field level encryption encryption entity.",
    },
    {
      kind: "invalid input",
      code: "FieldLevelEncryptionProfileSizeExceeded",
      status: 400,
    },
    {
      kind: "invalid input",
      code: "IllegalUpdate",
      status: 400,
      message: "You cannot update the value of CallerReference.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  deleteFieldLevelEncryptionProfile: [
    {
      kind: "not found",
      code: "NoSuchFieldLevelEncryptionProfile",
      status: 404,
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "FieldLevelEncryptionProfileInUse",
      status: 409,
      message:
        "The field level encryption profile is currently associated with a field level encryption config. Please disassociate the profile before deleting.",
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  listFieldLevelEncryptionProfiles: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  createFunction: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "{count} validation error{s} detected: Value '{value}' at 'name' failed to satisfy constraint: {constraints}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'functionConfig' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'functionConfig.comment' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'functionConfig.runtime' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'functionConfig.runtime' failed to satisfy constraint: Member must satisfy enum value set: [cloudfront-js-1.0, cloudfront-js-2.0]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter KeyValueStoreAssociations is invalid; 'cloudfront-js-2.0' runtime and later support KeyValueStore associations.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter KeyValueStoreAssociations is invalid; too many KeyValueStore associations per Function.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'functionConfig.keyValueStoreAssociations.items.{n}.member.keyValueStoreARN' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter KeyValueStoreAssociationArn is invalid; {arn} cannot be associated before the resource is provisioned.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter KeyValueStoreAssociationArn is invalid; {arn} was not found.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value at 'functionCode' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value at 'functionCode' failed to satisfy constraint: Member must have length greater than or equal to 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value at 'functionCode' failed to satisfy constraint: Member must have length less than or equal to 40960",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{key}' at 'tags.items.{index}.member.key' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "FunctionAlreadyExists",
      status: 409,
      message: "UnknownError",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "FunctionSizeLimitExceeded",
      status: 413,
      message: "UnknownError",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "quota", code: "TooManyFunctions", status: 400 },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message: "{count} validation error{s} detected: {details}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InternalFailure",
      status: 500,
      message: "UnknownError",
      callMayHaveApplied: false,
    },
    { kind: "unknown", code: "InternalError", status: 500 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  describeFunction: [
    {
      kind: "not found",
      code: "NoSuchFunctionExists",
      status: 404,
      message: "The specified function does not exist.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message: "{count} validation error{s} detected: {details}",
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  getFunction: [
    {
      kind: "not found",
      code: "NoSuchFunctionExists",
      status: 404,
      message: "The specified function does not exist.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message: "{count} validation error{s} detected: {details}",
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  updateFunction: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'functionConfig' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'functionConfig.comment' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'functionConfig.runtime' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'functionConfig.runtime' failed to satisfy constraint: Member must satisfy enum value set: [cloudfront-js-1.0, cloudfront-js-2.0]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter KeyValueStoreAssociations is invalid; 'cloudfront-js-2.0' runtime and later support KeyValueStore associations.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter KeyValueStoreAssociations is invalid; too many KeyValueStore associations per Function.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'functionConfig.keyValueStoreAssociations.items.{n}.member.keyValueStoreARN' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter KeyValueStoreAssociationArn is invalid; {arn} was not found.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value at 'functionCode' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value at 'functionCode' failed to satisfy constraint: Member must have length greater than or equal to 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value at 'functionCode' failed to satisfy constraint: Member must have length less than or equal to 40960",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "FunctionSizeLimitExceeded",
      status: 413,
      message: "UnknownError",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "not found",
      code: "NoSuchFunctionExists",
      status: 404,
      message: "The specified function does not exist.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message: "{count} validation error{s} detected: {details}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  deleteFunction: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NoSuchFunctionExists",
      status: 404,
      message: "The specified function does not exist.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message: "{count} validation error{s} detected: {details}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "FunctionInUse",
      status: 409,
      message:
        "Cannot delete function {Name}, it is in use by {count} distributions",
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  publishFunction: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "not found",
      code: "NoSuchFunctionExists",
      status: 404,
      message: "The specified function does not exist.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message: "{count} validation error{s} detected: {details}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  testFunction: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "not found",
      code: "NoSuchFunctionExists",
      status: 404,
      message: "The specified function does not exist.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message: "{count} validation error{s} detected: {details}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
      callMayHaveApplied: false,
    },
    {
      kind: "unknown",
      code: "TestFunctionFailed",
      status: 500,
      message: "The test returned an unexpected result.",
    },
    { kind: "unknown", code: "ServiceUnavailable", status: 503 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  listFunctions: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message: "{count} validation error{s} detected: {details}",
      callMayHaveApplied: false,
    },
    { kind: "unknown", code: "InternalError", status: 500 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  createInvalidation: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Your request contains one or more invalid invalidation paths.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter CallerReference is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "Your request contains a caller reference that was used for a previous invalidation batch for the same distribution.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "BatchTooLarge", status: 413 },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of Paths ({Quantity}) does not match the actual quantity supplied ({count}).",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MissingBody", status: 400 },
    { kind: "not found", code: "NoSuchDistribution", status: 404 },
    { kind: "quota", code: "TooManyInvalidationsInProgress", status: 400 },
  ],
  getInvalidation: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "NoSuchDistribution", status: 404 },
    {
      kind: "not found",
      code: "NoSuchInvalidation",
      status: 404,
      message: "The specified invalidation does not exist.",
    },
  ],
  listInvalidations: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "not found", code: "NoSuchDistribution", status: 404 },
  ],
  createKeyGroup: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'keyGroupConfig.name' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter KeyGroupName is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter KeyGroupName is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name contains illegal characters.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'keyGroupConfig.items' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter publicKeyIdsList is invalid.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The specified CloudFront public key does not exist in key group.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at '{member}' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "already exists",
      code: "KeyGroupAlreadyExists",
      status: 409,
      message:
        "Another key group with the same name already exists within the aws account.",
      callMayHaveApplied: false,
    },
    { kind: "quota", code: "TooManyKeyGroups", status: 400 },
    {
      kind: "quota",
      code: "TooManyPublicKeysInKeyGroup",
      status: 400,
      message:
        "Your request contains more public keys in the Key Group than are allowed.",
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  getKeyGroup: [
    {
      kind: "not found",
      code: "NoSuchResource",
      status: 404,
      message: "Id format is invalid",
    },
    { kind: "not found", code: "NoSuchResource", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  getKeyGroupConfig: [
    {
      kind: "not found",
      code: "NoSuchResource",
      status: 404,
      message: "The specified key group does not exist.",
    },
    { kind: "not found", code: "NoSuchResource", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  updateKeyGroup: [
    {
      kind: "not found",
      code: "NoSuchResource",
      status: 404,
      message: "Id format is invalid",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter KeyGroupName is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter KeyGroupName is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name contains illegal characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter publicKeyIdsList is invalid.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The specified CloudFront public key does not exist in key group.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "already exists",
      code: "KeyGroupAlreadyExists",
      status: 409,
      message:
        "Another key group with the same name already exists within the aws account.",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "TooManyPublicKeysInKeyGroup",
      status: 400,
      message:
        "Your request contains more public keys in the Key Group than are allowed.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions for this operation.",
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "NoSuchResource", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  deleteKeyGroup: [
    {
      kind: "not found",
      code: "NoSuchResource",
      status: 404,
      message: "The specified key group does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions for this operation.",
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "NoSuchResource", status: 404 },
    {
      kind: "refused",
      code: "ResourceInUse",
      status: 409,
      message:
        "The specified key group is currently associated with a cache behavior. Please disassociate the key group before deleting.",
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  listKeyGroups: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  createKeyValueStore: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{name}' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: [a-zA-Z0-9-_]{1,64}",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "2 validation errors detected: Value '{name}' at 'name' failed to satisfy constraint: Member must have length less than or equal to 64; Value '{name}' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: [a-zA-Z0-9-_]{1,64}",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{comment}' at 'comment' failed to satisfy constraint: Member must have length less than or equal to 128",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'importSource.sourceType' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{SourceType}' at 'importSource.sourceType' failed to satisfy constraint: Member must satisfy enum value set: [S3]",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'importSource.sourceARN' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter SourceARN is invalid.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter ImportSource exceeds the allowed size for import.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter ImportSource does not satisfy the json schema constraints; {reason}",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter SourceARN is inaccessible or does not exist.",
    },
    {
      kind: "already exists",
      code: "EntityAlreadyExists",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "invalid input",
      code: "MalformedInput",
      status: 400,
      message: "Could not parse XML",
    },
    { kind: "invalid input", code: "InvalidTagging", status: 400 },
    {
      kind: "quota",
      code: "InvalidTagging",
      status: 400,
      message: "Too many tags.",
    },
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    { kind: "quota", code: "EntitySizeLimitExceeded", status: 413 },
    { kind: "unknown", code: "InternalFailure", status: 500 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
    { kind: "retry", code: "Throttling", message: "Rate exceeded" },
  ],
  describeKeyValueStore: [
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified KeyValueStore does not exist.",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
    { kind: "retry", code: "Throttling", message: "Rate exceeded" },
  ],
  listKeyValueStores: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "unknown", code: "InternalError", status: 500 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
    { kind: "retry", code: "Throttling", message: "Rate exceeded" },
  ],
  updateKeyValueStore: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'comment' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{comment}' at 'comment' failed to satisfy constraint: Member must have length less than or equal to 128",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified KeyValueStore does not exist.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "invalid input",
      code: "MalformedInput",
      status: 400,
      message: "Could not parse XML",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
    { kind: "retry", code: "Throttling", message: "Rate exceeded" },
  ],
  deleteKeyValueStore: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified KeyValueStore does not exist.",
    },
    {
      kind: "refused",
      code: "CannotDeleteEntityWhileInUse",
      status: 409,
      message:
        "Cannot delete KeyValueStore {name} because it is associated with a function",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
    { kind: "retry", code: "Throttling", message: "Rate exceeded" },
  ],
  createMonitoringSubscription: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "already exists",
      code: "MonitoringSubscriptionAlreadyExists",
      status: 409,
      message: "A monitoring subscription already exists for this distribution",
    },
    { kind: "not found", code: "NoSuchDistribution", status: 404 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at '{path}' failed to satisfy constraint: Member must not be null",
    },
  ],
  getMonitoringSubscription: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "NoSuchDistribution", status: 404 },
    {
      kind: "not found",
      code: "NoSuchMonitoringSubscription",
      status: 404,
      message: "The monitoring subscription does not exist.",
    },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  deleteMonitoringSubscription: [
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "NoSuchDistribution", status: 404 },
    {
      kind: "not found",
      code: "NoSuchMonitoringSubscription",
      status: 404,
      message: "The monitoring subscription does not exist.",
    },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
  ],
  createOriginAccessControl: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'originAccessControlConfig.name' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Description is too big.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'originAccessControlConfig.signingProtocol' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter OriginType sigv4a is only supported with s3 or lambda origin types.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'originAccessControlConfig.signingProtocol' failed to satisfy constraint: Member must satisfy enum value set: [sigv4, sigv4a]",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'originAccessControlConfig.signingBehavior' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter SigningBehavior always-amz-auth is only supported with lambda origin type.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'originAccessControlConfig.signingBehavior' failed to satisfy constraint: Member must satisfy enum value set: [always-amz-auth, never, always, no-override]",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'originAccessControlConfig.originAccessControlOriginType' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'originAccessControlConfig.originAccessControlOriginType' failed to satisfy constraint: Member must satisfy enum value set: [s3, execute-api, lambda, mediastore, mediapackagev2]",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "already exists",
      code: "OriginAccessControlAlreadyExists",
      status: 409,
      message: "An origin access control with the same name already exists.",
    },
    { kind: "quota", code: "TooManyOriginAccessControls", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getOriginAccessControl: [
    {
      kind: "not found",
      code: "NoSuchOriginAccessControl",
      status: 404,
      message: "The specified origin access control does not exist.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getOriginAccessControlConfig: [
    {
      kind: "not found",
      code: "NoSuchOriginAccessControl",
      status: 404,
      message: "The specified origin access control does not exist.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  updateOriginAccessControl: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'originAccessControlConfig.name' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Description is too big.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'originAccessControlConfig.signingProtocol' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter OriginType sigv4a is only supported with s3 or lambda origin types.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'originAccessControlConfig.signingProtocol' failed to satisfy constraint: Member must satisfy enum value set: [sigv4, sigv4a]",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'originAccessControlConfig.signingBehavior' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter SigningBehavior always-amz-auth is only supported with lambda origin type.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'originAccessControlConfig.signingBehavior' failed to satisfy constraint: Member must satisfy enum value set: [always-amz-auth, never, always, no-override]",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'originAccessControlConfig.originAccessControlOriginType' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'originAccessControlConfig.originAccessControlOriginType' failed to satisfy constraint: Member must satisfy enum value set: [s3, execute-api, lambda, mediastore, mediapackagev2]",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "already exists",
      code: "OriginAccessControlAlreadyExists",
      status: 409,
      message: "An origin access control with the same name already exists.",
    },
    {
      kind: "not found",
      code: "NoSuchOriginAccessControl",
      status: 404,
      message: "The specified origin access control does not exist.",
    },
    {
      kind: "refused",
      code: "IllegalUpdate",
      status: 400,
      message: "Cannot update origin type when associated to origins.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  deleteOriginAccessControl: [
    {
      kind: "not found",
      code: "NoSuchOriginAccessControl",
      status: 404,
      message: "The specified origin access control does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
    },
    {
      kind: "refused",
      code: "OriginAccessControlInUse",
      status: 409,
      message: "The CloudFront origin access control is still being used.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listOriginAccessControls: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  createCloudFrontOriginAccessIdentity: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'cloudFrontOriginAccessIdentityConfig.callerReference' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter CallerReference is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter CallerReference is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'cloudFrontOriginAccessIdentityConfig.comment' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    {
      kind: "already exists",
      code: "CloudFrontOriginAccessIdentityAlreadyExists",
      status: 409,
      message:
        "The caller reference you are using to create the CloudFront origin access identity is associated with another identity.",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "invalid input", code: "InconsistentQuantities", status: 400 },
    { kind: "invalid input", code: "MissingBody", status: 400 },
    {
      kind: "quota",
      code: "TooManyCloudFrontOriginAccessIdentities",
      status: 400,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getCloudFrontOriginAccessIdentity: [
    {
      kind: "not found",
      code: "NoSuchCloudFrontOriginAccessIdentity",
      status: 404,
      message:
        "The specified CloudFront origin access identity does not exist.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getCloudFrontOriginAccessIdentityConfig: [
    {
      kind: "not found",
      code: "NoSuchCloudFrontOriginAccessIdentity",
      status: 404,
      message:
        "The specified CloudFront origin access identity does not exist.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  updateCloudFrontOriginAccessIdentity: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'cloudFrontOriginAccessIdentityConfig.callerReference' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'cloudFrontOriginAccessIdentityConfig.comment' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "invalid input", code: "InconsistentQuantities", status: 400 },
    { kind: "invalid input", code: "MissingBody", status: 400 },
    {
      kind: "not found",
      code: "NoSuchCloudFrontOriginAccessIdentity",
      status: 404,
      message:
        "The specified CloudFront origin access identity does not exist.",
    },
    {
      kind: "invalid input",
      code: "IllegalUpdate",
      status: 400,
      message: "You cannot update the value of CallerReference.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  deleteCloudFrontOriginAccessIdentity: [
    {
      kind: "not found",
      code: "NoSuchCloudFrontOriginAccessIdentity",
      status: 404,
      message:
        "The specified CloudFront origin access identity does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
    },
    {
      kind: "refused",
      code: "CloudFrontOriginAccessIdentityInUse",
      status: 409,
      message: "The CloudFront origin access identity is still being used.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listCloudFrontOriginAccessIdentities: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  createOriginRequestPolicy: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'originRequestPolicyConfig.name' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Name contains characters other than alphanumericals, dashes, and underscores.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too small or empty.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Name starts with prefix reserved for managed policies.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at '{path}' failed to satisfy constraint: Member must satisfy enum value set: [{values}]",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers needs to be provided when HeaderBehavior is {value}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers must be empty for provided HeaderBehavior value.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers needs to have at least one item when HeaderBehavior is {value}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of Headers ({Quantity}) does not match the actual quantity supplied ({count}).",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers contains {name} that is too small or empty.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Headers contains {name} that is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers contains {name} that has illegal characters.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers contains items which are too long or too many.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Headers contains {name} that is not allowed.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers contains {name} that is not a valid CloudFront-* header.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies needs to be provided when CookieBehavior is {value}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies must be empty for provided CookieBehavior value.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies needs to have at least one item when CookieBehavior is {value}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of Cookies ({Quantity}) does not match the actual quantity supplied ({count}).",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter cookie name is too small or empty.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter cookie name is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies is invalid. {name} contains illegal characters.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies contains items which are too long or too many.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings needs to be provided when QueryStringBehavior is {value}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings must be empty for provided QueryStringBehavior value.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings needs to have at least one item when QueryStringBehavior is {value}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of QueryStrings ({Quantity}) does not match the actual quantity supplied ({count}).",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter QueryStrings is too small or empty.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter QueryStrings is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter QueryStrings contains illegal characters.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings contains items which are too long or too many.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter {list} contains items which are too long or too many.",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "OriginRequestPolicyAlreadyExists",
      status: 409,
      message:
        "Another origin request policy with the same name already exists within the aws account.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of {list} ({quantity}) does not match the actual quantity supplied ({count}).",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "quota", code: "TooManyOriginRequestPolicies", status: 400 },
    {
      kind: "quota",
      code: "TooManyHeadersInOriginRequestPolicy",
      status: 400,
      message:
        "Your request contains more headers in Origin Request Policy than are allowed.",
    },
    {
      kind: "quota",
      code: "TooManyCookiesInOriginRequestPolicy",
      status: 400,
      message:
        "Your request contains more cookies in Origin Request Policy than are allowed.",
    },
    {
      kind: "quota",
      code: "TooManyQueryStringsInOriginRequestPolicy",
      status: 400,
      message:
        "Your request contains more query strings in Origin Request Policy than are allowed.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getOriginRequestPolicy: [
    {
      kind: "not found",
      code: "NoSuchOriginRequestPolicy",
      status: 404,
      message: "The specified origin request policy does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getOriginRequestPolicyConfig: [
    {
      kind: "not found",
      code: "NoSuchOriginRequestPolicy",
      status: 404,
      message: "The specified origin request policy does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  updateOriginRequestPolicy: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'originRequestPolicyConfig.name' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Name contains characters other than alphanumericals, dashes, and underscores.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too small or empty.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Name starts with prefix reserved for managed policies.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at '{path}' failed to satisfy constraint: Member must satisfy enum value set: [{values}]",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers needs to be provided when HeaderBehavior is {value}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers must be empty for provided HeaderBehavior value.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers needs to have at least one item when HeaderBehavior is {value}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of Headers ({Quantity}) does not match the actual quantity supplied ({count}).",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers contains {name} that is too small or empty.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Headers contains {name} that is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers contains {name} that has illegal characters.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers contains items which are too long or too many.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Headers contains {name} that is not a valid CloudFront-* header.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies needs to be provided when CookieBehavior is {value}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies must be empty for provided CookieBehavior value.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies needs to have at least one item when CookieBehavior is {value}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of Cookies ({Quantity}) does not match the actual quantity supplied ({count}).",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter cookie name is too small or empty.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter cookie name is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies is invalid. {name} contains illegal characters.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Cookies contains items which are too long or too many.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings needs to be provided when QueryStringBehavior is {value}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings must be empty for provided QueryStringBehavior value.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings needs to have at least one item when QueryStringBehavior is {value}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of QueryStrings ({Quantity}) does not match the actual quantity supplied ({count}).",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter QueryStrings is too small or empty.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter QueryStrings is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter QueryStrings contains illegal characters.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter QueryStrings contains items which are too long or too many.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter {list} contains items which are too long or too many.",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "OriginRequestPolicyAlreadyExists",
      status: 409,
      message:
        "Another origin request policy with the same name already exists within the aws account.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of {list} ({quantity}) does not match the actual quantity supplied ({count}).",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "quota",
      code: "TooManyHeadersInOriginRequestPolicy",
      status: 400,
      message:
        "Your request contains more headers in Origin Request Policy than are allowed.",
    },
    {
      kind: "quota",
      code: "TooManyCookiesInOriginRequestPolicy",
      status: 400,
      message:
        "Your request contains more cookies in Origin Request Policy than are allowed.",
    },
    {
      kind: "quota",
      code: "TooManyQueryStringsInOriginRequestPolicy",
      status: 400,
      message:
        "Your request contains more query strings in Origin Request Policy than are allowed.",
    },
    {
      kind: "refused",
      code: "IllegalUpdate",
      status: 400,
      message:
        "The request failed because update is not allowed for this policy.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions for this operation.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NoSuchOriginRequestPolicy",
      status: 404,
      message: "The specified origin request policy does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  deleteOriginRequestPolicy: [
    {
      kind: "refused",
      code: "OriginRequestPolicyInUse",
      status: 409,
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "IllegalDelete",
      status: 400,
      message:
        "The request failed because delete is not allowed for this policy.",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions for this operation.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NoSuchOriginRequestPolicy",
      status: 404,
      message: "The specified origin request policy does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listOriginRequestPolicies: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter {list} contains items which are too long or too many.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "invalid input",
      code: "NoSuchOriginRequestPolicy",
      status: 404,
      message: "The request contains an invalid origin request policy marker.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  createPublicKey: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'publicKeyConfig.callerReference' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter CallerReference is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter CallerReference is too small or empty.",
    },
    {
      kind: "already exists",
      code: "PublicKeyAlreadyExists",
      status: 409,
      message:
        "The caller reference that you are using to create a CloudFront public key is associated with another public key in your account.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'publicKeyConfig.name' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter PublicKeyName is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter PublicKeyName is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter PublicKey:Name contains illegal characters.",
    },
    {
      kind: "already exists",
      code: "PublicKeyAlreadyExists",
      status: 409,
      message:
        "The name that you are using to create a CloudFront public key is associated with another public key in your account.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'publicKeyConfig.encodedKey' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "Your request contains empty/invalid/out of limits RSA Encoded Key",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "already exists",
      code: "PublicKeyAlreadyExists",
      status: 409,
      message:
        "The {subject} that you are using to create a CloudFront public key is associated with another public key in your account.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at '{member}' failed to satisfy constraint: Member must not be null",
    },
    { kind: "quota", code: "TooManyPublicKeys", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  getPublicKey: [
    {
      kind: "not found",
      code: "NoSuchPublicKey",
      status: 404,
      message: "Id format is invalid",
    },
    { kind: "not found", code: "NoSuchPublicKey", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  getPublicKeyConfig: [
    {
      kind: "not found",
      code: "NoSuchPublicKey",
      status: 404,
      message: "Id format is invalid",
    },
    { kind: "not found", code: "NoSuchPublicKey", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  updatePublicKey: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Id format is invalid",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "invalid input",
      code: "CannotChangeImmutablePublicKeyFields",
      status: 400,
      message:
        "You cannot modify encoded material and name of a public key once created.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "IllegalUpdate",
      status: 400,
      message: "You cannot update Name or CallerReference.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "NoSuchPublicKey", status: 404 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  deletePublicKey: [
    {
      kind: "not found",
      code: "NoSuchPublicKey",
      status: 404,
      message: "Id format is invalid",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "NoSuchPublicKey", status: 404 },
    {
      kind: "refused",
      code: "PublicKeyInUse",
      status: 409,
      message:
        "The Cloudfront public key is currently associated with either Key Group or a field level encryption profile. Please disassociate the key before deleting.",
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  listPublicKeys: [
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
  ],
  createRealtimeLogConfig: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name cannot be longer than 64 characters.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Name must contain only alphanumeric characters and/or the following: +=,.@_-.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name must be provided.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'samplingRate' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter SamplingRate must be an integer greater than 0 and less than or equal to 100.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'fields' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Fields must contain at least one field.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: 'The parameter Fields contains an invalid "{field}" field.',
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'endPoints' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter EndPoints must be provided.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter EndPoints cannot have more than one endpoint configuration.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'endPoints.1.member.streamType' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter EndPoint {StreamType} is not a supported stream type.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "Your request is missing the KinesisStreamConfig. Add the KinesisStreamConfig, and try again.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The IAM role ARN is missing. Add the ARN, and try again.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The specified IAM role ARN isn't valid. Verify that the ARN is in the format arn:aws:iam::account-id:role/role-name.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter EndPoint {RoleARN} is not a valid IAM role ARN.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The Kinesis data stream ARN is missing. Add the ARN, and try again.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The specified Kinesis data stream ARN isn't valid. Verify that the ARN is in the format arn:aws:kinesis:region:account-id:stream/stream-name.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter EndPoint {StreamARN} is not a valid stream ARN.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter EndPoint {StreamARN} is not valid because it is in a different AWS account.",
    },
    {
      kind: "invalid input",
      code: "AccessDenied",
      status: 403,
      message: "Cross-account pass role is not allowed.",
    },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "already exists",
      code: "RealtimeLogConfigAlreadyExists",
      status: 409,
      message: "A real-time log configuration with this name already exists.",
    },
    { kind: "quota", code: "TooManyRealtimeLogConfigs", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
  ],
  getRealtimeLogConfig: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter ARN must be a realtime log config ARN.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "ARNs must start with 'arn:'",
    },
    {
      kind: "not found",
      code: "NoSuchRealtimeLogConfig",
      status: 404,
      message: "The specified real-time log configuration does not exist.",
    },
    { kind: "not found", code: "NoSuchRealtimeLogConfig", status: 404 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
  ],
  updateRealtimeLogConfig: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Invalid parameter received. SamplingRate",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Invalid parameter received. Fields",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The real-time log configuration must include exactly one endpoint. Specify a single endpoint configuration and try again.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'endPoints.1.member.streamType' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Invalid parameter received. EndPoint",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "Your request is missing the KinesisStreamConfig. Add the KinesisStreamConfig, and try again.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The IAM role ARN is missing. Add the ARN, and try again.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The specified IAM role ARN isn't valid. Verify that the ARN is in the format arn:aws:iam::account-id:role/role-name.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The Kinesis data stream ARN is missing. Add the ARN, and try again.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The specified Kinesis data stream ARN isn't valid. Verify that the ARN is in the format arn:aws:kinesis:region:account-id:stream/stream-name.",
    },
    {
      kind: "not found",
      code: "NoSuchRealtimeLogConfig",
      status: 404,
      message: "The specified real-time log configuration does not exist.",
    },
    {
      kind: "invalid input",
      code: "AccessDenied",
      status: 403,
      message: "Cross-account pass role is not allowed.",
    },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "not found", code: "NoSuchRealtimeLogConfig", status: 404 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
  ],
  deleteRealtimeLogConfig: [
    {
      kind: "not found",
      code: "NoSuchRealtimeLogConfig",
      status: 404,
      message: "The specified real-time log configuration does not exist.",
    },
    { kind: "not found", code: "NoSuchRealtimeLogConfig", status: 404 },
    { kind: "refused", code: "RealtimeLogConfigInUse", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
  ],
  listRealtimeLogConfigs: [
    { kind: "not found", code: "NoSuchRealtimeLogConfig", status: 404 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
  ],
  putResourcePolicy: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Resource should not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The specified resource type isn't valid. Specify a VPC origin and try again.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "ARNs must start with 'arn:'",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'policyDocument' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The specified policy format isn't valid. Verify that the format is valid JSON and try again.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The specified policy isn't valid (InvalidPolicy). Verify that it's both valid JSON, and that the ARN specified in the policy is the same ARN in the ResourceARN parameter",
    },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "refused", code: "IllegalUpdate", status: 400 },
    { kind: "refused", code: "PreconditionFailed", status: 412 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message:
        "The specified resource doesn't exist. Update your request and try again.",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "UnsupportedOperation", status: 400 },
  ],
  getResourcePolicy: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Resource should not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The ResourceArn parameter is required. Specify a valid ARN and try again.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "ARNs must start with 'arn:'",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message:
        "The specified resource doesn't exist. Update your request and try again.",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "UnsupportedOperation", status: 400 },
  ],
  deleteResourcePolicy: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Resource should not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The specified resource type isn't valid. Specify a VPC origin and try again.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "ARNs must start with 'arn:'",
    },
    { kind: "refused", code: "IllegalDelete", status: 400 },
    { kind: "refused", code: "PreconditionFailed", status: 412 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message:
        "The specified resource doesn't exist. Update your request and try again.",
    },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "invalid input", code: "UnsupportedOperation", status: 400 },
  ],
  createResponseHeadersPolicy: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.name' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter {Name} contains characters other than alphanumericals, dashes, and underscores.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too small or empty.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Policy name starts with prefix reserved for managed policies.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowOrigins' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowOrigins.quantity' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowOrigins.items' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Access-Control-Allow-Origin contains {origin} which is not a valid URL.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Access-Control-Allow-Origin cannot contain duplicates.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Allow Origin  needs to have at least one item.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowHeaders' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowHeaders.quantity' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowHeaders.items' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Access-Control-Allow-Headers cannot contain duplicates.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Allow Headers  needs to have at least one item.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Access-Control-Allow-Headers cannot contain * when allowCredentials is true.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowMethods' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowMethods.quantity' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowMethods.items' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Access-Control-Allow-Methods cannot have more than one method if ALL is used.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Allow Methods  needs to have at least one item.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowCredentials' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlExposeHeaders.quantity' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Access-Control-Expose-Headers cannot contain duplicates.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter AccessControlMaxAge is not within allowed range.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.originOverride' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.xSSProtection.override' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.xSSProtection.protection' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter X-XSS-Protection cannot contain Report URI or Mode block when protection is 0.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter X-XSS-Protection cannot contain both Report URI and Mode block.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.frameOptions.override' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.frameOptions.frameOption' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.referrerPolicy.override' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.referrerPolicy.referrerPolicy' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.contentSecurityPolicy.override' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.contentSecurityPolicy.contentSecurityPolicy' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.contentTypeOptions.override' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.strictTransportSecurity.override' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.strictTransportSecurity.accessControlMaxAgeSec' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Static-Transport-Security Max-Age is not within allowed range.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.serverTimingHeadersConfig.enabled' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter STH Sampling Rate   is required.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'responseHeadersPolicyConfig.serverTimingHeadersConfig.samplingRate' failed to satisfy constraint: Member must have value less than or equal to 100.0",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'responseHeadersPolicyConfig.serverTimingHeadersConfig.samplingRate' failed to satisfy constraint: Member must have value greater than or equal to 0.0",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.customHeadersConfig.quantity' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter CustomHeaders total size is larger than allowed.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter HeaderName : {Header} is invalid as it is a duplicate.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.customHeadersConfig.items.{n}.member.header' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter CustomHeaders contains {Header} that is not allowed.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter CustomHeaders contains {Header} that is a security header and cannot be set as custom header.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter CustomHeaders contains {Header} that is a CORS header and cannot be set as custom header.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter CustomHeaders contains {Header} that is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter CustomHeaders contains {Header} that has illegal characters.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.customHeadersConfig.items.{n}.member.value' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter CustomHeaders contains header value that is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.customHeadersConfig.items.{n}.member.override' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.removeHeadersConfig.quantity' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.removeHeadersConfig.items.{n}.member.header' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter RemoveHeaders contains {Header} that is not allowed.",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "ResponseHeadersPolicyAlreadyExists",
      status: 409,
      message:
        "Another response headers policy with the same name already exists within the aws account.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of {list} ({quantity}) does not match the actual quantity supplied ({count}).",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "TooLongCSPInResponseHeadersPolicy",
      status: 400,
      message:
        "Your request contains longer Content Security Policy value in the Response Headers Policy than is allowed.",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "TooManyCustomHeadersInResponseHeadersPolicy",
      status: 400,
      message:
        "Your request contains more headers in the Response Headers Policy than are allowed.",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "TooManyRemoveHeadersInResponseHeadersPolicy",
      status: 400,
      message:
        "Your request contains more remove headers in the Response Headers Policy than are allowed.",
      callMayHaveApplied: false,
    },
    { kind: "quota", code: "TooManyResponseHeadersPolicies", status: 400 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getResponseHeadersPolicy: [
    { kind: "not found", code: "NoSuchResponseHeadersPolicy", status: 404 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getResponseHeadersPolicyConfig: [
    { kind: "not found", code: "NoSuchResponseHeadersPolicy", status: 404 },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  updateResponseHeadersPolicy: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.name' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter {Name} contains characters other than alphanumericals, dashes, and underscores.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too small or empty.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Policy name starts with prefix reserved for managed policies.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowOrigins' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowOrigins.quantity' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowOrigins.items' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Access-Control-Allow-Origin contains {origin} which is not a valid URL.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Access-Control-Allow-Origin cannot contain duplicates.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Allow Origin  needs to have at least one item.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowHeaders' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowHeaders.quantity' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowHeaders.items' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Access-Control-Allow-Headers cannot contain duplicates.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Allow Headers  needs to have at least one item.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Access-Control-Allow-Headers cannot contain * when allowCredentials is true.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowMethods' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowMethods.quantity' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowMethods.items' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Access-Control-Allow-Methods cannot have more than one method if ALL is used.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Allow Methods  needs to have at least one item.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlAllowCredentials' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.accessControlExposeHeaders.quantity' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Access-Control-Expose-Headers cannot contain duplicates.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter AccessControlMaxAge is not within allowed range.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.corsConfig.originOverride' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.xSSProtection.override' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.xSSProtection.protection' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter X-XSS-Protection cannot contain Report URI or Mode block when protection is 0.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter X-XSS-Protection cannot contain both Report URI and Mode block.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.frameOptions.override' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.frameOptions.frameOption' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.referrerPolicy.override' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.referrerPolicy.referrerPolicy' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.contentSecurityPolicy.override' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.contentSecurityPolicy.contentSecurityPolicy' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.contentTypeOptions.override' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.strictTransportSecurity.override' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.securityHeadersConfig.strictTransportSecurity.accessControlMaxAgeSec' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Static-Transport-Security Max-Age is not within allowed range.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.serverTimingHeadersConfig.enabled' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter STH Sampling Rate   is required.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'responseHeadersPolicyConfig.serverTimingHeadersConfig.samplingRate' failed to satisfy constraint: Member must have value less than or equal to 100.0",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'responseHeadersPolicyConfig.serverTimingHeadersConfig.samplingRate' failed to satisfy constraint: Member must have value greater than or equal to 0.0",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.customHeadersConfig.quantity' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter CustomHeaders total size is larger than allowed.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter HeaderName : {Header} is invalid as it is a duplicate.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.customHeadersConfig.items.{n}.member.header' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter CustomHeaders contains {Header} that is not allowed.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter CustomHeaders contains {Header} that is a security header and cannot be set as custom header.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter CustomHeaders contains {Header} that is a CORS header and cannot be set as custom header.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter CustomHeaders contains {Header} that is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter CustomHeaders contains {Header} that has illegal characters.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.customHeadersConfig.items.{n}.member.value' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter CustomHeaders contains header value that is too big.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.customHeadersConfig.items.{n}.member.override' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.removeHeadersConfig.quantity' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'responseHeadersPolicyConfig.removeHeadersConfig.items.{n}.member.header' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter RemoveHeaders contains {Header} that is not allowed.",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "ResponseHeadersPolicyAlreadyExists",
      status: 409,
      message:
        "Another response headers policy with the same name already exists within the aws account.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of {list} ({quantity}) does not match the actual quantity supplied ({count}).",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "TooLongCSPInResponseHeadersPolicy",
      status: 400,
      message:
        "Your request contains longer Content Security Policy value in the Response Headers Policy than is allowed.",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "TooManyCustomHeadersInResponseHeadersPolicy",
      status: 400,
      message:
        "Your request contains more headers in the Response Headers Policy than are allowed.",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "TooManyRemoveHeadersInResponseHeadersPolicy",
      status: 400,
      message:
        "Your request contains more remove headers in the Response Headers Policy than are allowed.",
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "NoSuchResponseHeadersPolicy", status: 404 },
    {
      kind: "refused",
      code: "IllegalUpdate",
      status: 400,
      message:
        "The request failed because update is not allowed for this policy.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions for this operation.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  deleteResponseHeadersPolicy: [
    { kind: "not found", code: "NoSuchResponseHeadersPolicy", status: 404 },
    {
      kind: "refused",
      code: "IllegalDelete",
      status: 400,
      message:
        "The request failed because delete is not allowed for this policy.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions for this operation.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "ResponseHeadersPolicyInUse",
      status: 409,
      message:
        "The specified response headers policy is currently associated with a cache behavior. Please disassociate the policy before deleting.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listResponseHeadersPolicies: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "NoSuchResponseHeadersPolicy",
      status: 404,
      message:
        "The request contains an invalid response headers policy marker.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listTagsForResource: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Resource should not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message: "Too many tags.",
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "NoSuchResource", status: 404 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  tagResource: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Resource should not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "ARNs must start with 'arn:'",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'tags.items.{n}.member.key' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'tags.items.{n}.member.key' failed to satisfy constraint: Member must satisfy regular expression pattern: ([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*)",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'tags.items.{n}.member.key' failed to satisfy constraint: Member must have length greater than or equal to 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'tags.items.{n}.member.key' failed to satisfy constraint: Member must have length less than or equal to 128",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message:
        "'{value}' is not a valid value for com.amazon.aws.platform.billing.tagset.type.TagKey - it is too long",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message: "Tag key cannot start with 'aws:'.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message:
        'Invalid System Tag: {key} must be prefixed with "aws:" in lowercase.',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message: "Duplicate tag key: '{key}'.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'tags.items.{n}.member.value' failed to satisfy constraint: Member must satisfy regular expression pattern: ([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*)",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'tags.items.{n}.member.value' failed to satisfy constraint: Member must have length less than or equal to 256",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message:
        "'{value}' is not a valid value for com.amazon.aws.platform.billing.tagset.type.TagValue - it is too long",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message: "Too many tags.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "InvalidClientTokenId", status: 403 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "NoSuchResource", status: 404 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  untagResource: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Resource should not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message: "Duplicate tag key: '{key}'.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message: "Too many tags.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "InvalidClientTokenId", status: 403 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "not found", code: "NoSuchResource", status: 404 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  createTrustStore: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Name format is invalid",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The request contains an invalid TrustStore name.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'caCertificatesBundleSource' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The request contains an invalid CA Certificates Bundle.",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "EntityLimitExceeded",
      status: 400,
      message:
        "The number of certificates in the CA certificate bundle exceeds the maximum allowed. Request a quota increase or reduce the number of certificates in the bundle.",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified CA Certificates Bundle does not exist.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'caCertificatesBundleSource.caCertificatesBundleS3Location.region' failed to satisfy constraint: Member must satisfy regular expression pattern: ([a-z]+-){2,3}\\d+",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'tags.items.{index}.member.key' failed to satisfy constraint: Member must satisfy regular expression pattern: ([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*)",
    },
    {
      kind: "already exists",
      code: "EntityAlreadyExists",
      status: 409,
      message:
        "A trust store with the same name already exists in this AWS account.",
    },
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "invalid input", code: "InvalidTagging", status: 400 },
    {
      kind: "invalid input",
      code: "InternalFailure",
      status: 500,
      message: "UnknownError",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: cloudfront:{action} on resource: {resource} because no identity-based policy allows the cloudfront:{action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getTrustStore: [
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified trust store does not exist.",
    },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: cloudfront:{action} on resource: {resource} because no identity-based policy allows the cloudfront:{action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  updateTrustStore: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The request contains an invalid CA Certificates Bundle.",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "EntityLimitExceeded",
      status: 400,
      message:
        "The number of certificates in the CA certificate bundle exceeds the maximum allowed. Request a quota increase or reduce the number of certificates in the bundle.",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified CA Certificates Bundle does not exist.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'caCertificatesBundleSource.caCertificatesBundleS3Location.region' failed to satisfy constraint: Member must satisfy regular expression pattern: ([a-z]+-){2,3}\\d+",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified trust store does not exist.",
    },
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "Your request is missing requirements for this operation. Update your request and try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: cloudfront:{action} on resource: {resource} because no identity-based policy allows the cloudfront:{action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  deleteTrustStore: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified trust store does not exist.",
    },
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "Your request is missing requirements for this operation. Update your request and try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "CannotDeleteEntityWhileInUse",
      status: 409,
      message:
        "The specified trust store is currently associated with a distribution. You must disassociate the trust store before you can delete it.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: cloudfront:{action} on resource: {resource} because no identity-based policy allows the cloudfront:{action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listTrustStores: [
    { kind: "not found", code: "EntityNotFound", status: 404 },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: cloudfront:{action} on resource: {resource} because no identity-based policy allows the cloudfront:{action} action",
    },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  createVpcOrigin: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'vpcOriginEndpointConfig' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'vpcOriginEndpointConfig.name' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter VPC Origin Name is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter VPC Origin Name is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Name contains characters other than alphanumericals, dashes, and underscores.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'vpcOriginEndpointConfig.arn' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter VpcOriginEndpointConfig Arn Invalid Format.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter VpcOriginEndpointConfig Arn contains a mismatched AWS account.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter VpcOriginEndpointConfig Arn InvalidInstanceID.NotFound.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter VpcOriginEndpointConfig Arn LoadBalancerNotFound.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'vpcOriginEndpointConfig.hTTPPort' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter origin port is not within allowed range.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'vpcOriginEndpointConfig.hTTPSPort' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'vpcOriginEndpointConfig.originProtocolPolicy' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value 'ftp' at 'vpcOriginEndpointConfig.originProtocolPolicy' failed to satisfy constraint: Member must satisfy enum value set: [https-only, http-only, match-viewer]",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter OriginSslProtocols is not valid! Should be one or more from SSLv3, TLSv1, TLSv1.1, and TLSv1.2.",
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of OriginSslProtocols (2) does not match the actual quantity supplied (1).",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '[TLSv9]' at 'vpcOriginEndpointConfig.originSslProtocols.items' failed to satisfy constraint: Member must satisfy constraint: [Member must satisfy enum value set: [SSLv3, TLSv1, TLSv1.1, TLSv1.2]]",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value 'ipv6' at 'vpcOriginEndpointConfig.ipAddressType' failed to satisfy constraint: Member must satisfy enum value set: [ipv4, dualstack]",
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message: "Too many tags.",
    },
    {
      kind: "invalid input",
      code: "InvalidTagging",
      status: 400,
      message: "Tag key cannot start with 'aws:'.",
    },
    {
      kind: "already exists",
      code: "EntityAlreadyExists",
      status: 409,
      message:
        "Another vpc origin with the same name already exists within the aws account.",
    },
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    { kind: "invalid input", code: "InconsistentQuantities", status: 400 },
    { kind: "invalid input", code: "InvalidTagging", status: 400 },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  getVpcOrigin: [
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Id format is invalid",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified vpc origin does not exist",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  updateVpcOrigin: [
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'vpcOriginEndpointConfig' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter VPC Origin Name is too small or empty.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter VPC Origin Name is too big.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter Name contains characters other than alphanumericals, dashes, and underscores.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter VpcOriginEndpointConfig Arn Invalid Format.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter VpcOriginEndpointConfig Arn contains a mismatched AWS account.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter VpcOriginEndpointConfig Arn InvalidInstanceID.NotFound.",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter origin port is not within allowed range.",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value 'ftp' at 'vpcOriginEndpointConfig.originProtocolPolicy' failed to satisfy constraint: Member must satisfy enum value set: [https-only, http-only, match-viewer]",
    },
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The parameter OriginSslProtocols is not valid! Should be one or more from SSLv3, TLSv1, TLSv1.1, and TLSv1.2.",
    },
    {
      kind: "invalid input",
      code: "InconsistentQuantities",
      status: 400,
      message:
        "The specified quantity of OriginSslProtocols (2) does not match the actual quantity supplied (1).",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value '[TLSv9]' at 'vpcOriginEndpointConfig.originSslProtocols.items' failed to satisfy constraint: Member must satisfy constraint: [Member must satisfy enum value set: [SSLv3, TLSv1, TLSv1.1, TLSv1.2]]",
    },
    {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value 'ipv6' at 'vpcOriginEndpointConfig.ipAddressType' failed to satisfy constraint: Member must satisfy enum value set: [ipv4, dualstack]",
    },
    {
      kind: "already exists",
      code: "EntityAlreadyExists",
      status: 409,
      message:
        "Another vpc origin with the same name already exists within the aws account.",
    },
    { kind: "quota", code: "EntityLimitExceeded", status: 400 },
    { kind: "invalid input", code: "InconsistentQuantities", status: 400 },
    {
      kind: "refused",
      code: "CannotUpdateEntityWhileInUse",
      status: 409,
      message:
        "The specified VPC origin is currently associated with one or more distributions. Please disassociate the VPC origin from all distributions before updating or deleting",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified vpc origin does not exist",
    },
    {
      kind: "refused",
      code: "IllegalUpdate",
      status: 400,
      message:
        "The request failed because update is not allowed for this vpc origin",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
    },
    { kind: "invalid input", code: "MalformedXML", status: 400 },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  deleteVpcOrigin: [
    {
      kind: "refused",
      code: "CannotDeleteEntityWhileInUse",
      status: 409,
      message:
        "The specified VPC origin is currently associated with one or more distributions. Please disassociate the VPC origin from all distributions before updating or deleting",
    },
    {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified vpc origin does not exist",
    },
    {
      kind: "refused",
      code: "IllegalDelete",
      status: 400,
      message:
        "The request failed because delete is not allowed for this vpc origin",
    },
    {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
    {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
  listVpcOrigins: [
    {
      kind: "invalid input",
      code: "EntityNotFound",
      status: 404,
      message: "The request contains an invalid marker.",
    },
    { kind: "permission", code: "AccessDenied", status: 403 },
    { kind: "invalid input", code: "InvalidArgument", status: 400 },
    { kind: "refused", code: "UnsupportedOperation", status: 400 },
    {
      kind: "retry",
      code: "Throttling",
      status: 400,
      message: "Rate exceeded",
    },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createAnycastIpList`. */
export type CreateAnycastIpListInput = {
  Name: string;
  IpCount: number;
  IpAddressType?: anycastIpList.AnycastIpListIpAddressType;
  IpamCidrConfigs?: Array<{ Cidr: string; IpamPoolArn: string }>;
  Tags?: { Items?: Array<{ Key: string; Value?: string }> };
};

/** What the method `createAnycastIpList` returns. */
export type CreateAnycastIpListOutput = {
  AnycastIpList: {
    Id: string;
    Name: string;
    Status: anycastIpList.AnycastIpListStatus;
    Arn: string;
    IpAddressType?: anycastIpList.AnycastIpListIpAddressType;
    IpamConfig?: {
      Quantity: number;
      IpamCidrConfigs?: Array<{
        Cidr: string;
        IpamPoolArn: string;
        AnycastIp: string;
        Status: anycastIpList.AnycastIpListIpamCidrConfigsStatus;
      }>;
    };
    AnycastIps: Array<string>;
    IpCount: number;
    LastModifiedTime: Date;
  };
  ETag: string;
};

/** The input of the method `getAnycastIpList`. */
export type GetAnycastIpListInput = { Id: string };

/** What the method `getAnycastIpList` returns. */
export type GetAnycastIpListOutput = {
  AnycastIpList: {
    Id: string;
    Name: string;
    Status: anycastIpList.AnycastIpListStatus;
    Arn: string;
    IpAddressType?: anycastIpList.AnycastIpListIpAddressType;
    IpamConfig?: {
      Quantity: number;
      IpamCidrConfigs?: Array<{
        Cidr: string;
        IpamPoolArn: string;
        AnycastIp: string;
        Status: anycastIpList.AnycastIpListIpamCidrConfigsStatus;
      }>;
    };
    AnycastIps: Array<string>;
    IpCount: number;
    LastModifiedTime: Date;
  };
  ETag: string;
};

/** The input of the method `updateAnycastIpList`. */
export type UpdateAnycastIpListInput = {
  Id: string;
  IfMatch: string;
  IpAddressType?: anycastIpList.AnycastIpListIpAddressType;
  IpamCidrConfigs?: Array<{ Cidr: string; IpamPoolArn: string }>;
};

/** What the method `updateAnycastIpList` returns. */
export type UpdateAnycastIpListOutput = {
  AnycastIpList: {
    Id: string;
    Name: string;
    Status: anycastIpList.AnycastIpListStatus;
    Arn: string;
    IpAddressType?: anycastIpList.AnycastIpListIpAddressType;
    IpamConfig?: {
      Quantity: number;
      IpamCidrConfigs?: Array<{
        Cidr: string;
        IpamPoolArn: string;
        AnycastIp: string;
        Status: anycastIpList.AnycastIpListIpamCidrConfigsStatus;
      }>;
    };
    AnycastIps: Array<string>;
    IpCount: number;
    LastModifiedTime: Date;
  };
  ETag: string;
};

/** The input of the method `deleteAnycastIpList`. */
export type DeleteAnycastIpListInput = { Id: string; IfMatch: string };

/** What the method `deleteAnycastIpList` returns. */
export type DeleteAnycastIpListOutput = {};

/** The input of the method `listAnycastIpLists`. */
export type ListAnycastIpListsInput = { Marker?: string; MaxItems?: number };

/** What the method `listAnycastIpLists` returns. */
export type ListAnycastIpListsOutput = {
  AnycastIpLists: {
    Items: Array<{
      Id: string;
      Name: string;
      Status: anycastIpList.AnycastIpListStatus;
      Arn: string;
      IpCount: number;
      LastModifiedTime: Date;
      IpAddressType?: anycastIpList.AnycastIpListIpAddressType;
      ETag: string;
      IpamConfig?: {
        Quantity: number;
        IpamCidrConfigs?: Array<{
          Cidr: string;
          IpamPoolArn: string;
          AnycastIp: string;
          Status: anycastIpList.AnycastIpListIpamCidrConfigsStatus;
        }>;
      };
    }>;
    Marker?: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
  };
};

/** The input of the method `createCachePolicy`. */
export type CreateCachePolicyInput = {
  CachePolicyConfig: {
    Name: string;
    Comment?: string;
    MinTTL: number;
    DefaultTTL?: number;
    MaxTTL?: number;
    ParametersInCacheKeyAndForwardedToOrigin?: {
      EnableAcceptEncodingGzip: boolean;
      EnableAcceptEncodingBrotli?: boolean;
      HeadersConfig:
        | { HeaderBehavior: "none" }
        | {
            HeaderBehavior: "whitelist";
            Headers: { Quantity: number; Items?: Array<string> };
          };
      CookiesConfig:
        | { CookieBehavior: "none" | "all" }
        | {
            CookieBehavior: "whitelist" | "allExcept";
            Cookies: { Quantity: number; Items?: Array<string> };
          };
      QueryStringsConfig:
        | { QueryStringBehavior: "none" | "all" }
        | {
            QueryStringBehavior: "whitelist" | "allExcept";
            QueryStrings: { Quantity: number; Items?: Array<string> };
          };
    };
  };
};

/** What the method `createCachePolicy` returns. */
export type CreateCachePolicyOutput = {
  CachePolicy: {
    Id: string;
    LastModifiedTime: Date;
    CachePolicyConfig: {
      Name: string;
      Comment?: string;
      MinTTL: number;
      DefaultTTL: number;
      MaxTTL: number;
      ParametersInCacheKeyAndForwardedToOrigin: {
        EnableAcceptEncodingGzip: boolean;
        EnableAcceptEncodingBrotli: boolean;
        HeadersConfig:
          | { HeaderBehavior: "none" }
          | {
              HeaderBehavior: "whitelist";
              Headers: { Quantity: number; Items?: Array<string> };
            };
        CookiesConfig:
          | { CookieBehavior: "none" | "all" }
          | {
              CookieBehavior: "whitelist" | "allExcept";
              Cookies: { Quantity: number; Items?: Array<string> };
            };
        QueryStringsConfig:
          | { QueryStringBehavior: "none" | "all" }
          | {
              QueryStringBehavior: "whitelist" | "allExcept";
              QueryStrings: { Quantity: number; Items?: Array<string> };
            };
      };
    };
  };
  ETag: string;
  Location: string;
};

/** The input of the method `getCachePolicy`. */
export type GetCachePolicyInput = { Id: string };

/** What the method `getCachePolicy` returns. */
export type GetCachePolicyOutput = {
  CachePolicy: {
    Id: string;
    LastModifiedTime: Date;
    CachePolicyConfig: {
      Name: string;
      Comment?: string;
      MinTTL: number;
      DefaultTTL: number;
      MaxTTL: number;
      ParametersInCacheKeyAndForwardedToOrigin: {
        EnableAcceptEncodingGzip: boolean;
        EnableAcceptEncodingBrotli: boolean;
        HeadersConfig:
          | { HeaderBehavior: "none" }
          | {
              HeaderBehavior: "whitelist";
              Headers: { Quantity: number; Items?: Array<string> };
            };
        CookiesConfig:
          | { CookieBehavior: "none" | "all" }
          | {
              CookieBehavior: "whitelist" | "allExcept";
              Cookies: { Quantity: number; Items?: Array<string> };
            };
        QueryStringsConfig:
          | { QueryStringBehavior: "none" | "all" }
          | {
              QueryStringBehavior: "whitelist" | "allExcept";
              QueryStrings: { Quantity: number; Items?: Array<string> };
            };
      };
    };
  };
  ETag: string;
};

/** The input of the method `getCachePolicyConfig`. */
export type GetCachePolicyConfigInput = { Id: string };

/** What the method `getCachePolicyConfig` returns. */
export type GetCachePolicyConfigOutput = {
  CachePolicyConfig: {
    Name: string;
    Comment?: string;
    MinTTL: number;
    DefaultTTL: number;
    MaxTTL: number;
    ParametersInCacheKeyAndForwardedToOrigin: {
      EnableAcceptEncodingGzip: boolean;
      EnableAcceptEncodingBrotli: boolean;
      HeadersConfig:
        | { HeaderBehavior: "none" }
        | {
            HeaderBehavior: "whitelist";
            Headers: { Quantity: number; Items?: Array<string> };
          };
      CookiesConfig:
        | { CookieBehavior: "none" | "all" }
        | {
            CookieBehavior: "whitelist" | "allExcept";
            Cookies: { Quantity: number; Items?: Array<string> };
          };
      QueryStringsConfig:
        | { QueryStringBehavior: "none" | "all" }
        | {
            QueryStringBehavior: "whitelist" | "allExcept";
            QueryStrings: { Quantity: number; Items?: Array<string> };
          };
    };
  };
  ETag: string;
};

/** The input of the method `updateCachePolicy`. */
export type UpdateCachePolicyInput = {
  Id: string;
  IfMatch: string;
  CachePolicyConfig: {
    Name: string;
    Comment?: string;
    MinTTL: number;
    DefaultTTL: number;
    MaxTTL: number;
    ParametersInCacheKeyAndForwardedToOrigin: {
      EnableAcceptEncodingGzip: boolean;
      EnableAcceptEncodingBrotli?: boolean;
      HeadersConfig:
        | { HeaderBehavior: "none" }
        | {
            HeaderBehavior: "whitelist";
            Headers: { Quantity: number; Items?: Array<string> };
          };
      CookiesConfig:
        | { CookieBehavior: "none" | "all" }
        | {
            CookieBehavior: "whitelist" | "allExcept";
            Cookies: { Quantity: number; Items?: Array<string> };
          };
      QueryStringsConfig:
        | { QueryStringBehavior: "none" | "all" }
        | {
            QueryStringBehavior: "whitelist" | "allExcept";
            QueryStrings: { Quantity: number; Items?: Array<string> };
          };
    };
  };
};

/** What the method `updateCachePolicy` returns. */
export type UpdateCachePolicyOutput = {
  CachePolicy: {
    Id: string;
    LastModifiedTime: Date;
    CachePolicyConfig: {
      Name: string;
      Comment?: string;
      MinTTL: number;
      DefaultTTL: number;
      MaxTTL: number;
      ParametersInCacheKeyAndForwardedToOrigin: {
        EnableAcceptEncodingGzip: boolean;
        EnableAcceptEncodingBrotli: boolean;
        HeadersConfig:
          | { HeaderBehavior: "none" }
          | {
              HeaderBehavior: "whitelist";
              Headers: { Quantity: number; Items?: Array<string> };
            };
        CookiesConfig:
          | { CookieBehavior: "none" | "all" }
          | {
              CookieBehavior: "whitelist" | "allExcept";
              Cookies: { Quantity: number; Items?: Array<string> };
            };
        QueryStringsConfig:
          | { QueryStringBehavior: "none" | "all" }
          | {
              QueryStringBehavior: "whitelist" | "allExcept";
              QueryStrings: { Quantity: number; Items?: Array<string> };
            };
      };
    };
  };
  ETag: string;
};

/** The input of the method `deleteCachePolicy`. */
export type DeleteCachePolicyInput = { Id: string; IfMatch: string };

/** What the method `deleteCachePolicy` returns. */
export type DeleteCachePolicyOutput = {};

/** The input of the method `listCachePolicies`. */
export type ListCachePoliciesInput = {
  Type?: "managed" | "custom";
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listCachePolicies` returns. */
export type ListCachePoliciesOutput = {
  CachePolicyList: {
    Items?: Array<{
      Type: cachePolicy.CachePolicyType;
      CachePolicy: {
        Id: string;
        LastModifiedTime: Date;
        CachePolicyConfig: {
          Name: string;
          Comment?: string;
          MinTTL: number;
          DefaultTTL: number;
          MaxTTL: number;
          ParametersInCacheKeyAndForwardedToOrigin: {
            EnableAcceptEncodingGzip: boolean;
            EnableAcceptEncodingBrotli: boolean;
            HeadersConfig:
              | { HeaderBehavior: "none" }
              | {
                  HeaderBehavior: "whitelist";
                  Headers: { Quantity: number; Items?: Array<string> };
                };
            CookiesConfig:
              | { CookieBehavior: "none" | "all" }
              | {
                  CookieBehavior: "whitelist" | "allExcept";
                  Cookies: { Quantity: number; Items?: Array<string> };
                };
            QueryStringsConfig:
              | { QueryStringBehavior: "none" | "all" }
              | {
                  QueryStringBehavior: "whitelist" | "allExcept";
                  QueryStrings: { Quantity: number; Items?: Array<string> };
                };
          };
        };
      };
    }>;
    NextMarker?: string;
    MaxItems: number;
    Quantity: number;
  };
};

/** The input of the method `createConnectionFunction`. */
export type CreateConnectionFunctionInput = {
  Name: string;
  ConnectionFunctionConfig: {
    Comment: string;
    Runtime: connectionFunction.ConnectionFunctionConfigRuntime;
    KeyValueStoreAssociations?: {
      Quantity: number;
      Items?: Array<{ KeyValueStoreARN: string }>;
    };
  };
  ConnectionFunctionCode: Uint8Array;
  Tags?: { Items?: Array<{ Key: string; Value?: string }> };
};

/** What the method `createConnectionFunction` returns. */
export type CreateConnectionFunctionOutput = {
  ConnectionFunctionSummary: {
    Name: string;
    Id: string;
    ConnectionFunctionConfig: {
      Comment: string;
      Runtime: connectionFunction.ConnectionFunctionConfigRuntime;
      KeyValueStoreAssociations?: {
        Quantity: number;
        Items?: Array<{ KeyValueStoreARN: string }>;
      };
    };
    ConnectionFunctionArn: string;
    Status: string;
    Stage: "DEVELOPMENT" | "LIVE";
    CreatedTime: Date;
    LastModifiedTime: Date;
  };
  ETag: string;
  Location: string;
};

/** The input of the method `describeConnectionFunction`. */
export type DescribeConnectionFunctionInput = {
  Identifier: string;
  Stage?: "DEVELOPMENT" | "LIVE";
};

/** What the method `describeConnectionFunction` returns. */
export type DescribeConnectionFunctionOutput = {
  ConnectionFunctionSummary: {
    Name: string;
    Id: string;
    ConnectionFunctionConfig: {
      Comment: string;
      Runtime: connectionFunction.ConnectionFunctionConfigRuntime;
      KeyValueStoreAssociations?: {
        Quantity: number;
        Items?: Array<{ KeyValueStoreARN: string }>;
      };
    };
    ConnectionFunctionArn: string;
    Status: string;
    Stage: "DEVELOPMENT" | "LIVE";
    CreatedTime: Date;
    LastModifiedTime: Date;
  };
  ETag: string;
};

/** The input of the method `getConnectionFunction`. */
export type GetConnectionFunctionInput = {
  Identifier: string;
  Stage?: "DEVELOPMENT" | "LIVE";
};

/** What the method `getConnectionFunction` returns. */
export type GetConnectionFunctionOutput = {
  ConnectionFunctionCode: Uint8Array;
  ETag: string;
  ContentType: string;
};

/** The input of the method `updateConnectionFunction`. */
export type UpdateConnectionFunctionInput = {
  Id: string;
  IfMatch: string;
  ConnectionFunctionConfig: {
    Comment: string;
    Runtime: connectionFunction.ConnectionFunctionConfigRuntime;
    KeyValueStoreAssociations?: {
      Quantity: number;
      Items?: Array<{ KeyValueStoreARN: string }>;
    };
  };
  ConnectionFunctionCode: Uint8Array;
};

/** What the method `updateConnectionFunction` returns. */
export type UpdateConnectionFunctionOutput = {
  ConnectionFunctionSummary: {
    Name: string;
    Id: string;
    ConnectionFunctionConfig: {
      Comment: string;
      Runtime: connectionFunction.ConnectionFunctionConfigRuntime;
      KeyValueStoreAssociations?: {
        Quantity: number;
        Items?: Array<{ KeyValueStoreARN: string }>;
      };
    };
    ConnectionFunctionArn: string;
    Status: string;
    Stage: "DEVELOPMENT" | "LIVE";
    CreatedTime: Date;
    LastModifiedTime: Date;
  };
  ETag: string;
};

/** The input of the method `deleteConnectionFunction`. */
export type DeleteConnectionFunctionInput = { Id: string; IfMatch: string };

/** What the method `deleteConnectionFunction` returns. */
export type DeleteConnectionFunctionOutput = {};

/** The input of the method `publishConnectionFunction`. */
export type PublishConnectionFunctionInput = { Id: string; IfMatch: string };

/** What the method `publishConnectionFunction` returns. */
export type PublishConnectionFunctionOutput = {
  ConnectionFunctionSummary: {
    Name: string;
    Id: string;
    ConnectionFunctionConfig: {
      Comment: string;
      Runtime: connectionFunction.ConnectionFunctionConfigRuntime;
      KeyValueStoreAssociations?: {
        Quantity: number;
        Items?: Array<{ KeyValueStoreARN: string }>;
      };
    };
    ConnectionFunctionArn: string;
    Status: string;
    Stage: "DEVELOPMENT" | "LIVE";
    CreatedTime: Date;
    LastModifiedTime: Date;
  };
};

/** The input of the method `testConnectionFunction`. */
export type TestConnectionFunctionInput = {
  Id: string;
  IfMatch: string;
  Stage?: "DEVELOPMENT" | "LIVE";
  ConnectionObject: Uint8Array;
};

/** What the method `testConnectionFunction` returns. */
export type TestConnectionFunctionOutput = {
  ConnectionFunctionTestResult: {
    ConnectionFunctionSummary: {
      Name: string;
      Id: string;
      ConnectionFunctionConfig: {
        Comment: string;
        Runtime: "cloudfront-js-1.0" | "cloudfront-js-2.0";
        KeyValueStoreAssociations?: {
          Quantity: number;
          Items: Array<{ KeyValueStoreARN: string }>;
        };
      };
      ConnectionFunctionArn: string;
      Status: string;
      Stage: "DEVELOPMENT" | "LIVE";
      CreatedTime: Date;
      LastModifiedTime: Date;
    };
    ComputeUtilization: string;
    ConnectionFunctionExecutionLogs: Array<string>;
    ConnectionFunctionErrorMessage: string;
    ConnectionFunctionOutput: string;
  };
};

/** The input of the method `listConnectionFunctions`. */
export type ListConnectionFunctionsInput = {
  Marker?: string;
  MaxItems?: number;
  Stage?: "DEVELOPMENT" | "LIVE";
};

/** What the method `listConnectionFunctions` returns. */
export type ListConnectionFunctionsOutput = {
  ConnectionFunctions: Array<{
    Name: string;
    Id: string;
    ConnectionFunctionConfig: {
      Runtime: connectionFunction.ConnectionFunctionConfigRuntime;
      KeyValueStoreAssociations?: {
        Quantity: number;
        Items?: Array<{ KeyValueStoreARN: string }>;
      };
    };
    ConnectionFunctionArn: string;
    Stage: "DEVELOPMENT" | "LIVE";
    CreatedTime: Date;
    LastModifiedTime: Date;
  }>;
  NextMarker?: string;
};

/** The input of the method `createConnectionGroup`. */
export type CreateConnectionGroupInput = {
  Name: string;
  Ipv6Enabled?: boolean;
  Tags?: { Items?: Array<{ Key: string; Value?: string }> };
  AnycastIpListId?: string;
  Enabled?: boolean;
  ViewerFallback?: { DistributionId?: string };
};

/** What the method `createConnectionGroup` returns. */
export type CreateConnectionGroupOutput = {
  ConnectionGroup: {
    Id: string;
    Name: string;
    Arn: string;
    CreatedTime: Date;
    LastModifiedTime: Date;
    Tags?: { Items?: Array<{ Key?: string; Value?: string }> };
    Ipv6Enabled: boolean;
    RoutingEndpoint: string;
    AnycastIpListId?: string;
    Status: connectionGroup.ConnectionGroupStatus;
    Enabled: boolean;
    IsDefault: boolean;
    ViewerFallback?: { DistributionId?: string };
  };
  ETag: string;
};

/** The input of the method `getConnectionGroup`. */
export type GetConnectionGroupInput = { Identifier: string };

/** What the method `getConnectionGroup` returns. */
export type GetConnectionGroupOutput = {
  ConnectionGroup: {
    Id: string;
    Name: string;
    Arn: string;
    CreatedTime: Date;
    LastModifiedTime: Date;
    Ipv6Enabled: boolean;
    RoutingEndpoint: string;
    AnycastIpListId?: string;
    Status: connectionGroup.ConnectionGroupStatus;
    Enabled: boolean;
    IsDefault: boolean;
    ViewerFallback?: { DistributionId?: string };
  };
  ETag: string;
};

/** The input of the method `getConnectionGroupByRoutingEndpoint`. */
export type GetConnectionGroupByRoutingEndpointInput = {
  RoutingEndpoint: string;
};

/** What the method `getConnectionGroupByRoutingEndpoint` returns. */
export type GetConnectionGroupByRoutingEndpointOutput = {
  ConnectionGroup: {
    Id: string;
    Name: string;
    Arn: string;
    CreatedTime: Date;
    LastModifiedTime: Date;
    Ipv6Enabled: boolean;
    RoutingEndpoint: string;
    AnycastIpListId?: string;
    Status: connectionGroup.ConnectionGroupStatus;
    Enabled: boolean;
    IsDefault: boolean;
    ViewerFallback?: { DistributionId?: string };
  };
  ETag: string;
};

/** The input of the method `updateConnectionGroup`. */
export type UpdateConnectionGroupInput = {
  Id: string;
  IfMatch: string;
  Ipv6Enabled?: boolean;
  AnycastIpListId?: string;
  Enabled?: boolean;
  ViewerFallback?: { DistributionId?: string };
};

/** What the method `updateConnectionGroup` returns. */
export type UpdateConnectionGroupOutput = {
  ConnectionGroup: {
    Id: string;
    Name: string;
    Arn: string;
    CreatedTime: Date;
    LastModifiedTime: Date;
    Ipv6Enabled: boolean;
    RoutingEndpoint: string;
    AnycastIpListId?: string;
    Status: connectionGroup.ConnectionGroupStatus;
    Enabled: boolean;
    IsDefault: boolean;
    ViewerFallback?: { DistributionId?: string };
  };
  ETag: string;
};

/** The input of the method `deleteConnectionGroup`. */
export type DeleteConnectionGroupInput = { Id: string; IfMatch: string };

/** What the method `deleteConnectionGroup` returns. */
export type DeleteConnectionGroupOutput = {};

/** The input of the method `listConnectionGroups`. */
export type ListConnectionGroupsInput = {
  AssociationFilter?: { AnycastIpListId?: string };
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listConnectionGroups` returns. */
export type ListConnectionGroupsOutput = {
  ConnectionGroups: Array<{
    Id: string;
    Name: string;
    Arn: string;
    RoutingEndpoint: string;
    CreatedTime: Date;
    LastModifiedTime: Date;
    ETag: string;
    AnycastIpListId?: string;
    Enabled: boolean;
    Status: connectionGroup.ConnectionGroupStatus;
    IsDefault: boolean;
    ViewerFallback?: { DistributionId?: string };
  }>;
  NextMarker?: string;
};

/** The input of the method `createContinuousDeploymentPolicy`. */
export type CreateContinuousDeploymentPolicyInput = {
  ContinuousDeploymentPolicyConfig: {
    StagingDistributionDnsNames: { Quantity: number; Items?: Array<string> };
    Enabled: boolean;
    TrafficConfig?:
      | {
          SingleWeightConfig: {
            Weight: number;
            SessionStickinessConfig?: { IdleTTL: number; MaximumTTL: number };
          };
          Type: "SingleWeight";
        }
      | {
          SingleHeaderConfig: { Header: string; Value: string };
          Type: "SingleHeader";
        };
  };
};

/** What the method `createContinuousDeploymentPolicy` returns. */
export type CreateContinuousDeploymentPolicyOutput = {
  ContinuousDeploymentPolicy: {
    Id: string;
    LastModifiedTime: Date;
    ContinuousDeploymentPolicyConfig: {
      StagingDistributionDnsNames: { Quantity: number; Items?: Array<string> };
      Enabled: boolean;
      TrafficConfig?:
        | {
            SingleWeightConfig: {
              Weight: number;
              SessionStickinessConfig?: { IdleTTL: number; MaximumTTL: number };
            };
            Type: "SingleWeight";
          }
        | {
            SingleHeaderConfig: { Header: string; Value: string };
            Type: "SingleHeader";
          };
    };
  };
  ETag: string;
  Location: string;
};

/** The input of the method `getContinuousDeploymentPolicy`. */
export type GetContinuousDeploymentPolicyInput = { Id: string };

/** What the method `getContinuousDeploymentPolicy` returns. */
export type GetContinuousDeploymentPolicyOutput = {
  ContinuousDeploymentPolicy: {
    Id: string;
    LastModifiedTime: Date;
    ContinuousDeploymentPolicyConfig: {
      StagingDistributionDnsNames: { Quantity: number; Items?: Array<string> };
      Enabled: boolean;
      TrafficConfig?:
        | {
            SingleWeightConfig: {
              Weight: number;
              SessionStickinessConfig?: { IdleTTL: number; MaximumTTL: number };
            };
            Type: "SingleWeight";
          }
        | {
            SingleHeaderConfig: { Header: string; Value: string };
            Type: "SingleHeader";
          };
    };
  };
  ETag: string;
};

/** The input of the method `getContinuousDeploymentPolicyConfig`. */
export type GetContinuousDeploymentPolicyConfigInput = { Id: string };

/** What the method `getContinuousDeploymentPolicyConfig` returns. */
export type GetContinuousDeploymentPolicyConfigOutput = {
  ContinuousDeploymentPolicyConfig: {
    StagingDistributionDnsNames: { Quantity: number; Items?: Array<string> };
    Enabled: boolean;
    TrafficConfig?:
      | {
          SingleWeightConfig: {
            Weight: number;
            SessionStickinessConfig?: { IdleTTL: number; MaximumTTL: number };
          };
          Type: "SingleWeight";
        }
      | {
          SingleHeaderConfig: { Header: string; Value: string };
          Type: "SingleHeader";
        };
  };
  ETag: string;
};

/** The input of the method `updateContinuousDeploymentPolicy`. */
export type UpdateContinuousDeploymentPolicyInput = {
  Id: string;
  IfMatch: string;
  ContinuousDeploymentPolicyConfig: {
    StagingDistributionDnsNames: { Quantity: number; Items?: Array<string> };
    Enabled: boolean;
    TrafficConfig?:
      | {
          SingleWeightConfig: {
            Weight: number;
            SessionStickinessConfig?: { IdleTTL: number; MaximumTTL: number };
          };
          Type: "SingleWeight";
        }
      | {
          SingleHeaderConfig: { Header: string; Value: string };
          Type: "SingleHeader";
        };
  };
};

/** What the method `updateContinuousDeploymentPolicy` returns. */
export type UpdateContinuousDeploymentPolicyOutput = {
  ContinuousDeploymentPolicy: {
    Id: string;
    LastModifiedTime: Date;
    ContinuousDeploymentPolicyConfig: {
      StagingDistributionDnsNames: { Quantity: number; Items?: Array<string> };
      Enabled: boolean;
      TrafficConfig?:
        | {
            SingleWeightConfig: {
              Weight: number;
              SessionStickinessConfig?: { IdleTTL: number; MaximumTTL: number };
            };
            Type: "SingleWeight";
          }
        | {
            SingleHeaderConfig: { Header: string; Value: string };
            Type: "SingleHeader";
          };
    };
  };
  ETag: string;
};

/** The input of the method `deleteContinuousDeploymentPolicy`. */
export type DeleteContinuousDeploymentPolicyInput = {
  Id: string;
  IfMatch: string;
};

/** What the method `deleteContinuousDeploymentPolicy` returns. */
export type DeleteContinuousDeploymentPolicyOutput = {};

/** The input of the method `listContinuousDeploymentPolicies`. */
export type ListContinuousDeploymentPoliciesInput = {
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listContinuousDeploymentPolicies` returns. */
export type ListContinuousDeploymentPoliciesOutput = {
  ContinuousDeploymentPolicyList: {
    NextMarker?: string;
    MaxItems: number;
    Quantity: number;
    Items: Array<{
      ContinuousDeploymentPolicy: {
        Id: string;
        LastModifiedTime: Date;
        ContinuousDeploymentPolicyConfig: {
          StagingDistributionDnsNames: {
            Quantity: number;
            Items?: Array<string>;
          };
          Enabled: boolean;
          TrafficConfig?:
            | {
                SingleWeightConfig: {
                  Weight: number;
                  SessionStickinessConfig?: {
                    IdleTTL: number;
                    MaximumTTL: number;
                  };
                };
                Type: "SingleWeight";
              }
            | {
                SingleHeaderConfig: { Header: string; Value: string };
                Type: "SingleHeader";
              };
        };
      };
    }>;
  };
};

/** The input of the method `createInvalidationForDistributionTenant`. */
export type CreateInvalidationForDistributionTenantInput = {
  Id: string;
  InvalidationBatch: {
    Paths: { Quantity: number; Items?: Array<string> };
    CallerReference: string;
  };
};

/** What the method `createInvalidationForDistributionTenant` returns. */
export type CreateInvalidationForDistributionTenantOutput = {
  Location: string;
  Invalidation: {
    Id: string;
    Status: string;
    CreateTime: Date;
    InvalidationBatch: {
      Paths: { Quantity: number; Items?: Array<string> };
      CallerReference: string;
    };
  };
};

/** The input of the method `getInvalidationForDistributionTenant`. */
export type GetInvalidationForDistributionTenantInput = {
  DistributionTenantId: string;
  Id: string;
};

/** What the method `getInvalidationForDistributionTenant` returns. */
export type GetInvalidationForDistributionTenantOutput = {
  Invalidation: {
    Id: string;
    Status: string;
    CreateTime: Date;
    InvalidationBatch: {
      Paths: { Quantity: number; Items?: Array<string> };
      CallerReference: string;
    };
  };
};

/** The input of the method `listInvalidationsForDistributionTenant`. */
export type ListInvalidationsForDistributionTenantInput = {
  Id: string;
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listInvalidationsForDistributionTenant` returns. */
export type ListInvalidationsForDistributionTenantOutput = {
  InvalidationList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items?: Array<{ Id: string; CreateTime: Date; Status: string }>;
  };
};

/** The input of the method `createDistributionTenant`. */
export type CreateDistributionTenantInput = {
  DistributionId: string;
  Name: string;
  Tags?: { Items?: Array<{ Key: string; Value?: string }> };
  Domains: Array<{
    Domain: string;
    ServeOn?: distributionTenant.DistributionTenantDomainsServeOn;
  }>;
  Customizations?: {
    WebAcl?: { Action: "override"; Arn: string } | { Action: "disable" };
    Certificate?: { Arn: string };
    GeoRestrictions?:
      | { RestrictionType: "blacklist" | "none"; Locations?: Array<string> }
      | { RestrictionType: "whitelist"; Locations: Array<string> };
  };
  Parameters?: Array<{ Name: string; Value: string }>;
  ConnectionGroupId?: string;
  ManagedCertificateRequest?: {
    ValidationTokenHost: distributionTenant.DistributionTenantManagedCertificateRequestValidationTokenHost;
    PrimaryDomainName?: string;
    CertificateTransparencyLoggingPreference?: distributionTenant.DistributionTenantManagedCertificateRequestCertificateTransparencyLoggingPreference;
  };
  Enabled?: boolean;
  OnDomainTakeover?: distributionTenant.DistributionTenantOnDomainTakeover;
};

/** What the method `createDistributionTenant` returns. */
export type CreateDistributionTenantOutput = {
  DistributionTenant: {
    Id: string;
    DistributionId: string;
    Name: string;
    Arn: string;
    Domains?: Array<{
      Domain: string;
      ServeOn: distributionTenant.DistributionTenantDomainsServeOn;
      Status: distributionTenant.DistributionTenantDomainsStatus;
    }>;
    Tags?: { Items?: Array<{ Key?: string; Value?: string }> };
    Customizations?: {
      WebAcl?: {
        Action?: distributionTenant.DistributionTenantCustomizationsWebAclAction;
        Arn?: string;
      };
      Certificate?: { Arn: string };
      GeoRestrictions?: {
        RestrictionType: distributionTenant.DistributionTenantCustomizationsGeoRestrictionsRestrictionType;
        Locations?: Array<string>;
      };
    };
    Parameters?: Array<{ Name: string; Value: string }>;
    ConnectionGroupId: string;
    CreatedTime: Date;
    LastModifiedTime: Date;
    Enabled: boolean;
    Status: distributionTenant.DistributionTenantStatus;
  };
  ETag: string;
};

/** The input of the method `getDistributionTenant`. */
export type GetDistributionTenantInput = { Identifier: string };

/** What the method `getDistributionTenant` returns. */
export type GetDistributionTenantOutput = {
  DistributionTenant: {
    Id: string;
    DistributionId: string;
    Name: string;
    Arn: string;
    Domains?: Array<{
      Domain: string;
      ServeOn: distributionTenant.DistributionTenantDomainsServeOn;
      Status: distributionTenant.DistributionTenantDomainsStatus;
    }>;
    Customizations?: {
      WebAcl?: {
        Action?: distributionTenant.DistributionTenantCustomizationsWebAclAction;
        Arn?: string;
      };
      Certificate?: { Arn: string };
      GeoRestrictions?: {
        RestrictionType: distributionTenant.DistributionTenantCustomizationsGeoRestrictionsRestrictionType;
        Locations?: Array<string>;
      };
    };
    Parameters?: Array<{ Name: string; Value: string }>;
    ConnectionGroupId: string;
    CreatedTime: Date;
    LastModifiedTime: Date;
    Enabled: boolean;
    Status: distributionTenant.DistributionTenantStatus;
  };
  ETag: string;
};

/** The input of the method `getDistributionTenantByDomain`. */
export type GetDistributionTenantByDomainInput = { Domain: string };

/** What the method `getDistributionTenantByDomain` returns. */
export type GetDistributionTenantByDomainOutput = {
  DistributionTenant: {
    Id: string;
    DistributionId: string;
    Name: string;
    Arn: string;
    Domains?: Array<{
      Domain: string;
      ServeOn: distributionTenant.DistributionTenantDomainsServeOn;
      Status: distributionTenant.DistributionTenantDomainsStatus;
    }>;
    Customizations?: {
      WebAcl?: {
        Action?: distributionTenant.DistributionTenantCustomizationsWebAclAction;
        Arn?: string;
      };
      Certificate?: { Arn: string };
      GeoRestrictions?: {
        RestrictionType: distributionTenant.DistributionTenantCustomizationsGeoRestrictionsRestrictionType;
        Locations?: Array<string>;
      };
    };
    Parameters?: Array<{ Name: string; Value: string }>;
    ConnectionGroupId: string;
    CreatedTime: Date;
    LastModifiedTime: Date;
    Enabled: boolean;
    Status: distributionTenant.DistributionTenantStatus;
  };
  ETag: string;
};

/** The input of the method `updateDistributionTenant`. */
export type UpdateDistributionTenantInput = {
  Id: string;
  IfMatch: string;
  DistributionId?: string;
  Domains?: Array<{
    Domain: string;
    ServeOn?: distributionTenant.DistributionTenantDomainsServeOn;
  }>;
  Customizations?: {
    WebAcl?: { Action: "override"; Arn: string } | { Action: "disable" };
    Certificate?: { Arn: string };
    GeoRestrictions?:
      | { RestrictionType: "blacklist" | "none"; Locations?: Array<string> }
      | { RestrictionType: "whitelist"; Locations: Array<string> };
  };
  Parameters?: Array<{ Name: string; Value: string }>;
  ConnectionGroupId?: string;
  ManagedCertificateRequest?: {
    ValidationTokenHost: distributionTenant.DistributionTenantManagedCertificateRequestValidationTokenHost;
    PrimaryDomainName?: string;
    CertificateTransparencyLoggingPreference?: distributionTenant.DistributionTenantManagedCertificateRequestCertificateTransparencyLoggingPreference;
  };
  Enabled?: boolean;
  OnDomainTakeover?: distributionTenant.DistributionTenantOnDomainTakeover;
};

/** What the method `updateDistributionTenant` returns. */
export type UpdateDistributionTenantOutput = {
  DistributionTenant: {
    Id: string;
    DistributionId: string;
    Name: string;
    Arn: string;
    Domains?: Array<{
      Domain: string;
      ServeOn: distributionTenant.DistributionTenantDomainsServeOn;
      Status: distributionTenant.DistributionTenantDomainsStatus;
    }>;
    Customizations?: {
      WebAcl?: {
        Action?: distributionTenant.DistributionTenantCustomizationsWebAclAction;
        Arn?: string;
      };
      Certificate?: { Arn: string };
      GeoRestrictions?: {
        RestrictionType: distributionTenant.DistributionTenantCustomizationsGeoRestrictionsRestrictionType;
        Locations?: Array<string>;
      };
    };
    Parameters?: Array<{ Name: string; Value: string }>;
    ConnectionGroupId: string;
    CreatedTime: Date;
    LastModifiedTime: Date;
    Enabled: boolean;
    Status: distributionTenant.DistributionTenantStatus;
  };
  ETag: string;
};

/** The input of the method `deleteDistributionTenant`. */
export type DeleteDistributionTenantInput = { Id: string; IfMatch: string };

/** What the method `deleteDistributionTenant` returns. */
export type DeleteDistributionTenantOutput = {};

/** The input of the method `listDistributionTenants`. */
export type ListDistributionTenantsInput = {
  AssociationFilter?: { DistributionId?: string; ConnectionGroupId?: string };
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listDistributionTenants` returns. */
export type ListDistributionTenantsOutput = {
  DistributionTenantList: Array<{
    Id: string;
    DistributionId: string;
    Name: string;
    Arn: string;
    Domains?: Array<{
      Domain: string;
      ServeOn: distributionTenant.DistributionTenantDomainsServeOn;
      Status: distributionTenant.DistributionTenantDomainsStatus;
    }>;
    ConnectionGroupId: string;
    Customizations?: {
      WebAcl?: {
        Action?: distributionTenant.DistributionTenantCustomizationsWebAclAction;
        Arn?: string;
      };
      Certificate?: { Arn: string };
      GeoRestrictions?: {
        RestrictionType: distributionTenant.DistributionTenantCustomizationsGeoRestrictionsRestrictionType;
        Locations?: Array<string>;
      };
    };
    CreatedTime: Date;
    LastModifiedTime: Date;
    ETag: string;
    Enabled: boolean;
    Status: distributionTenant.DistributionTenantStatus;
  }>;
  NextMarker?: string;
};

/** The input of the method `listDistributionTenantsByCustomization`. */
export type ListDistributionTenantsByCustomizationInput = {
  WebACLArn?: string;
  CertificateArn?: string;
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listDistributionTenantsByCustomization` returns. */
export type ListDistributionTenantsByCustomizationOutput = {
  DistributionTenantList: Array<{
    Id: string;
    DistributionId: string;
    Name: string;
    Arn: string;
    Domains?: Array<{
      Domain: string;
      ServeOn: distributionTenant.DistributionTenantDomainsServeOn;
      Status: distributionTenant.DistributionTenantDomainsStatus;
    }>;
    ConnectionGroupId: string;
    Customizations?: {
      WebAcl?: {
        Action?: distributionTenant.DistributionTenantCustomizationsWebAclAction;
        Arn?: string;
      };
      Certificate?: { Arn: string };
      GeoRestrictions?: {
        RestrictionType: distributionTenant.DistributionTenantCustomizationsGeoRestrictionsRestrictionType;
        Locations?: Array<string>;
      };
    };
    CreatedTime: Date;
    LastModifiedTime: Date;
    ETag: string;
    Enabled: boolean;
    Status: distributionTenant.DistributionTenantStatus;
  }>;
  NextMarker?: string;
};

/** The input of the method `associateDistributionTenantWebACL`. */
export type AssociateDistributionTenantWebACLInput = {
  Id: string;
  WebACLArn: string;
  IfMatch: string;
};

/** What the method `associateDistributionTenantWebACL` returns. */
export type AssociateDistributionTenantWebACLOutput = {
  Id: string;
  WebACLArn?: string;
  ETag: string;
};

/** The input of the method `disassociateDistributionTenantWebACL`. */
export type DisassociateDistributionTenantWebACLInput = {
  Id: string;
  IfMatch: string;
};

/** What the method `disassociateDistributionTenantWebACL` returns. */
export type DisassociateDistributionTenantWebACLOutput = {
  Id: string;
  ETag: string;
};

/** The input of the method `getManagedCertificateDetails`. */
export type GetManagedCertificateDetailsInput = { Identifier: string };

/** What the method `getManagedCertificateDetails` returns. */
export type GetManagedCertificateDetailsOutput = {
  ManagedCertificateDetails: {
    CertificateArn: string;
    CertificateStatus:
      | "pending-validation"
      | "issued"
      | "inactive"
      | "expired"
      | "validation-timed-out"
      | "revoked"
      | "failed";
    ValidationTokenHost: "cloudfront" | "self-hosted";
    ValidationTokenDetails: Array<{
      Domain: string;
      RedirectFrom: string;
      RedirectTo: string;
    }>;
  };
};

/** The input of the method `verifyDnsConfiguration`. */
export type VerifyDnsConfigurationInput = {
  Identifier: string;
  Domain: string;
};

/** What the method `verifyDnsConfiguration` returns. */
export type VerifyDnsConfigurationOutput = {
  DnsConfigurationList: Array<{
    Domain: string;
    Status:
      "valid-configuration" | "invalid-configuration" | "unknown-configuration";
    Reason: string;
  }>;
};

/** The input of the method `listDomainConflicts`. */
export type ListDomainConflictsInput = {
  Domain: string;
  DomainControlValidationResource: {
    DistributionTenantId?: string;
    DistributionId?: string;
  };
  MaxItems?: number;
  Marker?: string;
};

/** What the method `listDomainConflicts` returns. */
export type ListDomainConflictsOutput = {
  DomainConflicts: Array<{
    Domain: string;
    ResourceType: "distribution" | "distribution-tenant";
    ResourceId: string;
    AccountId: string;
  }>;
  NextMarker?: string;
};

/** The input of the method `updateDomainAssociation`. */
export type UpdateDomainAssociationInput = {
  Domain: string;
  TargetResource: { DistributionTenantId?: string; DistributionId?: string };
  IfMatch?: string;
};

/** What the method `updateDomainAssociation` returns. */
export type UpdateDomainAssociationOutput = {
  Domain: string;
  ResourceId: string;
  ETag: string;
};

/** The input of the method `createDistribution`. */
export type CreateDistributionInput = {
  DistributionConfig: {
    CallerReference: string;
    Aliases?: { Quantity: number; Items?: Array<string> };
    DefaultRootObject?: string;
    Origins: {
      Quantity: number;
      Items: Array<{
        Id: string;
        DomainName: string;
        OriginPath?: string;
        CustomHeaders?: {
          Quantity: number;
          Items?: Array<{ HeaderName: string; HeaderValue: string }>;
        };
        S3OriginConfig?: {
          OriginAccessIdentity: string;
          OriginReadTimeout?: number;
        };
        CustomOriginConfig?: {
          HTTPPort: number;
          HTTPSPort: number;
          OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
          OriginSslProtocols?: {
            Quantity: number;
            Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
          };
          OriginReadTimeout?: number;
          OriginKeepaliveTimeout?: number;
          IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
          OriginMtlsConfig?: { ClientCertificateArn: string };
          OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
        };
        VpcOriginConfig?: {
          VpcOriginId: string;
          OwnerAccountId?: string;
          OriginReadTimeout?: number;
          OriginKeepaliveTimeout?: number;
          OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
        };
        ConnectionAttempts?: number;
        ConnectionTimeout?: number;
        ResponseCompletionTimeout?: number;
        OriginShield?: { Enabled: boolean; OriginShieldRegion?: string };
        OriginAccessControlId?: string;
      }>;
    };
    OriginGroups?: {
      Quantity: number;
      Items?: Array<{
        Id: string;
        FailoverCriteria: {
          StatusCodes: { Quantity: number; Items: Array<number> };
        };
        Members: { Quantity: number; Items: Array<{ OriginId: string }> };
        SelectionCriteria?: distribution.DistributionOriginGroupsItemsSelectionCriteria;
      }>;
    };
    DefaultCacheBehavior: {
      TargetOriginId: string;
      TrustedSigners?: {
        Enabled: boolean;
        Quantity: number;
        Items?: Array<string>;
      };
      TrustedKeyGroups?: {
        Enabled: boolean;
        Quantity: number;
        Items?: Array<string>;
      };
      ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
      AllowedMethods?: {
        Quantity: number;
        Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
        CachedMethods?: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
        };
      };
      SmoothStreaming?: boolean;
      Compress?: boolean;
      LambdaFunctionAssociations?: {
        Quantity: number;
        Items?: Array<{
          LambdaFunctionARN: string;
          EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
          IncludeBody?: boolean;
        }>;
      };
      FunctionAssociations?: {
        Quantity: number;
        Items?: Array<{
          FunctionARN: string;
          EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
        }>;
      };
      FieldLevelEncryptionId?: string;
      RealtimeLogConfigArn?: string;
      CachePolicyId?: string;
      OriginRequestPolicyId?: string;
      ResponseHeadersPolicyId?: string;
      GrpcConfig?: { Enabled: boolean };
      ForwardedValues?: {
        QueryString: boolean;
        Cookies: {
          Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
          WhitelistedNames?: { Quantity: number; Items?: Array<string> };
        };
        Headers?: { Quantity: number; Items?: Array<string> };
        QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
      };
      MinTTL?: number;
      DefaultTTL?: number;
      MaxTTL?: number;
    };
    CacheBehaviors?: {
      Quantity: number;
      Items?: Array<{
        PathPattern: string;
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
        AllowedMethods?: {
          Quantity: number;
          Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress?: boolean;
        LambdaFunctionAssociations?: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations?: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId?: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig?: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      }>;
    };
    CustomErrorResponses?: {
      Quantity: number;
      Items?: Array<{
        ErrorCode: number;
        ResponsePagePath?: string;
        ResponseCode?: string;
        ErrorCachingMinTTL?: number;
      }>;
    };
    Comment: string;
    Logging?: {
      Enabled?: boolean;
      IncludeCookies?: boolean;
      Bucket?: string;
      Prefix?: string;
    };
    PriceClass?: distribution.DistributionPriceClass;
    Enabled: boolean;
    ViewerCertificate?: {
      CloudFrontDefaultCertificate?: boolean;
      IAMCertificateId?: string;
      ACMCertificateArn?: string;
      SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
      MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
      Certificate?: string;
      CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
    };
    Restrictions?: {
      GeoRestriction: {
        RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
        Quantity: number;
        Items?: Array<string>;
      };
    };
    WebACLId?: string;
    HttpVersion?: distribution.DistributionHttpVersion;
    IsIPV6Enabled?: boolean;
    ContinuousDeploymentPolicyId?: string;
    Staging?: boolean;
    AnycastIpListId?: string;
    TenantConfig?: {
      ParameterDefinitions?: Array<{
        Name: string;
        Definition: {
          StringSchema?: {
            Comment?: string;
            DefaultValue?: string;
            Required: boolean;
          };
        };
      }>;
    };
    ConnectionMode?: distribution.DistributionConnectionMode;
    ViewerMtlsConfig?: {
      Mode?: distribution.DistributionViewerMtlsConfigMode;
      TrustStoreConfig?: {
        TrustStoreId: string;
        AdvertiseTrustStoreCaNames?: boolean;
        IgnoreCertificateExpiry?: boolean;
      };
    };
    ConnectionFunctionAssociation?: { Id: string };
    CacheTagConfig?: { HeaderName: string };
  };
};

/** What the method `createDistribution` returns. */
export type CreateDistributionOutput = {
  Distribution: {
    Id: string;
    ARN: string;
    Status: string;
    LastModifiedTime: Date;
    InProgressInvalidationBatches: number;
    DomainName: string;
    ActiveTrustedSigners: {
      Enabled: boolean;
      Quantity: number;
      Items: Array<{
        AwsAccountNumber: string;
        KeyPairIds: { Quantity: number; Items: Array<string> };
      }>;
    };
    ActiveTrustedKeyGroups: {
      Enabled: boolean;
      Quantity: number;
      Items: Array<{
        KeyGroupId: string;
        KeyPairIds: { Quantity: number; Items: Array<string> };
      }>;
    };
    AliasICPRecordals?: Array<{
      CNAME: string;
      ICPRecordalStatus: distribution.DistributionAliasICPRecordalsICPRecordalStatus;
    }>;
    DistributionConfig: {
      CallerReference: string;
      Aliases?: { Quantity: number; Items?: Array<string> };
      DefaultRootObject: string;
      Origins: {
        Quantity: number;
        Items: Array<{
          Id: string;
          DomainName: string;
          OriginPath: string;
          CustomHeaders: {
            Quantity: number;
            Items?: Array<{ HeaderName: string; HeaderValue: string }>;
          };
          S3OriginConfig?: {
            OriginAccessIdentity: string;
            OriginReadTimeout: number;
          };
          CustomOriginConfig: {
            HTTPPort: number;
            HTTPSPort: number;
            OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
            OriginSslProtocols: {
              Quantity: number;
              Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
            };
            OriginReadTimeout: number;
            OriginKeepaliveTimeout: number;
            IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
            OriginMtlsConfig?: { ClientCertificateArn: string };
            OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
          };
          VpcOriginConfig?: {
            VpcOriginId: string;
            OwnerAccountId?: string;
            OriginReadTimeout?: number;
            OriginKeepaliveTimeout?: number;
            OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
          };
          ConnectionAttempts: number;
          ConnectionTimeout: number;
          ResponseCompletionTimeout?: number;
          OriginShield: { Enabled: boolean; OriginShieldRegion?: string };
          OriginAccessControlId: string;
        }>;
      };
      OriginGroups: {
        Quantity: number;
        Items?: Array<{
          Id: string;
          FailoverCriteria: {
            StatusCodes: { Quantity: number; Items: Array<number> };
          };
          Members: { Quantity: number; Items: Array<{ OriginId: string }> };
          SelectionCriteria: distribution.DistributionOriginGroupsItemsSelectionCriteria;
        }>;
      };
      DefaultCacheBehavior: {
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
        AllowedMethods: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress: boolean;
        LambdaFunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      };
      CacheBehaviors: {
        Quantity: number;
        Items?: Array<{
          PathPattern: string;
          TargetOriginId: string;
          TrustedSigners?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          TrustedKeyGroups?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
          AllowedMethods: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
            CachedMethods?: {
              Quantity: number;
              Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
            };
          };
          SmoothStreaming?: boolean;
          Compress?: boolean;
          LambdaFunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              LambdaFunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
              IncludeBody?: boolean;
            }>;
          };
          FunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              FunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
            }>;
          };
          FieldLevelEncryptionId?: string;
          RealtimeLogConfigArn?: string;
          CachePolicyId?: string;
          OriginRequestPolicyId?: string;
          ResponseHeadersPolicyId?: string;
          GrpcConfig?: { Enabled: boolean };
          ForwardedValues?: {
            QueryString: boolean;
            Cookies: {
              Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
              WhitelistedNames?: { Quantity: number; Items?: Array<string> };
            };
            Headers?: { Quantity: number; Items?: Array<string> };
            QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
          };
          MinTTL?: number;
          DefaultTTL?: number;
          MaxTTL?: number;
        }>;
      };
      CustomErrorResponses: {
        Quantity: number;
        Items?: Array<{
          ErrorCode: number;
          ResponsePagePath: string;
          ResponseCode: string;
          ErrorCachingMinTTL?: number;
        }>;
      };
      Comment: string;
      Logging: {
        Enabled?: boolean;
        IncludeCookies?: boolean;
        Bucket?: string;
        Prefix?: string;
      };
      PriceClass?: distribution.DistributionPriceClass;
      Enabled: boolean;
      ViewerCertificate: {
        CloudFrontDefaultCertificate?: boolean;
        IAMCertificateId?: string;
        ACMCertificateArn?: string;
        SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
        MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
        Certificate?: string;
        CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
      };
      Restrictions: {
        GeoRestriction: {
          RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
          Quantity: number;
          Items?: Array<string>;
        };
      };
      WebACLId: string;
      HttpVersion: distribution.DistributionHttpVersion;
      IsIPV6Enabled?: boolean;
      ContinuousDeploymentPolicyId?: string;
      Staging?: boolean;
      AnycastIpListId?: string;
      TenantConfig?: {
        ParameterDefinitions?: Array<{
          Name: string;
          Definition: {
            StringSchema?: {
              Comment?: string;
              DefaultValue?: string;
              Required: boolean;
            };
          };
        }>;
      };
      ConnectionMode?: distribution.DistributionConnectionMode;
      ViewerMtlsConfig?: {
        Mode?: distribution.DistributionViewerMtlsConfigMode;
        TrustStoreConfig?: {
          TrustStoreId: string;
          AdvertiseTrustStoreCaNames?: boolean;
          IgnoreCertificateExpiry?: boolean;
        };
      };
      ConnectionFunctionAssociation?: { Id: string };
      CacheTagConfig?: { HeaderName: string };
    };
  };
  ETag: string;
  Location: string;
};

/** The input of the method `createDistributionWithTags`. */
export type CreateDistributionWithTagsInput = {
  DistributionConfigWithTags: {
    DistributionConfig: {
      CallerReference: string;
      Aliases?: { Quantity: number; Items?: Array<string> };
      DefaultRootObject?: string;
      Origins: {
        Quantity: number;
        Items: Array<{
          Id: string;
          DomainName: string;
          OriginPath?: string;
          CustomHeaders?: {
            Quantity: number;
            Items?: Array<{ HeaderName: string; HeaderValue: string }>;
          };
          S3OriginConfig?: {
            OriginAccessIdentity: string;
            OriginReadTimeout?: number;
          };
          CustomOriginConfig?: {
            HTTPPort: number;
            HTTPSPort: number;
            OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
            OriginSslProtocols?: {
              Quantity: number;
              Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
            };
            OriginReadTimeout?: number;
            OriginKeepaliveTimeout?: number;
            IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
            OriginMtlsConfig?: { ClientCertificateArn: string };
            OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
          };
          VpcOriginConfig?: {
            VpcOriginId: string;
            OwnerAccountId?: string;
            OriginReadTimeout?: number;
            OriginKeepaliveTimeout?: number;
            OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
          };
          ConnectionAttempts?: number;
          ConnectionTimeout?: number;
          ResponseCompletionTimeout?: number;
          OriginShield?: { Enabled: boolean; OriginShieldRegion?: string };
          OriginAccessControlId?: string;
        }>;
      };
      OriginGroups?: {
        Quantity: number;
        Items?: Array<{
          Id: string;
          FailoverCriteria: {
            StatusCodes: { Quantity: number; Items: Array<number> };
          };
          Members: { Quantity: number; Items: Array<{ OriginId: string }> };
          SelectionCriteria?: distribution.DistributionOriginGroupsItemsSelectionCriteria;
        }>;
      };
      DefaultCacheBehavior: {
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
        AllowedMethods?: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress?: boolean;
        LambdaFunctionAssociations?: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations?: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId?: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig?: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      };
      CacheBehaviors?: {
        Quantity: number;
        Items?: Array<{
          PathPattern: string;
          TargetOriginId: string;
          TrustedSigners?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          TrustedKeyGroups?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
          AllowedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
            CachedMethods?: {
              Quantity: number;
              Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
            };
          };
          SmoothStreaming?: boolean;
          Compress?: boolean;
          LambdaFunctionAssociations?: {
            Quantity: number;
            Items?: Array<{
              LambdaFunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
              IncludeBody?: boolean;
            }>;
          };
          FunctionAssociations?: {
            Quantity: number;
            Items?: Array<{
              FunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
            }>;
          };
          FieldLevelEncryptionId?: string;
          RealtimeLogConfigArn?: string;
          CachePolicyId?: string;
          OriginRequestPolicyId?: string;
          ResponseHeadersPolicyId?: string;
          GrpcConfig?: { Enabled: boolean };
          ForwardedValues?: {
            QueryString: boolean;
            Cookies: {
              Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
              WhitelistedNames?: { Quantity: number; Items?: Array<string> };
            };
            Headers?: { Quantity: number; Items?: Array<string> };
            QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
          };
          MinTTL?: number;
          DefaultTTL?: number;
          MaxTTL?: number;
        }>;
      };
      CustomErrorResponses?: {
        Quantity: number;
        Items?: Array<{
          ErrorCode: number;
          ResponsePagePath?: string;
          ResponseCode?: string;
          ErrorCachingMinTTL?: number;
        }>;
      };
      Comment: string;
      Logging?: {
        Enabled?: boolean;
        IncludeCookies?: boolean;
        Bucket?: string;
        Prefix?: string;
      };
      PriceClass?: distribution.DistributionPriceClass;
      Enabled: boolean;
      ViewerCertificate?: {
        CloudFrontDefaultCertificate?: boolean;
        IAMCertificateId?: string;
        ACMCertificateArn?: string;
        SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
        MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
        Certificate?: string;
        CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
      };
      Restrictions?: {
        GeoRestriction: {
          RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
          Quantity: number;
          Items?: Array<string>;
        };
      };
      WebACLId?: string;
      HttpVersion?: distribution.DistributionHttpVersion;
      IsIPV6Enabled?: boolean;
      ContinuousDeploymentPolicyId?: string;
      Staging?: boolean;
      AnycastIpListId?: string;
      TenantConfig?: {
        ParameterDefinitions?: Array<{
          Name: string;
          Definition: {
            StringSchema?: {
              Comment?: string;
              DefaultValue?: string;
              Required: boolean;
            };
          };
        }>;
      };
      ConnectionMode?: distribution.DistributionConnectionMode;
      ViewerMtlsConfig?: {
        Mode?: distribution.DistributionViewerMtlsConfigMode;
        TrustStoreConfig?: {
          TrustStoreId: string;
          AdvertiseTrustStoreCaNames?: boolean;
          IgnoreCertificateExpiry?: boolean;
        };
      };
      ConnectionFunctionAssociation?: { Id: string };
      CacheTagConfig?: { HeaderName: string };
    };
    Tags: { Items?: Array<{ Key: string; Value?: string }> };
  };
};

/** What the method `createDistributionWithTags` returns. */
export type CreateDistributionWithTagsOutput = {
  Distribution: {
    Id: string;
    ARN: string;
    Status: string;
    LastModifiedTime: Date;
    InProgressInvalidationBatches: number;
    DomainName: string;
    ActiveTrustedSigners: {
      Enabled: boolean;
      Quantity: number;
      Items: Array<{
        AwsAccountNumber: string;
        KeyPairIds: { Quantity: number; Items: Array<string> };
      }>;
    };
    ActiveTrustedKeyGroups: {
      Enabled: boolean;
      Quantity: number;
      Items: Array<{
        KeyGroupId: string;
        KeyPairIds: { Quantity: number; Items: Array<string> };
      }>;
    };
    AliasICPRecordals?: Array<{
      CNAME: string;
      ICPRecordalStatus: distribution.DistributionAliasICPRecordalsICPRecordalStatus;
    }>;
    DistributionConfig: {
      CallerReference: string;
      Aliases?: { Quantity: number; Items?: Array<string> };
      DefaultRootObject: string;
      Origins: {
        Quantity: number;
        Items: Array<{
          Id: string;
          DomainName: string;
          OriginPath: string;
          CustomHeaders: {
            Quantity: number;
            Items?: Array<{ HeaderName: string; HeaderValue: string }>;
          };
          S3OriginConfig?: {
            OriginAccessIdentity: string;
            OriginReadTimeout: number;
          };
          CustomOriginConfig: {
            HTTPPort: number;
            HTTPSPort: number;
            OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
            OriginSslProtocols: {
              Quantity: number;
              Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
            };
            OriginReadTimeout: number;
            OriginKeepaliveTimeout: number;
            IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
            OriginMtlsConfig?: { ClientCertificateArn: string };
            OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
          };
          VpcOriginConfig?: {
            VpcOriginId: string;
            OwnerAccountId?: string;
            OriginReadTimeout?: number;
            OriginKeepaliveTimeout?: number;
            OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
          };
          ConnectionAttempts: number;
          ConnectionTimeout: number;
          ResponseCompletionTimeout?: number;
          OriginShield: { Enabled: boolean; OriginShieldRegion?: string };
          OriginAccessControlId: string;
        }>;
      };
      OriginGroups: {
        Quantity: number;
        Items?: Array<{
          Id: string;
          FailoverCriteria: {
            StatusCodes: { Quantity: number; Items: Array<number> };
          };
          Members: { Quantity: number; Items: Array<{ OriginId: string }> };
          SelectionCriteria: distribution.DistributionOriginGroupsItemsSelectionCriteria;
        }>;
      };
      DefaultCacheBehavior: {
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
        AllowedMethods: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress: boolean;
        LambdaFunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      };
      CacheBehaviors: {
        Quantity: number;
        Items?: Array<{
          PathPattern: string;
          TargetOriginId: string;
          TrustedSigners?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          TrustedKeyGroups?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
          AllowedMethods: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
            CachedMethods?: {
              Quantity: number;
              Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
            };
          };
          SmoothStreaming?: boolean;
          Compress?: boolean;
          LambdaFunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              LambdaFunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
              IncludeBody?: boolean;
            }>;
          };
          FunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              FunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
            }>;
          };
          FieldLevelEncryptionId?: string;
          RealtimeLogConfigArn?: string;
          CachePolicyId?: string;
          OriginRequestPolicyId?: string;
          ResponseHeadersPolicyId?: string;
          GrpcConfig?: { Enabled: boolean };
          ForwardedValues?: {
            QueryString: boolean;
            Cookies: {
              Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
              WhitelistedNames?: { Quantity: number; Items?: Array<string> };
            };
            Headers?: { Quantity: number; Items?: Array<string> };
            QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
          };
          MinTTL?: number;
          DefaultTTL?: number;
          MaxTTL?: number;
        }>;
      };
      CustomErrorResponses: {
        Quantity: number;
        Items?: Array<{
          ErrorCode: number;
          ResponsePagePath: string;
          ResponseCode: string;
          ErrorCachingMinTTL?: number;
        }>;
      };
      Comment: string;
      Logging: {
        Enabled?: boolean;
        IncludeCookies?: boolean;
        Bucket?: string;
        Prefix?: string;
      };
      PriceClass?: distribution.DistributionPriceClass;
      Enabled: boolean;
      ViewerCertificate: {
        CloudFrontDefaultCertificate?: boolean;
        IAMCertificateId?: string;
        ACMCertificateArn?: string;
        SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
        MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
        Certificate?: string;
        CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
      };
      Restrictions: {
        GeoRestriction: {
          RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
          Quantity: number;
          Items?: Array<string>;
        };
      };
      WebACLId: string;
      HttpVersion: distribution.DistributionHttpVersion;
      IsIPV6Enabled?: boolean;
      ContinuousDeploymentPolicyId?: string;
      Staging?: boolean;
      AnycastIpListId?: string;
      TenantConfig?: {
        ParameterDefinitions?: Array<{
          Name: string;
          Definition: {
            StringSchema?: {
              Comment?: string;
              DefaultValue?: string;
              Required: boolean;
            };
          };
        }>;
      };
      ConnectionMode?: distribution.DistributionConnectionMode;
      ViewerMtlsConfig?: {
        Mode?: distribution.DistributionViewerMtlsConfigMode;
        TrustStoreConfig?: {
          TrustStoreId: string;
          AdvertiseTrustStoreCaNames?: boolean;
          IgnoreCertificateExpiry?: boolean;
        };
      };
      ConnectionFunctionAssociation?: { Id: string };
      CacheTagConfig?: { HeaderName: string };
    };
  };
  ETag: string;
  Location: string;
};

/** The input of the method `getDistribution`. */
export type GetDistributionInput = { Id: string };

/** What the method `getDistribution` returns. */
export type GetDistributionOutput = {
  Distribution: {
    Id: string;
    ARN: string;
    Status: string;
    LastModifiedTime: Date;
    InProgressInvalidationBatches: number;
    DomainName: string;
    ActiveTrustedSigners: {
      Enabled: boolean;
      Quantity: number;
      Items: Array<{
        AwsAccountNumber: string;
        KeyPairIds: { Quantity: number; Items: Array<string> };
      }>;
    };
    ActiveTrustedKeyGroups: {
      Enabled: boolean;
      Quantity: number;
      Items: Array<{
        KeyGroupId: string;
        KeyPairIds: { Quantity: number; Items: Array<string> };
      }>;
    };
    AliasICPRecordals?: Array<{
      CNAME: string;
      ICPRecordalStatus: distribution.DistributionAliasICPRecordalsICPRecordalStatus;
    }>;
    DistributionConfig: {
      CallerReference: string;
      Aliases?: { Quantity: number; Items?: Array<string> };
      DefaultRootObject: string;
      Origins: {
        Quantity: number;
        Items: Array<{
          Id: string;
          DomainName: string;
          OriginPath: string;
          CustomHeaders: {
            Quantity: number;
            Items?: Array<{ HeaderName: string; HeaderValue: string }>;
          };
          S3OriginConfig?: {
            OriginAccessIdentity: string;
            OriginReadTimeout: number;
          };
          CustomOriginConfig: {
            HTTPPort: number;
            HTTPSPort: number;
            OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
            OriginSslProtocols: {
              Quantity: number;
              Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
            };
            OriginReadTimeout: number;
            OriginKeepaliveTimeout: number;
            IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
            OriginMtlsConfig?: { ClientCertificateArn: string };
            OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
          };
          VpcOriginConfig?: {
            VpcOriginId: string;
            OwnerAccountId?: string;
            OriginReadTimeout?: number;
            OriginKeepaliveTimeout?: number;
            OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
          };
          ConnectionAttempts: number;
          ConnectionTimeout: number;
          ResponseCompletionTimeout?: number;
          OriginShield: { Enabled: boolean; OriginShieldRegion?: string };
          OriginAccessControlId: string;
        }>;
      };
      OriginGroups: {
        Quantity: number;
        Items?: Array<{
          Id: string;
          FailoverCriteria: {
            StatusCodes: { Quantity: number; Items: Array<number> };
          };
          Members: { Quantity: number; Items: Array<{ OriginId: string }> };
          SelectionCriteria: distribution.DistributionOriginGroupsItemsSelectionCriteria;
        }>;
      };
      DefaultCacheBehavior: {
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
        AllowedMethods: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress: boolean;
        LambdaFunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      };
      CacheBehaviors: {
        Quantity: number;
        Items?: Array<{
          PathPattern: string;
          TargetOriginId: string;
          TrustedSigners?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          TrustedKeyGroups?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
          AllowedMethods: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
            CachedMethods?: {
              Quantity: number;
              Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
            };
          };
          SmoothStreaming?: boolean;
          Compress?: boolean;
          LambdaFunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              LambdaFunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
              IncludeBody?: boolean;
            }>;
          };
          FunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              FunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
            }>;
          };
          FieldLevelEncryptionId?: string;
          RealtimeLogConfigArn?: string;
          CachePolicyId?: string;
          OriginRequestPolicyId?: string;
          ResponseHeadersPolicyId?: string;
          GrpcConfig?: { Enabled: boolean };
          ForwardedValues?: {
            QueryString: boolean;
            Cookies: {
              Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
              WhitelistedNames?: { Quantity: number; Items?: Array<string> };
            };
            Headers?: { Quantity: number; Items?: Array<string> };
            QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
          };
          MinTTL?: number;
          DefaultTTL?: number;
          MaxTTL?: number;
        }>;
      };
      CustomErrorResponses: {
        Quantity: number;
        Items?: Array<{
          ErrorCode: number;
          ResponsePagePath: string;
          ResponseCode: string;
          ErrorCachingMinTTL?: number;
        }>;
      };
      Comment: string;
      Logging: {
        Enabled?: boolean;
        IncludeCookies?: boolean;
        Bucket?: string;
        Prefix?: string;
      };
      PriceClass?: distribution.DistributionPriceClass;
      Enabled: boolean;
      ViewerCertificate: {
        CloudFrontDefaultCertificate?: boolean;
        IAMCertificateId?: string;
        ACMCertificateArn?: string;
        SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
        MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
        Certificate?: string;
        CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
      };
      Restrictions: {
        GeoRestriction: {
          RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
          Quantity: number;
          Items?: Array<string>;
        };
      };
      WebACLId: string;
      HttpVersion: distribution.DistributionHttpVersion;
      IsIPV6Enabled?: boolean;
      ContinuousDeploymentPolicyId?: string;
      Staging?: boolean;
      AnycastIpListId?: string;
      TenantConfig?: {
        ParameterDefinitions?: Array<{
          Name: string;
          Definition: {
            StringSchema?: {
              Comment?: string;
              DefaultValue?: string;
              Required: boolean;
            };
          };
        }>;
      };
      ConnectionMode?: distribution.DistributionConnectionMode;
      ViewerMtlsConfig?: {
        Mode?: distribution.DistributionViewerMtlsConfigMode;
        TrustStoreConfig?: {
          TrustStoreId: string;
          AdvertiseTrustStoreCaNames?: boolean;
          IgnoreCertificateExpiry?: boolean;
        };
      };
      ConnectionFunctionAssociation?: { Id: string };
      CacheTagConfig?: { HeaderName: string };
    };
  };
  ETag: string;
};

/** The input of the method `getDistributionConfig`. */
export type GetDistributionConfigInput = { Id: string };

/** What the method `getDistributionConfig` returns. */
export type GetDistributionConfigOutput = {
  DistributionConfig: {
    CallerReference: string;
    Aliases?: { Quantity: number; Items?: Array<string> };
    DefaultRootObject: string;
    Origins: {
      Quantity: number;
      Items: Array<{
        Id: string;
        DomainName: string;
        OriginPath: string;
        CustomHeaders: {
          Quantity: number;
          Items?: Array<{ HeaderName: string; HeaderValue: string }>;
        };
        S3OriginConfig?: {
          OriginAccessIdentity: string;
          OriginReadTimeout: number;
        };
        CustomOriginConfig: {
          HTTPPort: number;
          HTTPSPort: number;
          OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
          OriginSslProtocols: {
            Quantity: number;
            Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
          };
          OriginReadTimeout: number;
          OriginKeepaliveTimeout: number;
          IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
          OriginMtlsConfig?: { ClientCertificateArn: string };
          OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
        };
        VpcOriginConfig?: {
          VpcOriginId: string;
          OwnerAccountId?: string;
          OriginReadTimeout?: number;
          OriginKeepaliveTimeout?: number;
          OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
        };
        ConnectionAttempts: number;
        ConnectionTimeout: number;
        ResponseCompletionTimeout?: number;
        OriginShield: { Enabled: boolean; OriginShieldRegion?: string };
        OriginAccessControlId: string;
      }>;
    };
    OriginGroups: {
      Quantity: number;
      Items?: Array<{
        Id: string;
        FailoverCriteria: {
          StatusCodes: { Quantity: number; Items: Array<number> };
        };
        Members: { Quantity: number; Items: Array<{ OriginId: string }> };
        SelectionCriteria: distribution.DistributionOriginGroupsItemsSelectionCriteria;
      }>;
    };
    DefaultCacheBehavior: {
      TargetOriginId: string;
      TrustedSigners?: {
        Enabled: boolean;
        Quantity: number;
        Items?: Array<string>;
      };
      TrustedKeyGroups: {
        Enabled: boolean;
        Quantity: number;
        Items?: Array<string>;
      };
      ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
      AllowedMethods: {
        Quantity: number;
        Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
        CachedMethods?: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
        };
      };
      SmoothStreaming?: boolean;
      Compress: boolean;
      LambdaFunctionAssociations: {
        Quantity: number;
        Items?: Array<{
          LambdaFunctionARN: string;
          EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
          IncludeBody?: boolean;
        }>;
      };
      FunctionAssociations: {
        Quantity: number;
        Items?: Array<{
          FunctionARN: string;
          EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
        }>;
      };
      FieldLevelEncryptionId: string;
      RealtimeLogConfigArn?: string;
      CachePolicyId?: string;
      OriginRequestPolicyId?: string;
      ResponseHeadersPolicyId?: string;
      GrpcConfig: { Enabled: boolean };
      ForwardedValues?: {
        QueryString: boolean;
        Cookies: {
          Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
          WhitelistedNames?: { Quantity: number; Items?: Array<string> };
        };
        Headers?: { Quantity: number; Items?: Array<string> };
        QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
      };
      MinTTL?: number;
      DefaultTTL?: number;
      MaxTTL?: number;
    };
    CacheBehaviors: {
      Quantity: number;
      Items?: Array<{
        PathPattern: string;
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
        AllowedMethods: {
          Quantity: number;
          Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress?: boolean;
        LambdaFunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId?: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig?: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      }>;
    };
    CustomErrorResponses: {
      Quantity: number;
      Items?: Array<{
        ErrorCode: number;
        ResponsePagePath: string;
        ResponseCode: string;
        ErrorCachingMinTTL?: number;
      }>;
    };
    Comment: string;
    Logging: {
      Enabled?: boolean;
      IncludeCookies?: boolean;
      Bucket?: string;
      Prefix?: string;
    };
    PriceClass?: distribution.DistributionPriceClass;
    Enabled: boolean;
    ViewerCertificate: {
      CloudFrontDefaultCertificate?: boolean;
      IAMCertificateId?: string;
      ACMCertificateArn?: string;
      SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
      MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
      Certificate?: string;
      CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
    };
    Restrictions: {
      GeoRestriction: {
        RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
        Quantity: number;
        Items?: Array<string>;
      };
    };
    WebACLId: string;
    HttpVersion: distribution.DistributionHttpVersion;
    IsIPV6Enabled?: boolean;
    ContinuousDeploymentPolicyId?: string;
    Staging?: boolean;
    AnycastIpListId?: string;
    TenantConfig?: {
      ParameterDefinitions?: Array<{
        Name: string;
        Definition: {
          StringSchema?: {
            Comment?: string;
            DefaultValue?: string;
            Required: boolean;
          };
        };
      }>;
    };
    ConnectionMode?: distribution.DistributionConnectionMode;
    ViewerMtlsConfig?: {
      Mode?: distribution.DistributionViewerMtlsConfigMode;
      TrustStoreConfig?: {
        TrustStoreId: string;
        AdvertiseTrustStoreCaNames?: boolean;
        IgnoreCertificateExpiry?: boolean;
      };
    };
    ConnectionFunctionAssociation?: { Id: string };
    CacheTagConfig?: { HeaderName: string };
  };
  ETag: string;
};

/** The input of the method `updateDistribution`. */
export type UpdateDistributionInput = {
  Id: string;
  IfMatch: string;
  DistributionConfig: {
    CallerReference: string;
    Aliases?: { Quantity: number; Items?: Array<string> };
    DefaultRootObject: string;
    Origins: {
      Quantity: number;
      Items: Array<{
        Id: string;
        DomainName: string;
        OriginPath: string;
        CustomHeaders: {
          Quantity: number;
          Items?: Array<{ HeaderName: string; HeaderValue: string }>;
        };
        S3OriginConfig?: {
          OriginAccessIdentity: string;
          OriginReadTimeout?: number;
        };
        CustomOriginConfig?: {
          HTTPPort: number;
          HTTPSPort: number;
          OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
          OriginSslProtocols: {
            Quantity: number;
            Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
          };
          OriginReadTimeout: number;
          OriginKeepaliveTimeout: number;
          IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
          OriginMtlsConfig?: { ClientCertificateArn: string };
          OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
        };
        VpcOriginConfig?: {
          VpcOriginId: string;
          OwnerAccountId?: string;
          OriginReadTimeout?: number;
          OriginKeepaliveTimeout?: number;
          OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
        };
        ConnectionAttempts?: number;
        ConnectionTimeout?: number;
        ResponseCompletionTimeout?: number;
        OriginShield?: { Enabled: boolean; OriginShieldRegion?: string };
        OriginAccessControlId?: string;
      }>;
    };
    OriginGroups?: {
      Quantity: number;
      Items?: Array<{
        Id: string;
        FailoverCriteria: {
          StatusCodes: { Quantity: number; Items: Array<number> };
        };
        Members: { Quantity: number; Items: Array<{ OriginId: string }> };
        SelectionCriteria?: distribution.DistributionOriginGroupsItemsSelectionCriteria;
      }>;
    };
    DefaultCacheBehavior: {
      TargetOriginId: string;
      TrustedSigners?: {
        Enabled: boolean;
        Quantity: number;
        Items?: Array<string>;
      };
      TrustedKeyGroups?: {
        Enabled: boolean;
        Quantity: number;
        Items?: Array<string>;
      };
      ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
      AllowedMethods: {
        Quantity: number;
        Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
        CachedMethods?: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
        };
      };
      SmoothStreaming?: boolean;
      Compress: boolean;
      LambdaFunctionAssociations: {
        Quantity: number;
        Items?: Array<{
          LambdaFunctionARN: string;
          EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
          IncludeBody?: boolean;
        }>;
      };
      FunctionAssociations?: {
        Quantity: number;
        Items?: Array<{
          FunctionARN: string;
          EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
        }>;
      };
      FieldLevelEncryptionId: string;
      RealtimeLogConfigArn?: string;
      CachePolicyId?: string;
      OriginRequestPolicyId?: string;
      ResponseHeadersPolicyId?: string;
      GrpcConfig?: { Enabled: boolean };
      ForwardedValues?: {
        QueryString: boolean;
        Cookies: {
          Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
          WhitelistedNames?: { Quantity: number; Items?: Array<string> };
        };
        Headers?: { Quantity: number; Items?: Array<string> };
        QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
      };
      MinTTL?: number;
      DefaultTTL?: number;
      MaxTTL?: number;
    };
    CacheBehaviors: {
      Quantity: number;
      Items?: Array<{
        PathPattern: string;
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
        AllowedMethods?: {
          Quantity: number;
          Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress?: boolean;
        LambdaFunctionAssociations?: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations?: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId?: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig?: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      }>;
    };
    CustomErrorResponses: {
      Quantity: number;
      Items?: Array<{
        ErrorCode: number;
        ResponsePagePath?: string;
        ResponseCode?: string;
        ErrorCachingMinTTL?: number;
      }>;
    };
    Comment: string;
    Logging: {
      Enabled?: boolean;
      IncludeCookies?: boolean;
      Bucket?: string;
      Prefix?: string;
    };
    PriceClass?: distribution.DistributionPriceClass;
    Enabled: boolean;
    ViewerCertificate: {
      CloudFrontDefaultCertificate?: boolean;
      IAMCertificateId?: string;
      ACMCertificateArn?: string;
      SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
      MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
      Certificate?: string;
      CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
    };
    Restrictions: {
      GeoRestriction: {
        RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
        Quantity: number;
        Items?: Array<string>;
      };
    };
    WebACLId: string;
    HttpVersion: distribution.DistributionHttpVersion;
    IsIPV6Enabled?: boolean;
    ContinuousDeploymentPolicyId?: string;
    Staging?: boolean;
    AnycastIpListId?: string;
    TenantConfig?: {
      ParameterDefinitions?: Array<{
        Name: string;
        Definition: {
          StringSchema?: {
            Comment?: string;
            DefaultValue?: string;
            Required: boolean;
          };
        };
      }>;
    };
    ConnectionMode?: distribution.DistributionConnectionMode;
    ViewerMtlsConfig?: {
      Mode?: distribution.DistributionViewerMtlsConfigMode;
      TrustStoreConfig?: {
        TrustStoreId: string;
        AdvertiseTrustStoreCaNames?: boolean;
        IgnoreCertificateExpiry?: boolean;
      };
    };
    ConnectionFunctionAssociation?: { Id: string };
    CacheTagConfig?: { HeaderName: string };
  };
};

/** What the method `updateDistribution` returns. */
export type UpdateDistributionOutput = {
  Distribution: {
    Id: string;
    ARN: string;
    Status: string;
    LastModifiedTime: Date;
    InProgressInvalidationBatches: number;
    DomainName: string;
    ActiveTrustedSigners: {
      Enabled: boolean;
      Quantity: number;
      Items: Array<{
        AwsAccountNumber: string;
        KeyPairIds: { Quantity: number; Items: Array<string> };
      }>;
    };
    ActiveTrustedKeyGroups: {
      Enabled: boolean;
      Quantity: number;
      Items: Array<{
        KeyGroupId: string;
        KeyPairIds: { Quantity: number; Items: Array<string> };
      }>;
    };
    AliasICPRecordals?: Array<{
      CNAME: string;
      ICPRecordalStatus: distribution.DistributionAliasICPRecordalsICPRecordalStatus;
    }>;
    DistributionConfig: {
      CallerReference: string;
      Aliases?: { Quantity: number; Items?: Array<string> };
      DefaultRootObject: string;
      Origins: {
        Quantity: number;
        Items: Array<{
          Id: string;
          DomainName: string;
          OriginPath: string;
          CustomHeaders: {
            Quantity: number;
            Items?: Array<{ HeaderName: string; HeaderValue: string }>;
          };
          S3OriginConfig?: {
            OriginAccessIdentity: string;
            OriginReadTimeout: number;
          };
          CustomOriginConfig: {
            HTTPPort: number;
            HTTPSPort: number;
            OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
            OriginSslProtocols: {
              Quantity: number;
              Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
            };
            OriginReadTimeout: number;
            OriginKeepaliveTimeout: number;
            IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
            OriginMtlsConfig?: { ClientCertificateArn: string };
            OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
          };
          VpcOriginConfig?: {
            VpcOriginId: string;
            OwnerAccountId?: string;
            OriginReadTimeout?: number;
            OriginKeepaliveTimeout?: number;
            OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
          };
          ConnectionAttempts: number;
          ConnectionTimeout: number;
          ResponseCompletionTimeout?: number;
          OriginShield: { Enabled: boolean; OriginShieldRegion?: string };
          OriginAccessControlId: string;
        }>;
      };
      OriginGroups: {
        Quantity: number;
        Items?: Array<{
          Id: string;
          FailoverCriteria: {
            StatusCodes: { Quantity: number; Items: Array<number> };
          };
          Members: { Quantity: number; Items: Array<{ OriginId: string }> };
          SelectionCriteria: distribution.DistributionOriginGroupsItemsSelectionCriteria;
        }>;
      };
      DefaultCacheBehavior: {
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
        AllowedMethods: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress: boolean;
        LambdaFunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      };
      CacheBehaviors: {
        Quantity: number;
        Items?: Array<{
          PathPattern: string;
          TargetOriginId: string;
          TrustedSigners?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          TrustedKeyGroups?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
          AllowedMethods: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
            CachedMethods?: {
              Quantity: number;
              Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
            };
          };
          SmoothStreaming?: boolean;
          Compress?: boolean;
          LambdaFunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              LambdaFunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
              IncludeBody?: boolean;
            }>;
          };
          FunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              FunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
            }>;
          };
          FieldLevelEncryptionId?: string;
          RealtimeLogConfigArn?: string;
          CachePolicyId?: string;
          OriginRequestPolicyId?: string;
          ResponseHeadersPolicyId?: string;
          GrpcConfig?: { Enabled: boolean };
          ForwardedValues?: {
            QueryString: boolean;
            Cookies: {
              Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
              WhitelistedNames?: { Quantity: number; Items?: Array<string> };
            };
            Headers?: { Quantity: number; Items?: Array<string> };
            QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
          };
          MinTTL?: number;
          DefaultTTL?: number;
          MaxTTL?: number;
        }>;
      };
      CustomErrorResponses: {
        Quantity: number;
        Items?: Array<{
          ErrorCode: number;
          ResponsePagePath: string;
          ResponseCode: string;
          ErrorCachingMinTTL?: number;
        }>;
      };
      Comment: string;
      Logging: {
        Enabled?: boolean;
        IncludeCookies?: boolean;
        Bucket?: string;
        Prefix?: string;
      };
      PriceClass?: distribution.DistributionPriceClass;
      Enabled: boolean;
      ViewerCertificate: {
        CloudFrontDefaultCertificate?: boolean;
        IAMCertificateId?: string;
        ACMCertificateArn?: string;
        SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
        MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
        Certificate?: string;
        CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
      };
      Restrictions: {
        GeoRestriction: {
          RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
          Quantity: number;
          Items?: Array<string>;
        };
      };
      WebACLId: string;
      HttpVersion: distribution.DistributionHttpVersion;
      IsIPV6Enabled?: boolean;
      ContinuousDeploymentPolicyId?: string;
      Staging?: boolean;
      AnycastIpListId?: string;
      TenantConfig?: {
        ParameterDefinitions?: Array<{
          Name: string;
          Definition: {
            StringSchema?: {
              Comment?: string;
              DefaultValue?: string;
              Required: boolean;
            };
          };
        }>;
      };
      ConnectionMode?: distribution.DistributionConnectionMode;
      ViewerMtlsConfig?: {
        Mode?: distribution.DistributionViewerMtlsConfigMode;
        TrustStoreConfig?: {
          TrustStoreId: string;
          AdvertiseTrustStoreCaNames?: boolean;
          IgnoreCertificateExpiry?: boolean;
        };
      };
      ConnectionFunctionAssociation?: { Id: string };
      CacheTagConfig?: { HeaderName: string };
    };
  };
  ETag: string;
};

/** The input of the method `deleteDistribution`. */
export type DeleteDistributionInput = { Id: string; IfMatch: string };

/** What the method `deleteDistribution` returns. */
export type DeleteDistributionOutput = {};

/** The input of the method `listDistributions`. */
export type ListDistributionsInput = { Marker?: string; MaxItems?: number };

/** What the method `listDistributions` returns. */
export type ListDistributionsOutput = {
  DistributionList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items: Array<{
      Id: string;
      ARN: string;
      ETag: string;
      Status: string;
      LastModifiedTime: Date;
      DomainName: string;
      Aliases?: { Quantity: number; Items?: Array<string> };
      Origins: {
        Quantity: number;
        Items: Array<{
          Id: string;
          DomainName: string;
          OriginPath: string;
          CustomHeaders: {
            Quantity: number;
            Items?: Array<{ HeaderName: string; HeaderValue: string }>;
          };
          S3OriginConfig?: {
            OriginAccessIdentity: string;
            OriginReadTimeout: number;
          };
          CustomOriginConfig: {
            HTTPPort: number;
            HTTPSPort: number;
            OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
            OriginSslProtocols: {
              Quantity: number;
              Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
            };
            OriginReadTimeout: number;
            OriginKeepaliveTimeout: number;
            IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
            OriginMtlsConfig?: { ClientCertificateArn: string };
            OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
          };
          VpcOriginConfig?: {
            VpcOriginId: string;
            OwnerAccountId?: string;
            OriginReadTimeout?: number;
            OriginKeepaliveTimeout?: number;
            OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
          };
          ConnectionAttempts: number;
          ConnectionTimeout: number;
          ResponseCompletionTimeout?: number;
          OriginShield: { Enabled: boolean; OriginShieldRegion?: string };
          OriginAccessControlId: string;
        }>;
      };
      OriginGroups: {
        Quantity: number;
        Items?: Array<{
          Id: string;
          FailoverCriteria: {
            StatusCodes: { Quantity: number; Items: Array<number> };
          };
          Members: { Quantity: number; Items: Array<{ OriginId: string }> };
          SelectionCriteria: distribution.DistributionOriginGroupsItemsSelectionCriteria;
        }>;
      };
      DefaultCacheBehavior: {
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
        AllowedMethods: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress: boolean;
        LambdaFunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      };
      CacheBehaviors: {
        Quantity: number;
        Items?: Array<{
          PathPattern: string;
          TargetOriginId: string;
          TrustedSigners?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          TrustedKeyGroups?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
          AllowedMethods: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
            CachedMethods?: {
              Quantity: number;
              Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
            };
          };
          SmoothStreaming?: boolean;
          Compress?: boolean;
          LambdaFunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              LambdaFunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
              IncludeBody?: boolean;
            }>;
          };
          FunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              FunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
            }>;
          };
          FieldLevelEncryptionId?: string;
          RealtimeLogConfigArn?: string;
          CachePolicyId?: string;
          OriginRequestPolicyId?: string;
          ResponseHeadersPolicyId?: string;
          GrpcConfig?: { Enabled: boolean };
          ForwardedValues?: {
            QueryString: boolean;
            Cookies: {
              Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
              WhitelistedNames?: { Quantity: number; Items?: Array<string> };
            };
            Headers?: { Quantity: number; Items?: Array<string> };
            QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
          };
          MinTTL?: number;
          DefaultTTL?: number;
          MaxTTL?: number;
        }>;
      };
      CustomErrorResponses: {
        Quantity: number;
        Items?: Array<{
          ErrorCode: number;
          ResponsePagePath: string;
          ResponseCode: string;
          ErrorCachingMinTTL?: number;
        }>;
      };
      Comment: string;
      PriceClass?: distribution.DistributionPriceClass;
      Enabled: boolean;
      ViewerCertificate: {
        CloudFrontDefaultCertificate?: boolean;
        IAMCertificateId?: string;
        ACMCertificateArn?: string;
        SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
        MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
        Certificate?: string;
        CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
      };
      Restrictions: {
        GeoRestriction: {
          RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
          Quantity: number;
          Items?: Array<string>;
        };
      };
      WebACLId: string;
      HttpVersion: distribution.DistributionHttpVersion;
      IsIPV6Enabled?: boolean;
      AliasICPRecordals?: Array<{
        CNAME: string;
        ICPRecordalStatus: distribution.DistributionAliasICPRecordalsICPRecordalStatus;
      }>;
      Staging?: boolean;
      ConnectionMode?: distribution.DistributionConnectionMode;
      AnycastIpListId?: string;
      ViewerMtlsConfig?: {
        Mode?: distribution.DistributionViewerMtlsConfigMode;
        TrustStoreConfig?: {
          TrustStoreId: string;
          AdvertiseTrustStoreCaNames?: boolean;
          IgnoreCertificateExpiry?: boolean;
        };
      };
      ConnectionFunctionAssociation?: { Id: string };
    }>;
  };
};

/** The input of the method `listDistributionsByAnycastIpListId`. */
export type ListDistributionsByAnycastIpListIdInput = {
  Marker?: string;
  MaxItems?: number;
  AnycastIpListId: string;
};

/** What the method `listDistributionsByAnycastIpListId` returns. */
export type ListDistributionsByAnycastIpListIdOutput = {
  DistributionList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items: Array<{
      Id: string;
      ARN: string;
      ETag: string;
      Status: string;
      LastModifiedTime: Date;
      DomainName: string;
      Aliases?: { Quantity: number; Items?: Array<string> };
      Origins: {
        Quantity: number;
        Items: Array<{
          Id: string;
          DomainName: string;
          OriginPath: string;
          CustomHeaders: {
            Quantity: number;
            Items?: Array<{ HeaderName: string; HeaderValue: string }>;
          };
          S3OriginConfig?: {
            OriginAccessIdentity: string;
            OriginReadTimeout: number;
          };
          CustomOriginConfig: {
            HTTPPort: number;
            HTTPSPort: number;
            OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
            OriginSslProtocols: {
              Quantity: number;
              Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
            };
            OriginReadTimeout: number;
            OriginKeepaliveTimeout: number;
            IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
            OriginMtlsConfig?: { ClientCertificateArn: string };
            OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
          };
          VpcOriginConfig?: {
            VpcOriginId: string;
            OwnerAccountId?: string;
            OriginReadTimeout?: number;
            OriginKeepaliveTimeout?: number;
            OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
          };
          ConnectionAttempts: number;
          ConnectionTimeout: number;
          ResponseCompletionTimeout?: number;
          OriginShield: { Enabled: boolean; OriginShieldRegion?: string };
          OriginAccessControlId: string;
        }>;
      };
      OriginGroups: {
        Quantity: number;
        Items?: Array<{
          Id: string;
          FailoverCriteria: {
            StatusCodes: { Quantity: number; Items: Array<number> };
          };
          Members: { Quantity: number; Items: Array<{ OriginId: string }> };
          SelectionCriteria: distribution.DistributionOriginGroupsItemsSelectionCriteria;
        }>;
      };
      DefaultCacheBehavior: {
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
        AllowedMethods: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress: boolean;
        LambdaFunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      };
      CacheBehaviors: {
        Quantity: number;
        Items?: Array<{
          PathPattern: string;
          TargetOriginId: string;
          TrustedSigners?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          TrustedKeyGroups?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
          AllowedMethods: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
            CachedMethods?: {
              Quantity: number;
              Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
            };
          };
          SmoothStreaming?: boolean;
          Compress?: boolean;
          LambdaFunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              LambdaFunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
              IncludeBody?: boolean;
            }>;
          };
          FunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              FunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
            }>;
          };
          FieldLevelEncryptionId?: string;
          RealtimeLogConfigArn?: string;
          CachePolicyId?: string;
          OriginRequestPolicyId?: string;
          ResponseHeadersPolicyId?: string;
          GrpcConfig?: { Enabled: boolean };
          ForwardedValues?: {
            QueryString: boolean;
            Cookies: {
              Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
              WhitelistedNames?: { Quantity: number; Items?: Array<string> };
            };
            Headers?: { Quantity: number; Items?: Array<string> };
            QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
          };
          MinTTL?: number;
          DefaultTTL?: number;
          MaxTTL?: number;
        }>;
      };
      CustomErrorResponses: {
        Quantity: number;
        Items?: Array<{
          ErrorCode: number;
          ResponsePagePath: string;
          ResponseCode: string;
          ErrorCachingMinTTL?: number;
        }>;
      };
      Comment: string;
      PriceClass?: distribution.DistributionPriceClass;
      Enabled: boolean;
      ViewerCertificate: {
        CloudFrontDefaultCertificate?: boolean;
        IAMCertificateId?: string;
        ACMCertificateArn?: string;
        SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
        MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
        Certificate?: string;
        CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
      };
      Restrictions: {
        GeoRestriction: {
          RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
          Quantity: number;
          Items?: Array<string>;
        };
      };
      WebACLId: string;
      HttpVersion: distribution.DistributionHttpVersion;
      IsIPV6Enabled?: boolean;
      AliasICPRecordals?: Array<{
        CNAME: string;
        ICPRecordalStatus: distribution.DistributionAliasICPRecordalsICPRecordalStatus;
      }>;
      Staging?: boolean;
      ConnectionMode?: distribution.DistributionConnectionMode;
      AnycastIpListId?: string;
      ViewerMtlsConfig?: {
        Mode?: distribution.DistributionViewerMtlsConfigMode;
        TrustStoreConfig?: {
          TrustStoreId: string;
          AdvertiseTrustStoreCaNames?: boolean;
          IgnoreCertificateExpiry?: boolean;
        };
      };
      ConnectionFunctionAssociation?: { Id: string };
    }>;
  };
};

/** The input of the method `listDistributionsByConnectionFunction`. */
export type ListDistributionsByConnectionFunctionInput = {
  Marker?: string;
  MaxItems?: number;
  ConnectionFunctionIdentifier: string;
};

/** What the method `listDistributionsByConnectionFunction` returns. */
export type ListDistributionsByConnectionFunctionOutput = {
  DistributionList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items: Array<{
      Id: string;
      ARN: string;
      ETag: string;
      Status: string;
      LastModifiedTime: Date;
      DomainName: string;
      Aliases?: { Quantity: number; Items?: Array<string> };
      Origins: {
        Quantity: number;
        Items: Array<{
          Id: string;
          DomainName: string;
          OriginPath: string;
          CustomHeaders: {
            Quantity: number;
            Items?: Array<{ HeaderName: string; HeaderValue: string }>;
          };
          S3OriginConfig?: {
            OriginAccessIdentity: string;
            OriginReadTimeout: number;
          };
          CustomOriginConfig: {
            HTTPPort: number;
            HTTPSPort: number;
            OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
            OriginSslProtocols: {
              Quantity: number;
              Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
            };
            OriginReadTimeout: number;
            OriginKeepaliveTimeout: number;
            IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
            OriginMtlsConfig?: { ClientCertificateArn: string };
            OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
          };
          VpcOriginConfig?: {
            VpcOriginId: string;
            OwnerAccountId?: string;
            OriginReadTimeout?: number;
            OriginKeepaliveTimeout?: number;
            OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
          };
          ConnectionAttempts: number;
          ConnectionTimeout: number;
          ResponseCompletionTimeout?: number;
          OriginShield: { Enabled: boolean; OriginShieldRegion?: string };
          OriginAccessControlId: string;
        }>;
      };
      OriginGroups: {
        Quantity: number;
        Items?: Array<{
          Id: string;
          FailoverCriteria: {
            StatusCodes: { Quantity: number; Items: Array<number> };
          };
          Members: { Quantity: number; Items: Array<{ OriginId: string }> };
          SelectionCriteria: distribution.DistributionOriginGroupsItemsSelectionCriteria;
        }>;
      };
      DefaultCacheBehavior: {
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
        AllowedMethods: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress: boolean;
        LambdaFunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      };
      CacheBehaviors: {
        Quantity: number;
        Items?: Array<{
          PathPattern: string;
          TargetOriginId: string;
          TrustedSigners?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          TrustedKeyGroups?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
          AllowedMethods: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
            CachedMethods?: {
              Quantity: number;
              Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
            };
          };
          SmoothStreaming?: boolean;
          Compress?: boolean;
          LambdaFunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              LambdaFunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
              IncludeBody?: boolean;
            }>;
          };
          FunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              FunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
            }>;
          };
          FieldLevelEncryptionId?: string;
          RealtimeLogConfigArn?: string;
          CachePolicyId?: string;
          OriginRequestPolicyId?: string;
          ResponseHeadersPolicyId?: string;
          GrpcConfig?: { Enabled: boolean };
          ForwardedValues?: {
            QueryString: boolean;
            Cookies: {
              Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
              WhitelistedNames?: { Quantity: number; Items?: Array<string> };
            };
            Headers?: { Quantity: number; Items?: Array<string> };
            QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
          };
          MinTTL?: number;
          DefaultTTL?: number;
          MaxTTL?: number;
        }>;
      };
      CustomErrorResponses: {
        Quantity: number;
        Items?: Array<{
          ErrorCode: number;
          ResponsePagePath: string;
          ResponseCode: string;
          ErrorCachingMinTTL?: number;
        }>;
      };
      Comment: string;
      PriceClass?: distribution.DistributionPriceClass;
      Enabled: boolean;
      ViewerCertificate: {
        CloudFrontDefaultCertificate?: boolean;
        IAMCertificateId?: string;
        ACMCertificateArn?: string;
        SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
        MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
        Certificate?: string;
        CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
      };
      Restrictions: {
        GeoRestriction: {
          RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
          Quantity: number;
          Items?: Array<string>;
        };
      };
      WebACLId: string;
      HttpVersion: distribution.DistributionHttpVersion;
      IsIPV6Enabled?: boolean;
      AliasICPRecordals?: Array<{
        CNAME: string;
        ICPRecordalStatus: distribution.DistributionAliasICPRecordalsICPRecordalStatus;
      }>;
      Staging?: boolean;
      ConnectionMode?: distribution.DistributionConnectionMode;
      AnycastIpListId?: string;
      ViewerMtlsConfig?: {
        Mode?: distribution.DistributionViewerMtlsConfigMode;
        TrustStoreConfig?: {
          TrustStoreId: string;
          AdvertiseTrustStoreCaNames?: boolean;
          IgnoreCertificateExpiry?: boolean;
        };
      };
      ConnectionFunctionAssociation?: { Id: string };
    }>;
  };
};

/** The input of the method `listDistributionsByConnectionMode`. */
export type ListDistributionsByConnectionModeInput = {
  Marker?: string;
  MaxItems?: number;
  ConnectionMode: "direct" | "tenant-only";
};

/** What the method `listDistributionsByConnectionMode` returns. */
export type ListDistributionsByConnectionModeOutput = {
  DistributionList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items: Array<{
      Id: string;
      ARN: string;
      ETag: string;
      Status: string;
      LastModifiedTime: Date;
      DomainName: string;
      Aliases?: { Quantity: number; Items?: Array<string> };
      Origins: {
        Quantity: number;
        Items: Array<{
          Id: string;
          DomainName: string;
          OriginPath: string;
          CustomHeaders: {
            Quantity: number;
            Items?: Array<{ HeaderName: string; HeaderValue: string }>;
          };
          S3OriginConfig?: {
            OriginAccessIdentity: string;
            OriginReadTimeout: number;
          };
          CustomOriginConfig: {
            HTTPPort: number;
            HTTPSPort: number;
            OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
            OriginSslProtocols: {
              Quantity: number;
              Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
            };
            OriginReadTimeout: number;
            OriginKeepaliveTimeout: number;
            IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
            OriginMtlsConfig?: { ClientCertificateArn: string };
            OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
          };
          VpcOriginConfig?: {
            VpcOriginId: string;
            OwnerAccountId?: string;
            OriginReadTimeout?: number;
            OriginKeepaliveTimeout?: number;
            OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
          };
          ConnectionAttempts: number;
          ConnectionTimeout: number;
          ResponseCompletionTimeout?: number;
          OriginShield: { Enabled: boolean; OriginShieldRegion?: string };
          OriginAccessControlId: string;
        }>;
      };
      OriginGroups: {
        Quantity: number;
        Items?: Array<{
          Id: string;
          FailoverCriteria: {
            StatusCodes: { Quantity: number; Items: Array<number> };
          };
          Members: { Quantity: number; Items: Array<{ OriginId: string }> };
          SelectionCriteria: distribution.DistributionOriginGroupsItemsSelectionCriteria;
        }>;
      };
      DefaultCacheBehavior: {
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
        AllowedMethods: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress: boolean;
        LambdaFunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      };
      CacheBehaviors: {
        Quantity: number;
        Items?: Array<{
          PathPattern: string;
          TargetOriginId: string;
          TrustedSigners?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          TrustedKeyGroups?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
          AllowedMethods: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
            CachedMethods?: {
              Quantity: number;
              Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
            };
          };
          SmoothStreaming?: boolean;
          Compress?: boolean;
          LambdaFunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              LambdaFunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
              IncludeBody?: boolean;
            }>;
          };
          FunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              FunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
            }>;
          };
          FieldLevelEncryptionId?: string;
          RealtimeLogConfigArn?: string;
          CachePolicyId?: string;
          OriginRequestPolicyId?: string;
          ResponseHeadersPolicyId?: string;
          GrpcConfig?: { Enabled: boolean };
          ForwardedValues?: {
            QueryString: boolean;
            Cookies: {
              Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
              WhitelistedNames?: { Quantity: number; Items?: Array<string> };
            };
            Headers?: { Quantity: number; Items?: Array<string> };
            QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
          };
          MinTTL?: number;
          DefaultTTL?: number;
          MaxTTL?: number;
        }>;
      };
      CustomErrorResponses: {
        Quantity: number;
        Items?: Array<{
          ErrorCode: number;
          ResponsePagePath: string;
          ResponseCode: string;
          ErrorCachingMinTTL?: number;
        }>;
      };
      Comment: string;
      PriceClass?: distribution.DistributionPriceClass;
      Enabled: boolean;
      ViewerCertificate: {
        CloudFrontDefaultCertificate?: boolean;
        IAMCertificateId?: string;
        ACMCertificateArn?: string;
        SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
        MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
        Certificate?: string;
        CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
      };
      Restrictions: {
        GeoRestriction: {
          RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
          Quantity: number;
          Items?: Array<string>;
        };
      };
      WebACLId: string;
      HttpVersion: distribution.DistributionHttpVersion;
      IsIPV6Enabled?: boolean;
      AliasICPRecordals?: Array<{
        CNAME: string;
        ICPRecordalStatus: distribution.DistributionAliasICPRecordalsICPRecordalStatus;
      }>;
      Staging?: boolean;
      ConnectionMode?: distribution.DistributionConnectionMode;
      AnycastIpListId?: string;
      ViewerMtlsConfig?: {
        Mode?: distribution.DistributionViewerMtlsConfigMode;
        TrustStoreConfig?: {
          TrustStoreId: string;
          AdvertiseTrustStoreCaNames?: boolean;
          IgnoreCertificateExpiry?: boolean;
        };
      };
      ConnectionFunctionAssociation?: { Id: string };
    }>;
  };
};

/** The input of the method `listDistributionsByRealtimeLogConfig`. */
export type ListDistributionsByRealtimeLogConfigInput = {
  Marker?: string;
  MaxItems?: number;
  RealtimeLogConfigName?: string;
  RealtimeLogConfigArn?: string;
};

/** What the method `listDistributionsByRealtimeLogConfig` returns. */
export type ListDistributionsByRealtimeLogConfigOutput = {
  DistributionList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items: Array<{
      Id: string;
      ARN: string;
      ETag: string;
      Status: string;
      LastModifiedTime: Date;
      DomainName: string;
      Aliases?: { Quantity: number; Items?: Array<string> };
      Origins: {
        Quantity: number;
        Items: Array<{
          Id: string;
          DomainName: string;
          OriginPath: string;
          CustomHeaders: {
            Quantity: number;
            Items?: Array<{ HeaderName: string; HeaderValue: string }>;
          };
          S3OriginConfig?: {
            OriginAccessIdentity: string;
            OriginReadTimeout: number;
          };
          CustomOriginConfig: {
            HTTPPort: number;
            HTTPSPort: number;
            OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
            OriginSslProtocols: {
              Quantity: number;
              Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
            };
            OriginReadTimeout: number;
            OriginKeepaliveTimeout: number;
            IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
            OriginMtlsConfig?: { ClientCertificateArn: string };
            OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
          };
          VpcOriginConfig?: {
            VpcOriginId: string;
            OwnerAccountId?: string;
            OriginReadTimeout?: number;
            OriginKeepaliveTimeout?: number;
            OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
          };
          ConnectionAttempts: number;
          ConnectionTimeout: number;
          ResponseCompletionTimeout?: number;
          OriginShield: { Enabled: boolean; OriginShieldRegion?: string };
          OriginAccessControlId: string;
        }>;
      };
      OriginGroups: {
        Quantity: number;
        Items?: Array<{
          Id: string;
          FailoverCriteria: {
            StatusCodes: { Quantity: number; Items: Array<number> };
          };
          Members: { Quantity: number; Items: Array<{ OriginId: string }> };
          SelectionCriteria: distribution.DistributionOriginGroupsItemsSelectionCriteria;
        }>;
      };
      DefaultCacheBehavior: {
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
        AllowedMethods: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress: boolean;
        LambdaFunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      };
      CacheBehaviors: {
        Quantity: number;
        Items?: Array<{
          PathPattern: string;
          TargetOriginId: string;
          TrustedSigners?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          TrustedKeyGroups?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
          AllowedMethods: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
            CachedMethods?: {
              Quantity: number;
              Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
            };
          };
          SmoothStreaming?: boolean;
          Compress?: boolean;
          LambdaFunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              LambdaFunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
              IncludeBody?: boolean;
            }>;
          };
          FunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              FunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
            }>;
          };
          FieldLevelEncryptionId?: string;
          RealtimeLogConfigArn?: string;
          CachePolicyId?: string;
          OriginRequestPolicyId?: string;
          ResponseHeadersPolicyId?: string;
          GrpcConfig?: { Enabled: boolean };
          ForwardedValues?: {
            QueryString: boolean;
            Cookies: {
              Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
              WhitelistedNames?: { Quantity: number; Items?: Array<string> };
            };
            Headers?: { Quantity: number; Items?: Array<string> };
            QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
          };
          MinTTL?: number;
          DefaultTTL?: number;
          MaxTTL?: number;
        }>;
      };
      CustomErrorResponses: {
        Quantity: number;
        Items?: Array<{
          ErrorCode: number;
          ResponsePagePath: string;
          ResponseCode: string;
          ErrorCachingMinTTL?: number;
        }>;
      };
      Comment: string;
      PriceClass?: distribution.DistributionPriceClass;
      Enabled: boolean;
      ViewerCertificate: {
        CloudFrontDefaultCertificate?: boolean;
        IAMCertificateId?: string;
        ACMCertificateArn?: string;
        SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
        MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
        Certificate?: string;
        CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
      };
      Restrictions: {
        GeoRestriction: {
          RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
          Quantity: number;
          Items?: Array<string>;
        };
      };
      WebACLId: string;
      HttpVersion: distribution.DistributionHttpVersion;
      IsIPV6Enabled?: boolean;
      AliasICPRecordals?: Array<{
        CNAME: string;
        ICPRecordalStatus: distribution.DistributionAliasICPRecordalsICPRecordalStatus;
      }>;
      Staging?: boolean;
      ConnectionMode?: distribution.DistributionConnectionMode;
      AnycastIpListId?: string;
      ViewerMtlsConfig?: {
        Mode?: distribution.DistributionViewerMtlsConfigMode;
        TrustStoreConfig?: {
          TrustStoreId: string;
          AdvertiseTrustStoreCaNames?: boolean;
          IgnoreCertificateExpiry?: boolean;
        };
      };
      ConnectionFunctionAssociation?: { Id: string };
    }>;
  };
};

/** The input of the method `listDistributionsByTrustStore`. */
export type ListDistributionsByTrustStoreInput = {
  Marker?: string;
  MaxItems?: number;
  TrustStoreIdentifier: string;
};

/** What the method `listDistributionsByTrustStore` returns. */
export type ListDistributionsByTrustStoreOutput = {
  DistributionList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items: Array<{
      Id: string;
      ARN: string;
      ETag: string;
      Status: string;
      LastModifiedTime: Date;
      DomainName: string;
      Aliases?: { Quantity: number; Items?: Array<string> };
      Origins: {
        Quantity: number;
        Items: Array<{
          Id: string;
          DomainName: string;
          OriginPath: string;
          CustomHeaders: {
            Quantity: number;
            Items?: Array<{ HeaderName: string; HeaderValue: string }>;
          };
          S3OriginConfig?: {
            OriginAccessIdentity: string;
            OriginReadTimeout: number;
          };
          CustomOriginConfig: {
            HTTPPort: number;
            HTTPSPort: number;
            OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
            OriginSslProtocols: {
              Quantity: number;
              Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
            };
            OriginReadTimeout: number;
            OriginKeepaliveTimeout: number;
            IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
            OriginMtlsConfig?: { ClientCertificateArn: string };
            OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
          };
          VpcOriginConfig?: {
            VpcOriginId: string;
            OwnerAccountId?: string;
            OriginReadTimeout?: number;
            OriginKeepaliveTimeout?: number;
            OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
          };
          ConnectionAttempts: number;
          ConnectionTimeout: number;
          ResponseCompletionTimeout?: number;
          OriginShield: { Enabled: boolean; OriginShieldRegion?: string };
          OriginAccessControlId: string;
        }>;
      };
      OriginGroups: {
        Quantity: number;
        Items?: Array<{
          Id: string;
          FailoverCriteria: {
            StatusCodes: { Quantity: number; Items: Array<number> };
          };
          Members: { Quantity: number; Items: Array<{ OriginId: string }> };
          SelectionCriteria: distribution.DistributionOriginGroupsItemsSelectionCriteria;
        }>;
      };
      DefaultCacheBehavior: {
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
        AllowedMethods: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress: boolean;
        LambdaFunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      };
      CacheBehaviors: {
        Quantity: number;
        Items?: Array<{
          PathPattern: string;
          TargetOriginId: string;
          TrustedSigners?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          TrustedKeyGroups?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
          AllowedMethods: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
            CachedMethods?: {
              Quantity: number;
              Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
            };
          };
          SmoothStreaming?: boolean;
          Compress?: boolean;
          LambdaFunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              LambdaFunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
              IncludeBody?: boolean;
            }>;
          };
          FunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              FunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
            }>;
          };
          FieldLevelEncryptionId?: string;
          RealtimeLogConfigArn?: string;
          CachePolicyId?: string;
          OriginRequestPolicyId?: string;
          ResponseHeadersPolicyId?: string;
          GrpcConfig?: { Enabled: boolean };
          ForwardedValues?: {
            QueryString: boolean;
            Cookies: {
              Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
              WhitelistedNames?: { Quantity: number; Items?: Array<string> };
            };
            Headers?: { Quantity: number; Items?: Array<string> };
            QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
          };
          MinTTL?: number;
          DefaultTTL?: number;
          MaxTTL?: number;
        }>;
      };
      CustomErrorResponses: {
        Quantity: number;
        Items?: Array<{
          ErrorCode: number;
          ResponsePagePath: string;
          ResponseCode: string;
          ErrorCachingMinTTL?: number;
        }>;
      };
      Comment: string;
      PriceClass?: distribution.DistributionPriceClass;
      Enabled: boolean;
      ViewerCertificate: {
        CloudFrontDefaultCertificate?: boolean;
        IAMCertificateId?: string;
        ACMCertificateArn?: string;
        SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
        MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
        Certificate?: string;
        CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
      };
      Restrictions: {
        GeoRestriction: {
          RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
          Quantity: number;
          Items?: Array<string>;
        };
      };
      WebACLId: string;
      HttpVersion: distribution.DistributionHttpVersion;
      IsIPV6Enabled?: boolean;
      AliasICPRecordals?: Array<{
        CNAME: string;
        ICPRecordalStatus: distribution.DistributionAliasICPRecordalsICPRecordalStatus;
      }>;
      Staging?: boolean;
      ConnectionMode?: distribution.DistributionConnectionMode;
      AnycastIpListId?: string;
      ViewerMtlsConfig?: {
        Mode?: distribution.DistributionViewerMtlsConfigMode;
        TrustStoreConfig?: {
          TrustStoreId: string;
          AdvertiseTrustStoreCaNames?: boolean;
          IgnoreCertificateExpiry?: boolean;
        };
      };
      ConnectionFunctionAssociation?: { Id: string };
    }>;
  };
};

/** The input of the method `listDistributionsByWebACLId`. */
export type ListDistributionsByWebACLIdInput = {
  Marker?: string;
  MaxItems?: number;
  WebACLId: string;
};

/** What the method `listDistributionsByWebACLId` returns. */
export type ListDistributionsByWebACLIdOutput = {
  DistributionList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items: Array<{
      Id: string;
      ARN: string;
      ETag: string;
      Status: string;
      LastModifiedTime: Date;
      DomainName: string;
      Aliases?: { Quantity: number; Items?: Array<string> };
      Origins: {
        Quantity: number;
        Items: Array<{
          Id: string;
          DomainName: string;
          OriginPath: string;
          CustomHeaders: {
            Quantity: number;
            Items?: Array<{ HeaderName: string; HeaderValue: string }>;
          };
          S3OriginConfig?: {
            OriginAccessIdentity: string;
            OriginReadTimeout: number;
          };
          CustomOriginConfig: {
            HTTPPort: number;
            HTTPSPort: number;
            OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
            OriginSslProtocols: {
              Quantity: number;
              Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
            };
            OriginReadTimeout: number;
            OriginKeepaliveTimeout: number;
            IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
            OriginMtlsConfig?: { ClientCertificateArn: string };
            OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
          };
          VpcOriginConfig?: {
            VpcOriginId: string;
            OwnerAccountId?: string;
            OriginReadTimeout?: number;
            OriginKeepaliveTimeout?: number;
            OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
          };
          ConnectionAttempts: number;
          ConnectionTimeout: number;
          ResponseCompletionTimeout?: number;
          OriginShield: { Enabled: boolean; OriginShieldRegion?: string };
          OriginAccessControlId: string;
        }>;
      };
      OriginGroups: {
        Quantity: number;
        Items?: Array<{
          Id: string;
          FailoverCriteria: {
            StatusCodes: { Quantity: number; Items: Array<number> };
          };
          Members: { Quantity: number; Items: Array<{ OriginId: string }> };
          SelectionCriteria: distribution.DistributionOriginGroupsItemsSelectionCriteria;
        }>;
      };
      DefaultCacheBehavior: {
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
        AllowedMethods: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress: boolean;
        LambdaFunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      };
      CacheBehaviors: {
        Quantity: number;
        Items?: Array<{
          PathPattern: string;
          TargetOriginId: string;
          TrustedSigners?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          TrustedKeyGroups?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
          AllowedMethods: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
            CachedMethods?: {
              Quantity: number;
              Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
            };
          };
          SmoothStreaming?: boolean;
          Compress?: boolean;
          LambdaFunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              LambdaFunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
              IncludeBody?: boolean;
            }>;
          };
          FunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              FunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
            }>;
          };
          FieldLevelEncryptionId?: string;
          RealtimeLogConfigArn?: string;
          CachePolicyId?: string;
          OriginRequestPolicyId?: string;
          ResponseHeadersPolicyId?: string;
          GrpcConfig?: { Enabled: boolean };
          ForwardedValues?: {
            QueryString: boolean;
            Cookies: {
              Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
              WhitelistedNames?: { Quantity: number; Items?: Array<string> };
            };
            Headers?: { Quantity: number; Items?: Array<string> };
            QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
          };
          MinTTL?: number;
          DefaultTTL?: number;
          MaxTTL?: number;
        }>;
      };
      CustomErrorResponses: {
        Quantity: number;
        Items?: Array<{
          ErrorCode: number;
          ResponsePagePath: string;
          ResponseCode: string;
          ErrorCachingMinTTL?: number;
        }>;
      };
      Comment: string;
      PriceClass?: distribution.DistributionPriceClass;
      Enabled: boolean;
      ViewerCertificate: {
        CloudFrontDefaultCertificate?: boolean;
        IAMCertificateId?: string;
        ACMCertificateArn?: string;
        SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
        MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
        Certificate?: string;
        CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
      };
      Restrictions: {
        GeoRestriction: {
          RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
          Quantity: number;
          Items?: Array<string>;
        };
      };
      WebACLId: string;
      HttpVersion: distribution.DistributionHttpVersion;
      IsIPV6Enabled?: boolean;
      AliasICPRecordals?: Array<{
        CNAME: string;
        ICPRecordalStatus: distribution.DistributionAliasICPRecordalsICPRecordalStatus;
      }>;
      Staging?: boolean;
      ConnectionMode?: distribution.DistributionConnectionMode;
      AnycastIpListId?: string;
      ViewerMtlsConfig?: {
        Mode?: distribution.DistributionViewerMtlsConfigMode;
        TrustStoreConfig?: {
          TrustStoreId: string;
          AdvertiseTrustStoreCaNames?: boolean;
          IgnoreCertificateExpiry?: boolean;
        };
      };
      ConnectionFunctionAssociation?: { Id: string };
    }>;
  };
};

/** The input of the method `listDistributionsByCachePolicyId`. */
export type ListDistributionsByCachePolicyIdInput = {
  Marker?: string;
  MaxItems?: number;
  CachePolicyId: string;
};

/** What the method `listDistributionsByCachePolicyId` returns. */
export type ListDistributionsByCachePolicyIdOutput = {
  DistributionIdList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items: Array<string>;
  };
};

/** The input of the method `listDistributionsByKeyGroup`. */
export type ListDistributionsByKeyGroupInput = {
  Marker?: string;
  MaxItems?: number;
  KeyGroupId: string;
};

/** What the method `listDistributionsByKeyGroup` returns. */
export type ListDistributionsByKeyGroupOutput = {
  DistributionIdList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items: Array<string>;
  };
};

/** The input of the method `listDistributionsByOriginRequestPolicyId`. */
export type ListDistributionsByOriginRequestPolicyIdInput = {
  Marker?: string;
  MaxItems?: number;
  OriginRequestPolicyId: string;
};

/** What the method `listDistributionsByOriginRequestPolicyId` returns. */
export type ListDistributionsByOriginRequestPolicyIdOutput = {
  DistributionIdList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items: Array<string>;
  };
};

/** The input of the method `listDistributionsByResponseHeadersPolicyId`. */
export type ListDistributionsByResponseHeadersPolicyIdInput = {
  Marker?: string;
  MaxItems?: number;
  ResponseHeadersPolicyId: string;
};

/** What the method `listDistributionsByResponseHeadersPolicyId` returns. */
export type ListDistributionsByResponseHeadersPolicyIdOutput = {
  DistributionIdList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items: Array<string>;
  };
};

/** The input of the method `listDistributionsByVpcOriginId`. */
export type ListDistributionsByVpcOriginIdInput = {
  Marker?: string;
  MaxItems?: number;
  VpcOriginId: string;
};

/** What the method `listDistributionsByVpcOriginId` returns. */
export type ListDistributionsByVpcOriginIdOutput = {
  DistributionIdList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items: Array<string>;
  };
};

/** The input of the method `listDistributionsByOwnedResource`. */
export type ListDistributionsByOwnedResourceInput = {
  Marker?: string;
  MaxItems?: number;
  ResourceArn: string;
};

/** What the method `listDistributionsByOwnedResource` returns. */
export type ListDistributionsByOwnedResourceOutput = {
  DistributionList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items: Array<{ DistributionId: string; OwnerAccountId: string }>;
  };
};

/** The input of the method `copyDistribution`. */
export type CopyDistributionInput = {
  PrimaryDistributionId: string;
  Staging: boolean;
  IfMatch: string;
  CallerReference: string;
  Enabled?: boolean;
};

/** What the method `copyDistribution` returns. */
export type CopyDistributionOutput = {
  Distribution: {
    Id: string;
    ARN: string;
    Status: string;
    LastModifiedTime: Date;
    InProgressInvalidationBatches: number;
    DomainName: string;
    ActiveTrustedSigners: {
      Enabled: boolean;
      Quantity: number;
      Items: Array<{
        AwsAccountNumber: string;
        KeyPairIds: { Quantity: number; Items: Array<string> };
      }>;
    };
    ActiveTrustedKeyGroups: {
      Enabled: boolean;
      Quantity: number;
      Items: Array<{
        KeyGroupId: string;
        KeyPairIds: { Quantity: number; Items: Array<string> };
      }>;
    };
    AliasICPRecordals?: Array<{
      CNAME: string;
      ICPRecordalStatus: distribution.DistributionAliasICPRecordalsICPRecordalStatus;
    }>;
    DistributionConfig: {
      CallerReference: string;
      Aliases?: { Quantity: number; Items?: Array<string> };
      DefaultRootObject: string;
      Origins: {
        Quantity: number;
        Items: Array<{
          Id: string;
          DomainName: string;
          OriginPath: string;
          CustomHeaders: {
            Quantity: number;
            Items?: Array<{ HeaderName: string; HeaderValue: string }>;
          };
          S3OriginConfig?: {
            OriginAccessIdentity: string;
            OriginReadTimeout: number;
          };
          CustomOriginConfig: {
            HTTPPort: number;
            HTTPSPort: number;
            OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
            OriginSslProtocols: {
              Quantity: number;
              Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
            };
            OriginReadTimeout: number;
            OriginKeepaliveTimeout: number;
            IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
            OriginMtlsConfig?: { ClientCertificateArn: string };
            OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
          };
          VpcOriginConfig?: {
            VpcOriginId: string;
            OwnerAccountId?: string;
            OriginReadTimeout?: number;
            OriginKeepaliveTimeout?: number;
            OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
          };
          ConnectionAttempts: number;
          ConnectionTimeout: number;
          ResponseCompletionTimeout?: number;
          OriginShield: { Enabled: boolean; OriginShieldRegion?: string };
          OriginAccessControlId: string;
        }>;
      };
      OriginGroups: {
        Quantity: number;
        Items?: Array<{
          Id: string;
          FailoverCriteria: {
            StatusCodes: { Quantity: number; Items: Array<number> };
          };
          Members: { Quantity: number; Items: Array<{ OriginId: string }> };
          SelectionCriteria: distribution.DistributionOriginGroupsItemsSelectionCriteria;
        }>;
      };
      DefaultCacheBehavior: {
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
        AllowedMethods: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress: boolean;
        LambdaFunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      };
      CacheBehaviors: {
        Quantity: number;
        Items?: Array<{
          PathPattern: string;
          TargetOriginId: string;
          TrustedSigners?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          TrustedKeyGroups?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
          AllowedMethods: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
            CachedMethods?: {
              Quantity: number;
              Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
            };
          };
          SmoothStreaming?: boolean;
          Compress?: boolean;
          LambdaFunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              LambdaFunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
              IncludeBody?: boolean;
            }>;
          };
          FunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              FunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
            }>;
          };
          FieldLevelEncryptionId?: string;
          RealtimeLogConfigArn?: string;
          CachePolicyId?: string;
          OriginRequestPolicyId?: string;
          ResponseHeadersPolicyId?: string;
          GrpcConfig?: { Enabled: boolean };
          ForwardedValues?: {
            QueryString: boolean;
            Cookies: {
              Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
              WhitelistedNames?: { Quantity: number; Items?: Array<string> };
            };
            Headers?: { Quantity: number; Items?: Array<string> };
            QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
          };
          MinTTL?: number;
          DefaultTTL?: number;
          MaxTTL?: number;
        }>;
      };
      CustomErrorResponses: {
        Quantity: number;
        Items?: Array<{
          ErrorCode: number;
          ResponsePagePath: string;
          ResponseCode: string;
          ErrorCachingMinTTL?: number;
        }>;
      };
      Comment: string;
      Logging: {
        Enabled?: boolean;
        IncludeCookies?: boolean;
        Bucket?: string;
        Prefix?: string;
      };
      PriceClass?: distribution.DistributionPriceClass;
      Enabled: boolean;
      ViewerCertificate: {
        CloudFrontDefaultCertificate?: boolean;
        IAMCertificateId?: string;
        ACMCertificateArn?: string;
        SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
        MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
        Certificate?: string;
        CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
      };
      Restrictions: {
        GeoRestriction: {
          RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
          Quantity: number;
          Items?: Array<string>;
        };
      };
      WebACLId: string;
      HttpVersion: distribution.DistributionHttpVersion;
      IsIPV6Enabled?: boolean;
      ContinuousDeploymentPolicyId?: string;
      Staging?: boolean;
      AnycastIpListId?: string;
      TenantConfig?: {
        ParameterDefinitions?: Array<{
          Name: string;
          Definition: {
            StringSchema?: {
              Comment?: string;
              DefaultValue?: string;
              Required: boolean;
            };
          };
        }>;
      };
      ConnectionMode?: distribution.DistributionConnectionMode;
      ViewerMtlsConfig?: {
        Mode?: distribution.DistributionViewerMtlsConfigMode;
        TrustStoreConfig?: {
          TrustStoreId: string;
          AdvertiseTrustStoreCaNames?: boolean;
          IgnoreCertificateExpiry?: boolean;
        };
      };
      ConnectionFunctionAssociation?: { Id: string };
      CacheTagConfig?: { HeaderName: string };
    };
  };
  ETag: string;
  Location: string;
};

/** The input of the method `updateDistributionWithStagingConfig`. */
export type UpdateDistributionWithStagingConfigInput = {
  Id: string;
  StagingDistributionId?: string;
  IfMatch: string;
};

/** What the method `updateDistributionWithStagingConfig` returns. */
export type UpdateDistributionWithStagingConfigOutput = {
  Distribution: {
    Id: string;
    ARN: string;
    Status: string;
    LastModifiedTime: Date;
    InProgressInvalidationBatches: number;
    DomainName: string;
    ActiveTrustedSigners: {
      Enabled: boolean;
      Quantity: number;
      Items: Array<{
        AwsAccountNumber: string;
        KeyPairIds: { Quantity: number; Items: Array<string> };
      }>;
    };
    ActiveTrustedKeyGroups: {
      Enabled: boolean;
      Quantity: number;
      Items: Array<{
        KeyGroupId: string;
        KeyPairIds: { Quantity: number; Items: Array<string> };
      }>;
    };
    AliasICPRecordals?: Array<{
      CNAME: string;
      ICPRecordalStatus: distribution.DistributionAliasICPRecordalsICPRecordalStatus;
    }>;
    DistributionConfig: {
      CallerReference: string;
      Aliases?: { Quantity: number; Items?: Array<string> };
      DefaultRootObject: string;
      Origins: {
        Quantity: number;
        Items: Array<{
          Id: string;
          DomainName: string;
          OriginPath: string;
          CustomHeaders: {
            Quantity: number;
            Items?: Array<{ HeaderName: string; HeaderValue: string }>;
          };
          S3OriginConfig?: {
            OriginAccessIdentity: string;
            OriginReadTimeout: number;
          };
          CustomOriginConfig: {
            HTTPPort: number;
            HTTPSPort: number;
            OriginProtocolPolicy: distribution.DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
            OriginSslProtocols: {
              Quantity: number;
              Items: Array<distribution.DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
            };
            OriginReadTimeout: number;
            OriginKeepaliveTimeout: number;
            IpAddressType?: distribution.DistributionOriginsItemsCustomOriginConfigIpAddressType;
            OriginMtlsConfig?: { ClientCertificateArn: string };
            OriginHttpVersion?: distribution.DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
          };
          VpcOriginConfig?: {
            VpcOriginId: string;
            OwnerAccountId?: string;
            OriginReadTimeout?: number;
            OriginKeepaliveTimeout?: number;
            OriginHttpVersion?: distribution.DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
          };
          ConnectionAttempts: number;
          ConnectionTimeout: number;
          ResponseCompletionTimeout?: number;
          OriginShield: { Enabled: boolean; OriginShieldRegion?: string };
          OriginAccessControlId: string;
        }>;
      };
      OriginGroups: {
        Quantity: number;
        Items?: Array<{
          Id: string;
          FailoverCriteria: {
            StatusCodes: { Quantity: number; Items: Array<number> };
          };
          Members: { Quantity: number; Items: Array<{ OriginId: string }> };
          SelectionCriteria: distribution.DistributionOriginGroupsItemsSelectionCriteria;
        }>;
      };
      DefaultCacheBehavior: {
        TargetOriginId: string;
        TrustedSigners?: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        TrustedKeyGroups: {
          Enabled: boolean;
          Quantity: number;
          Items?: Array<string>;
        };
        ViewerProtocolPolicy: distribution.DistributionDefaultCacheBehaviorViewerProtocolPolicy;
        AllowedMethods: {
          Quantity: number;
          Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsItems>;
          CachedMethods?: {
            Quantity: number;
            Items: Array<distribution.DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
          };
        };
        SmoothStreaming?: boolean;
        Compress: boolean;
        LambdaFunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            LambdaFunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
            IncludeBody?: boolean;
          }>;
        };
        FunctionAssociations: {
          Quantity: number;
          Items?: Array<{
            FunctionARN: string;
            EventType: distribution.DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
          }>;
        };
        FieldLevelEncryptionId: string;
        RealtimeLogConfigArn?: string;
        CachePolicyId?: string;
        OriginRequestPolicyId?: string;
        ResponseHeadersPolicyId?: string;
        GrpcConfig: { Enabled: boolean };
        ForwardedValues?: {
          QueryString: boolean;
          Cookies: {
            Forward: distribution.DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
            WhitelistedNames?: { Quantity: number; Items?: Array<string> };
          };
          Headers?: { Quantity: number; Items?: Array<string> };
          QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
        };
        MinTTL?: number;
        DefaultTTL?: number;
        MaxTTL?: number;
      };
      CacheBehaviors: {
        Quantity: number;
        Items?: Array<{
          PathPattern: string;
          TargetOriginId: string;
          TrustedSigners?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          TrustedKeyGroups?: {
            Enabled: boolean;
            Quantity: number;
            Items?: Array<string>;
          };
          ViewerProtocolPolicy: distribution.DistributionCacheBehaviorsItemsViewerProtocolPolicy;
          AllowedMethods: {
            Quantity: number;
            Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsItems>;
            CachedMethods?: {
              Quantity: number;
              Items: Array<distribution.DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
            };
          };
          SmoothStreaming?: boolean;
          Compress?: boolean;
          LambdaFunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              LambdaFunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
              IncludeBody?: boolean;
            }>;
          };
          FunctionAssociations: {
            Quantity: number;
            Items?: Array<{
              FunctionARN: string;
              EventType: distribution.DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
            }>;
          };
          FieldLevelEncryptionId?: string;
          RealtimeLogConfigArn?: string;
          CachePolicyId?: string;
          OriginRequestPolicyId?: string;
          ResponseHeadersPolicyId?: string;
          GrpcConfig?: { Enabled: boolean };
          ForwardedValues?: {
            QueryString: boolean;
            Cookies: {
              Forward: distribution.DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
              WhitelistedNames?: { Quantity: number; Items?: Array<string> };
            };
            Headers?: { Quantity: number; Items?: Array<string> };
            QueryStringCacheKeys?: { Quantity: number; Items?: Array<string> };
          };
          MinTTL?: number;
          DefaultTTL?: number;
          MaxTTL?: number;
        }>;
      };
      CustomErrorResponses: {
        Quantity: number;
        Items?: Array<{
          ErrorCode: number;
          ResponsePagePath: string;
          ResponseCode: string;
          ErrorCachingMinTTL?: number;
        }>;
      };
      Comment: string;
      Logging: {
        Enabled?: boolean;
        IncludeCookies?: boolean;
        Bucket?: string;
        Prefix?: string;
      };
      PriceClass?: distribution.DistributionPriceClass;
      Enabled: boolean;
      ViewerCertificate: {
        CloudFrontDefaultCertificate?: boolean;
        IAMCertificateId?: string;
        ACMCertificateArn?: string;
        SSLSupportMethod?: distribution.DistributionViewerCertificateSSLSupportMethod;
        MinimumProtocolVersion?: distribution.DistributionViewerCertificateMinimumProtocolVersion;
        Certificate?: string;
        CertificateSource?: distribution.DistributionViewerCertificateCertificateSource;
      };
      Restrictions: {
        GeoRestriction: {
          RestrictionType: distribution.DistributionRestrictionsGeoRestrictionRestrictionType;
          Quantity: number;
          Items?: Array<string>;
        };
      };
      WebACLId: string;
      HttpVersion: distribution.DistributionHttpVersion;
      IsIPV6Enabled?: boolean;
      ContinuousDeploymentPolicyId?: string;
      Staging?: boolean;
      AnycastIpListId?: string;
      TenantConfig?: {
        ParameterDefinitions?: Array<{
          Name: string;
          Definition: {
            StringSchema?: {
              Comment?: string;
              DefaultValue?: string;
              Required: boolean;
            };
          };
        }>;
      };
      ConnectionMode?: distribution.DistributionConnectionMode;
      ViewerMtlsConfig?: {
        Mode?: distribution.DistributionViewerMtlsConfigMode;
        TrustStoreConfig?: {
          TrustStoreId: string;
          AdvertiseTrustStoreCaNames?: boolean;
          IgnoreCertificateExpiry?: boolean;
        };
      };
      ConnectionFunctionAssociation?: { Id: string };
      CacheTagConfig?: { HeaderName: string };
    };
  };
  ETag: string;
};

/** The input of the method `associateAlias`. */
export type AssociateAliasInput = {
  TargetDistributionId: string;
  Alias: string;
};

/** What the method `associateAlias` returns. */
export type AssociateAliasOutput = {};

/** The input of the method `listConflictingAliases`. */
export type ListConflictingAliasesInput = {
  DistributionId: string;
  Alias: string;
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listConflictingAliases` returns. */
export type ListConflictingAliasesOutput = {
  ConflictingAliasesList: {
    NextMarker?: string;
    MaxItems: number;
    Quantity: number;
    Items: Array<{ Alias: string; DistributionId: string; AccountId: string }>;
  };
};

/** The input of the method `associateDistributionWebACL`. */
export type AssociateDistributionWebACLInput = {
  Id: string;
  WebACLArn: string;
  IfMatch: string;
};

/** What the method `associateDistributionWebACL` returns. */
export type AssociateDistributionWebACLOutput = {
  Id: string;
  WebACLArn: string;
  ETag: string;
};

/** The input of the method `disassociateDistributionWebACL`. */
export type DisassociateDistributionWebACLInput = {
  Id: string;
  IfMatch: string;
};

/** What the method `disassociateDistributionWebACL` returns. */
export type DisassociateDistributionWebACLOutput = { Id: string; ETag: string };

/** The input of the method `createFieldLevelEncryptionConfig`. */
export type CreateFieldLevelEncryptionConfigInput = {
  FieldLevelEncryptionConfig: {
    CallerReference: string;
    Comment?: string;
    QueryArgProfileConfig?: {
      ForwardWhenQueryArgProfileIsUnknown: boolean;
      QueryArgProfiles?: {
        Quantity: number;
        Items?: Array<{ QueryArg: string; ProfileId: string }>;
      };
    };
    ContentTypeProfileConfig?: {
      ForwardWhenContentTypeIsUnknown: boolean;
      ContentTypeProfiles?: {
        Quantity: number;
        Items?: Array<{
          Format: fieldLevelEncryption.FieldLevelEncryptionContentTypeProfileConfigContentTypeProfilesItemsFormat;
          ContentType: string;
          ProfileId?: string;
        }>;
      };
    };
  };
};

/** What the method `createFieldLevelEncryptionConfig` returns. */
export type CreateFieldLevelEncryptionConfigOutput = {
  FieldLevelEncryption: {
    Id: string;
    LastModifiedTime: Date;
    FieldLevelEncryptionConfig: {
      CallerReference: string;
      Comment: string;
      QueryArgProfileConfig: {
        ForwardWhenQueryArgProfileIsUnknown: boolean;
        QueryArgProfiles?: {
          Quantity: number;
          Items?: Array<{ QueryArg: string; ProfileId: string }>;
        };
      };
      ContentTypeProfileConfig: {
        ForwardWhenContentTypeIsUnknown: boolean;
        ContentTypeProfiles?: {
          Quantity: number;
          Items?: Array<{
            Format: fieldLevelEncryption.FieldLevelEncryptionContentTypeProfileConfigContentTypeProfilesItemsFormat;
            ContentType: string;
            ProfileId: string;
          }>;
        };
      };
    };
  };
  ETag: string;
  Location: string;
};

/** The input of the method `getFieldLevelEncryption`. */
export type GetFieldLevelEncryptionInput = { Id: string };

/** What the method `getFieldLevelEncryption` returns. */
export type GetFieldLevelEncryptionOutput = {
  FieldLevelEncryption: {
    Id: string;
    LastModifiedTime: Date;
    FieldLevelEncryptionConfig: {
      CallerReference: string;
      Comment: string;
      QueryArgProfileConfig: {
        ForwardWhenQueryArgProfileIsUnknown: boolean;
        QueryArgProfiles?: {
          Quantity: number;
          Items?: Array<{ QueryArg: string; ProfileId: string }>;
        };
      };
      ContentTypeProfileConfig: {
        ForwardWhenContentTypeIsUnknown: boolean;
        ContentTypeProfiles?: {
          Quantity: number;
          Items?: Array<{
            Format: fieldLevelEncryption.FieldLevelEncryptionContentTypeProfileConfigContentTypeProfilesItemsFormat;
            ContentType: string;
            ProfileId: string;
          }>;
        };
      };
    };
  };
  ETag: string;
};

/** The input of the method `getFieldLevelEncryptionConfig`. */
export type GetFieldLevelEncryptionConfigInput = { Id: string };

/** What the method `getFieldLevelEncryptionConfig` returns. */
export type GetFieldLevelEncryptionConfigOutput = {
  FieldLevelEncryptionConfig: {
    CallerReference: string;
    Comment: string;
    QueryArgProfileConfig: {
      ForwardWhenQueryArgProfileIsUnknown: boolean;
      QueryArgProfiles?: {
        Quantity: number;
        Items?: Array<{ QueryArg: string; ProfileId: string }>;
      };
    };
    ContentTypeProfileConfig: {
      ForwardWhenContentTypeIsUnknown: boolean;
      ContentTypeProfiles?: {
        Quantity: number;
        Items?: Array<{
          Format: fieldLevelEncryption.FieldLevelEncryptionContentTypeProfileConfigContentTypeProfilesItemsFormat;
          ContentType: string;
          ProfileId: string;
        }>;
      };
    };
  };
  ETag: string;
};

/** The input of the method `updateFieldLevelEncryptionConfig`. */
export type UpdateFieldLevelEncryptionConfigInput = {
  Id: string;
  IfMatch: string;
  FieldLevelEncryptionConfig: {
    CallerReference: string;
    Comment?: string;
    QueryArgProfileConfig: {
      ForwardWhenQueryArgProfileIsUnknown: boolean;
      QueryArgProfiles: {
        Quantity: number;
        Items?: Array<{ QueryArg: string; ProfileId: string }>;
      };
    };
    ContentTypeProfileConfig: {
      ForwardWhenContentTypeIsUnknown: boolean;
      ContentTypeProfiles: {
        Quantity: number;
        Items?: Array<{
          Format: fieldLevelEncryption.FieldLevelEncryptionContentTypeProfileConfigContentTypeProfilesItemsFormat;
          ContentType: string;
          ProfileId: string;
        }>;
      };
    };
  };
};

/** What the method `updateFieldLevelEncryptionConfig` returns. */
export type UpdateFieldLevelEncryptionConfigOutput = {
  FieldLevelEncryption: {
    Id: string;
    LastModifiedTime: Date;
    FieldLevelEncryptionConfig: {
      CallerReference: string;
      Comment: string;
      QueryArgProfileConfig: {
        ForwardWhenQueryArgProfileIsUnknown: boolean;
        QueryArgProfiles?: {
          Quantity: number;
          Items?: Array<{ QueryArg: string; ProfileId: string }>;
        };
      };
      ContentTypeProfileConfig: {
        ForwardWhenContentTypeIsUnknown: boolean;
        ContentTypeProfiles?: {
          Quantity: number;
          Items?: Array<{
            Format: fieldLevelEncryption.FieldLevelEncryptionContentTypeProfileConfigContentTypeProfilesItemsFormat;
            ContentType: string;
            ProfileId: string;
          }>;
        };
      };
    };
  };
  ETag: string;
};

/** The input of the method `deleteFieldLevelEncryptionConfig`. */
export type DeleteFieldLevelEncryptionConfigInput = {
  Id: string;
  IfMatch: string;
};

/** What the method `deleteFieldLevelEncryptionConfig` returns. */
export type DeleteFieldLevelEncryptionConfigOutput = {};

/** The input of the method `listFieldLevelEncryptionConfigs`. */
export type ListFieldLevelEncryptionConfigsInput = {
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listFieldLevelEncryptionConfigs` returns. */
export type ListFieldLevelEncryptionConfigsOutput = {
  FieldLevelEncryptionList: {
    Items?: Array<{
      Id: string;
      LastModifiedTime: Date;
      Comment: string;
      QueryArgProfileConfig: {
        ForwardWhenQueryArgProfileIsUnknown: boolean;
        QueryArgProfiles?: {
          Quantity: number;
          Items?: Array<{ QueryArg: string; ProfileId: string }>;
        };
      };
      ContentTypeProfileConfig: {
        ForwardWhenContentTypeIsUnknown: boolean;
        ContentTypeProfiles?: {
          Quantity: number;
          Items?: Array<{
            Format: fieldLevelEncryption.FieldLevelEncryptionContentTypeProfileConfigContentTypeProfilesItemsFormat;
            ContentType: string;
            ProfileId: string;
          }>;
        };
      };
    }>;
    NextMarker?: string;
    MaxItems: number;
    Quantity: number;
  };
};

/** The input of the method `createFieldLevelEncryptionProfile`. */
export type CreateFieldLevelEncryptionProfileInput = {
  FieldLevelEncryptionProfileConfig: {
    Name: string;
    CallerReference: string;
    Comment?: string;
    EncryptionEntities: {
      Quantity: number;
      Items: Array<{
        PublicKeyId: string;
        ProviderId: string;
        FieldPatterns: { Quantity: number; Items: Array<string> };
      }>;
    };
  };
};

/** What the method `createFieldLevelEncryptionProfile` returns. */
export type CreateFieldLevelEncryptionProfileOutput = {
  FieldLevelEncryptionProfile: {
    Id: string;
    LastModifiedTime: Date;
    FieldLevelEncryptionProfileConfig: {
      Name: string;
      CallerReference: string;
      Comment: string;
      EncryptionEntities: {
        Quantity: number;
        Items: Array<{
          PublicKeyId: string;
          ProviderId: string;
          FieldPatterns: { Quantity: number; Items: Array<string> };
        }>;
      };
    };
  };
  ETag: string;
  Location: string;
};

/** The input of the method `getFieldLevelEncryptionProfile`. */
export type GetFieldLevelEncryptionProfileInput = { Id: string };

/** What the method `getFieldLevelEncryptionProfile` returns. */
export type GetFieldLevelEncryptionProfileOutput = {
  FieldLevelEncryptionProfile: {
    Id: string;
    LastModifiedTime: Date;
    FieldLevelEncryptionProfileConfig: {
      Name: string;
      CallerReference: string;
      Comment: string;
      EncryptionEntities: {
        Quantity: number;
        Items: Array<{
          PublicKeyId: string;
          ProviderId: string;
          FieldPatterns: { Quantity: number; Items: Array<string> };
        }>;
      };
    };
  };
  ETag: string;
};

/** The input of the method `getFieldLevelEncryptionProfileConfig`. */
export type GetFieldLevelEncryptionProfileConfigInput = { Id: string };

/** What the method `getFieldLevelEncryptionProfileConfig` returns. */
export type GetFieldLevelEncryptionProfileConfigOutput = {
  FieldLevelEncryptionProfileConfig: {
    Name: string;
    CallerReference: string;
    Comment: string;
    EncryptionEntities: {
      Quantity: number;
      Items: Array<{
        PublicKeyId: string;
        ProviderId: string;
        FieldPatterns: { Quantity: number; Items: Array<string> };
      }>;
    };
  };
  ETag: string;
};

/** The input of the method `updateFieldLevelEncryptionProfile`. */
export type UpdateFieldLevelEncryptionProfileInput = {
  Id: string;
  IfMatch: string;
  FieldLevelEncryptionProfileConfig: {
    Name: string;
    CallerReference: string;
    Comment?: string;
    EncryptionEntities: {
      Quantity: number;
      Items: Array<{
        PublicKeyId: string;
        ProviderId: string;
        FieldPatterns: { Quantity: number; Items: Array<string> };
      }>;
    };
  };
};

/** What the method `updateFieldLevelEncryptionProfile` returns. */
export type UpdateFieldLevelEncryptionProfileOutput = {
  FieldLevelEncryptionProfile: {
    Id: string;
    LastModifiedTime: Date;
    FieldLevelEncryptionProfileConfig: {
      Name: string;
      CallerReference: string;
      Comment: string;
      EncryptionEntities: {
        Quantity: number;
        Items: Array<{
          PublicKeyId: string;
          ProviderId: string;
          FieldPatterns: { Quantity: number; Items: Array<string> };
        }>;
      };
    };
  };
  ETag: string;
};

/** The input of the method `deleteFieldLevelEncryptionProfile`. */
export type DeleteFieldLevelEncryptionProfileInput = {
  Id: string;
  IfMatch: string;
};

/** What the method `deleteFieldLevelEncryptionProfile` returns. */
export type DeleteFieldLevelEncryptionProfileOutput = {};

/** The input of the method `listFieldLevelEncryptionProfiles`. */
export type ListFieldLevelEncryptionProfilesInput = {
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listFieldLevelEncryptionProfiles` returns. */
export type ListFieldLevelEncryptionProfilesOutput = {
  FieldLevelEncryptionProfileList: {
    Items?: Array<{
      Id: string;
      LastModifiedTime: Date;
      Name: string;
      Comment: string;
      EncryptionEntities: {
        Quantity: number;
        Items: Array<{
          PublicKeyId: string;
          ProviderId: string;
          FieldPatterns: { Quantity: number; Items: Array<string> };
        }>;
      };
    }>;
    NextMarker?: string;
    MaxItems: number;
    Quantity: number;
  };
};

/** The input of the method `createFunction`. */
export type CreateFunctionInput = {
  Name: string;
  FunctionConfig:
    | { Comment: string; Runtime: "cloudfront-js-1.0" }
    | {
        Comment: string;
        Runtime: "cloudfront-js-2.0";
        KeyValueStoreAssociations?: {
          Quantity: number;
          Items?: Array<{ KeyValueStoreARN: string }>;
        };
      };
  FunctionCode: Uint8Array;
  Tags?: { Items?: Array<{ Key: string; Value?: string }> };
};

/** What the method `createFunction` returns. */
export type CreateFunctionOutput = {
  FunctionSummary: {
    Name: string;
    Status: string;
    FunctionConfig: {
      Comment: string;
      Runtime: function_.FunctionConfigRuntime;
      KeyValueStoreAssociations?: {
        Quantity: number;
        Items?: Array<{ KeyValueStoreARN: string }>;
      };
    };
    FunctionMetadata: {
      FunctionARN: string;
      Stage: "DEVELOPMENT" | "LIVE";
      CreatedTime: Date;
      LastModifiedTime: Date;
    };
  };
  ETag: string;
  Location: string;
};

/** The input of the method `describeFunction`. */
export type DescribeFunctionInput = {
  Name: string;
  Stage?: "DEVELOPMENT" | "LIVE";
};

/** What the method `describeFunction` returns. */
export type DescribeFunctionOutput = {
  FunctionSummary: {
    Name: string;
    Status: string;
    FunctionConfig: {
      Comment: string;
      Runtime: function_.FunctionConfigRuntime;
      KeyValueStoreAssociations?: {
        Quantity: number;
        Items?: Array<{ KeyValueStoreARN: string }>;
      };
    };
    FunctionMetadata: {
      FunctionARN: string;
      Stage: "DEVELOPMENT" | "LIVE";
      CreatedTime: Date;
      LastModifiedTime: Date;
    };
  };
  ETag: string;
};

/** The input of the method `getFunction`. */
export type GetFunctionInput = { Name: string; Stage?: "DEVELOPMENT" | "LIVE" };

/** What the method `getFunction` returns. */
export type GetFunctionOutput = {
  FunctionCode: Uint8Array;
  ETag: string;
  ContentType: string;
};

/** The input of the method `updateFunction`. */
export type UpdateFunctionInput = {
  Name: string;
  IfMatch: string;
  FunctionConfig:
    | { Comment: string; Runtime: "cloudfront-js-1.0" }
    | {
        Comment: string;
        Runtime: "cloudfront-js-2.0";
        KeyValueStoreAssociations?: {
          Quantity: number;
          Items?: Array<{ KeyValueStoreARN: string }>;
        };
      };
  FunctionCode: Uint8Array;
};

/** What the method `updateFunction` returns. */
export type UpdateFunctionOutput = {
  FunctionSummary: {
    Name: string;
    Status: string;
    FunctionConfig: {
      Comment: string;
      Runtime: function_.FunctionConfigRuntime;
      KeyValueStoreAssociations?: {
        Quantity: number;
        Items?: Array<{ KeyValueStoreARN: string }>;
      };
    };
    FunctionMetadata: {
      FunctionARN: string;
      Stage: "DEVELOPMENT" | "LIVE";
      CreatedTime: Date;
      LastModifiedTime: Date;
    };
  };
  ETag: string;
};

/** The input of the method `deleteFunction`. */
export type DeleteFunctionInput = { Name: string; IfMatch: string };

/** What the method `deleteFunction` returns. */
export type DeleteFunctionOutput = {};

/** The input of the method `publishFunction`. */
export type PublishFunctionInput = { Name: string; IfMatch: string };

/** What the method `publishFunction` returns. */
export type PublishFunctionOutput = {
  FunctionSummary: {
    Name: string;
    Status: string;
    FunctionConfig: {
      Comment: string;
      Runtime: function_.FunctionConfigRuntime;
      KeyValueStoreAssociations?: {
        Quantity: number;
        Items?: Array<{ KeyValueStoreARN: string }>;
      };
    };
    FunctionMetadata: {
      FunctionARN: string;
      Stage: "DEVELOPMENT" | "LIVE";
      CreatedTime: Date;
      LastModifiedTime: Date;
    };
  };
};

/** The input of the method `testFunction`. */
export type TestFunctionInput = {
  Name: string;
  IfMatch: string;
  Stage?: "DEVELOPMENT" | "LIVE";
  EventObject: Uint8Array;
};

/** What the method `testFunction` returns. */
export type TestFunctionOutput = {
  TestResult: {
    FunctionSummary: {
      Name: string;
      Status: string;
      FunctionConfig: {
        Comment: string;
        Runtime: "cloudfront-js-1.0" | "cloudfront-js-2.0";
        KeyValueStoreAssociations?: {
          Quantity: number;
          Items: Array<{ KeyValueStoreARN: string }>;
        };
      };
      FunctionMetadata: {
        FunctionARN: string;
        Stage: "DEVELOPMENT" | "LIVE";
        CreatedTime: Date;
        LastModifiedTime: Date;
      };
    };
    ComputeUtilization: string;
    FunctionExecutionLogs: Array<string>;
    FunctionErrorMessage: string;
    FunctionOutput: string;
  };
};

/** The input of the method `listFunctions`. */
export type ListFunctionsInput = {
  Marker?: string;
  MaxItems?: number;
  Stage?: "DEVELOPMENT" | "LIVE";
};

/** What the method `listFunctions` returns. */
export type ListFunctionsOutput = {
  FunctionList: {
    Items: Array<{
      Name: string;
      FunctionConfig: {
        Runtime: function_.FunctionConfigRuntime;
        KeyValueStoreAssociations?: {
          Quantity: number;
          Items?: Array<{ KeyValueStoreARN: string }>;
        };
      };
      FunctionMetadata: {
        FunctionARN: string;
        Stage: "DEVELOPMENT" | "LIVE";
        CreatedTime: Date;
        LastModifiedTime: Date;
      };
    }>;
    NextMarker?: string;
    MaxItems: number;
    Quantity: number;
  };
};

/** The input of the method `createInvalidation`. */
export type CreateInvalidationInput = {
  DistributionId: string;
  InvalidationBatch: {
    Paths: { Quantity: number; Items?: Array<string> };
    CallerReference: string;
  };
};

/** What the method `createInvalidation` returns. */
export type CreateInvalidationOutput = {
  Location: string;
  Invalidation: {
    Id: string;
    Status: string;
    CreateTime: Date;
    InvalidationBatch: {
      Paths: { Quantity: number; Items?: Array<string> };
      CallerReference: string;
    };
  };
};

/** The input of the method `getInvalidation`. */
export type GetInvalidationInput = { DistributionId: string; Id: string };

/** What the method `getInvalidation` returns. */
export type GetInvalidationOutput = {
  Invalidation: {
    Id: string;
    Status: string;
    CreateTime: Date;
    InvalidationBatch: {
      Paths: { Quantity: number; Items?: Array<string> };
      CallerReference: string;
    };
  };
};

/** The input of the method `listInvalidations`. */
export type ListInvalidationsInput = {
  DistributionId: string;
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listInvalidations` returns. */
export type ListInvalidationsOutput = {
  InvalidationList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items?: Array<{ Id: string; CreateTime: Date; Status: string }>;
  };
};

/** The input of the method `createKeyGroup`. */
export type CreateKeyGroupInput = {
  KeyGroupConfig: { Name: string; Items: Array<string>; Comment?: string };
};

/** What the method `createKeyGroup` returns. */
export type CreateKeyGroupOutput = {
  KeyGroup: {
    Id: string;
    LastModifiedTime: Date;
    KeyGroupConfig: { Name: string; Items: Array<string>; Comment?: string };
  };
  ETag: string;
  Location: string;
};

/** The input of the method `getKeyGroup`. */
export type GetKeyGroupInput = { Id: string };

/** What the method `getKeyGroup` returns. */
export type GetKeyGroupOutput = {
  KeyGroup: {
    Id: string;
    LastModifiedTime: Date;
    KeyGroupConfig: { Name: string; Items: Array<string>; Comment?: string };
  };
  ETag: string;
};

/** The input of the method `getKeyGroupConfig`. */
export type GetKeyGroupConfigInput = { Id: string };

/** What the method `getKeyGroupConfig` returns. */
export type GetKeyGroupConfigOutput = {
  KeyGroupConfig: { Name: string; Items: Array<string>; Comment?: string };
  ETag: string;
};

/** The input of the method `updateKeyGroup`. */
export type UpdateKeyGroupInput = {
  Id: string;
  IfMatch: string;
  KeyGroupConfig: { Name: string; Items: Array<string>; Comment?: string };
};

/** What the method `updateKeyGroup` returns. */
export type UpdateKeyGroupOutput = {
  KeyGroup: {
    Id: string;
    LastModifiedTime: Date;
    KeyGroupConfig: { Name: string; Items: Array<string>; Comment?: string };
  };
  ETag: string;
};

/** The input of the method `deleteKeyGroup`. */
export type DeleteKeyGroupInput = { Id: string; IfMatch: string };

/** What the method `deleteKeyGroup` returns. */
export type DeleteKeyGroupOutput = {};

/** The input of the method `listKeyGroups`. */
export type ListKeyGroupsInput = { Marker?: string; MaxItems?: number };

/** What the method `listKeyGroups` returns. */
export type ListKeyGroupsOutput = {
  KeyGroupList: {
    NextMarker?: string;
    MaxItems: number;
    Quantity: number;
    Items: Array<{
      KeyGroup: {
        Id: string;
        LastModifiedTime: Date;
        KeyGroupConfig: {
          Name: string;
          Items: Array<string>;
          Comment?: string;
        };
      };
    }>;
  };
};

/** The input of the method `createKeyValueStore`. */
export type CreateKeyValueStoreInput = {
  Name: string;
  Comment?: string;
  ImportSource?: {
    SourceType: keyValueStore.KeyValueStoreImportSourceSourceType;
    SourceARN: string;
  };
  Tags?: { Items?: Array<{ Key: string; Value?: string }> };
};

/** What the method `createKeyValueStore` returns. */
export type CreateKeyValueStoreOutput = {
  KeyValueStore: {
    Name: string;
    Id: string;
    ARN: string;
    Comment?: string;
    Status: keyValueStore.KeyValueStoreStatus;
    LastModifiedTime: Date;
  };
  ETag: string;
  Location: string;
};

/** The input of the method `describeKeyValueStore`. */
export type DescribeKeyValueStoreInput = { Name: string };

/** What the method `describeKeyValueStore` returns. */
export type DescribeKeyValueStoreOutput = {
  KeyValueStore: {
    Name: string;
    Id: string;
    ARN: string;
    Comment?: string;
    Status: keyValueStore.KeyValueStoreStatus;
    LastModifiedTime: Date;
  };
  ETag: string;
};

/** The input of the method `listKeyValueStores`. */
export type ListKeyValueStoresInput = {
  Marker?: string;
  MaxItems?: number;
  Status?: "PROVISIONING" | "READY" | "IMPORT_FAILURE";
};

/** What the method `listKeyValueStores` returns. */
export type ListKeyValueStoresOutput = {
  KeyValueStoreList: {
    Items: Array<{
      Name: string;
      Id: string;
      ARN: string;
      Status: keyValueStore.KeyValueStoreStatus;
      LastModifiedTime: Date;
    }>;
    NextMarker?: string;
    MaxItems: number;
    Quantity: number;
  };
};

/** The input of the method `updateKeyValueStore`. */
export type UpdateKeyValueStoreInput = {
  Name: string;
  Comment: string;
  IfMatch: string;
};

/** What the method `updateKeyValueStore` returns. */
export type UpdateKeyValueStoreOutput = {
  KeyValueStore: {
    Name: string;
    Id: string;
    ARN: string;
    Comment?: string;
    Status: keyValueStore.KeyValueStoreStatus;
    LastModifiedTime: Date;
  };
  ETag: string;
};

/** The input of the method `deleteKeyValueStore`. */
export type DeleteKeyValueStoreInput = { Name: string; IfMatch: string };

/** What the method `deleteKeyValueStore` returns. */
export type DeleteKeyValueStoreOutput = {};

/** The input of the method `createMonitoringSubscription`. */
export type CreateMonitoringSubscriptionInput = {
  DistributionId: string;
  MonitoringSubscription: {
    RealtimeMetricsSubscriptionConfig?: {
      RealtimeMetricsSubscriptionStatus: monitoringSubscription.MonitoringSubscriptionRealtimeMetricsSubscriptionConfigRealtimeMetricsSubscriptionStatus;
    };
  };
};

/** What the method `createMonitoringSubscription` returns. */
export type CreateMonitoringSubscriptionOutput = {
  MonitoringSubscription: {
    RealtimeMetricsSubscriptionConfig?: {
      RealtimeMetricsSubscriptionStatus: monitoringSubscription.MonitoringSubscriptionRealtimeMetricsSubscriptionConfigRealtimeMetricsSubscriptionStatus;
    };
  };
};

/** The input of the method `getMonitoringSubscription`. */
export type GetMonitoringSubscriptionInput = { DistributionId: string };

/** What the method `getMonitoringSubscription` returns. */
export type GetMonitoringSubscriptionOutput = {
  MonitoringSubscription: {
    RealtimeMetricsSubscriptionConfig?: {
      RealtimeMetricsSubscriptionStatus: monitoringSubscription.MonitoringSubscriptionRealtimeMetricsSubscriptionConfigRealtimeMetricsSubscriptionStatus;
    };
  };
};

/** The input of the method `deleteMonitoringSubscription`. */
export type DeleteMonitoringSubscriptionInput = { DistributionId: string };

/** What the method `deleteMonitoringSubscription` returns. */
export type DeleteMonitoringSubscriptionOutput = {};

/** The input of the method `createOriginAccessControl`. */
export type CreateOriginAccessControlInput = {
  OriginAccessControlConfig: {
    Name: string;
    Description?: string;
    SigningProtocol: originAccessControl.OriginAccessControlSigningProtocol;
    SigningBehavior: originAccessControl.OriginAccessControlSigningBehavior;
    OriginAccessControlOriginType: originAccessControl.OriginAccessControlOriginType;
  };
};

/** What the method `createOriginAccessControl` returns. */
export type CreateOriginAccessControlOutput = {
  OriginAccessControl: {
    Id: string;
    OriginAccessControlConfig: {
      Name: string;
      Description?: string;
      SigningProtocol: originAccessControl.OriginAccessControlSigningProtocol;
      SigningBehavior: originAccessControl.OriginAccessControlSigningBehavior;
      OriginAccessControlOriginType: originAccessControl.OriginAccessControlOriginType;
    };
  };
  ETag: string;
  Location: string;
};

/** The input of the method `getOriginAccessControl`. */
export type GetOriginAccessControlInput = { Id: string };

/** What the method `getOriginAccessControl` returns. */
export type GetOriginAccessControlOutput = {
  OriginAccessControl: {
    Id: string;
    OriginAccessControlConfig: {
      Name: string;
      Description?: string;
      SigningProtocol: originAccessControl.OriginAccessControlSigningProtocol;
      SigningBehavior: originAccessControl.OriginAccessControlSigningBehavior;
      OriginAccessControlOriginType: originAccessControl.OriginAccessControlOriginType;
    };
  };
  ETag: string;
};

/** The input of the method `getOriginAccessControlConfig`. */
export type GetOriginAccessControlConfigInput = { Id: string };

/** What the method `getOriginAccessControlConfig` returns. */
export type GetOriginAccessControlConfigOutput = {
  OriginAccessControlConfig: {
    Name: string;
    Description?: string;
    SigningProtocol: originAccessControl.OriginAccessControlSigningProtocol;
    SigningBehavior: originAccessControl.OriginAccessControlSigningBehavior;
    OriginAccessControlOriginType: originAccessControl.OriginAccessControlOriginType;
  };
  ETag: string;
};

/** The input of the method `updateOriginAccessControl`. */
export type UpdateOriginAccessControlInput = {
  Id: string;
  IfMatch: string;
  OriginAccessControlConfig: {
    Name: string;
    Description?: string;
    SigningProtocol: originAccessControl.OriginAccessControlSigningProtocol;
    SigningBehavior: originAccessControl.OriginAccessControlSigningBehavior;
    OriginAccessControlOriginType: originAccessControl.OriginAccessControlOriginType;
  };
};

/** What the method `updateOriginAccessControl` returns. */
export type UpdateOriginAccessControlOutput = {
  OriginAccessControl: {
    Id: string;
    OriginAccessControlConfig: {
      Name: string;
      Description?: string;
      SigningProtocol: originAccessControl.OriginAccessControlSigningProtocol;
      SigningBehavior: originAccessControl.OriginAccessControlSigningBehavior;
      OriginAccessControlOriginType: originAccessControl.OriginAccessControlOriginType;
    };
  };
  ETag: string;
};

/** The input of the method `deleteOriginAccessControl`. */
export type DeleteOriginAccessControlInput = { Id: string; IfMatch: string };

/** What the method `deleteOriginAccessControl` returns. */
export type DeleteOriginAccessControlOutput = {};

/** The input of the method `listOriginAccessControls`. */
export type ListOriginAccessControlsInput = {
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listOriginAccessControls` returns. */
export type ListOriginAccessControlsOutput = {
  OriginAccessControlList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items?: Array<{
      Id: string;
      Name: string;
      Description?: string;
      SigningProtocol: originAccessControl.OriginAccessControlSigningProtocol;
      SigningBehavior: originAccessControl.OriginAccessControlSigningBehavior;
      OriginAccessControlOriginType: originAccessControl.OriginAccessControlOriginType;
    }>;
  };
};

/** The input of the method `createCloudFrontOriginAccessIdentity`. */
export type CreateCloudFrontOriginAccessIdentityInput = {
  CloudFrontOriginAccessIdentityConfig: {
    CallerReference: string;
    Comment: string;
  };
};

/** What the method `createCloudFrontOriginAccessIdentity` returns. */
export type CreateCloudFrontOriginAccessIdentityOutput = {
  CloudFrontOriginAccessIdentity: {
    Id: string;
    S3CanonicalUserId: string;
    CloudFrontOriginAccessIdentityConfig: {
      CallerReference: string;
      Comment?: string;
    };
  };
  ETag: string;
  Location: string;
};

/** The input of the method `getCloudFrontOriginAccessIdentity`. */
export type GetCloudFrontOriginAccessIdentityInput = { Id: string };

/** What the method `getCloudFrontOriginAccessIdentity` returns. */
export type GetCloudFrontOriginAccessIdentityOutput = {
  CloudFrontOriginAccessIdentity: {
    Id: string;
    S3CanonicalUserId: string;
    CloudFrontOriginAccessIdentityConfig: {
      CallerReference: string;
      Comment?: string;
    };
  };
  ETag: string;
};

/** The input of the method `getCloudFrontOriginAccessIdentityConfig`. */
export type GetCloudFrontOriginAccessIdentityConfigInput = { Id: string };

/** What the method `getCloudFrontOriginAccessIdentityConfig` returns. */
export type GetCloudFrontOriginAccessIdentityConfigOutput = {
  CloudFrontOriginAccessIdentityConfig: {
    CallerReference: string;
    Comment?: string;
  };
  ETag: string;
};

/** The input of the method `updateCloudFrontOriginAccessIdentity`. */
export type UpdateCloudFrontOriginAccessIdentityInput = {
  Id: string;
  IfMatch: string;
  CloudFrontOriginAccessIdentityConfig: {
    CallerReference: string;
    Comment: string;
  };
};

/** What the method `updateCloudFrontOriginAccessIdentity` returns. */
export type UpdateCloudFrontOriginAccessIdentityOutput = {
  CloudFrontOriginAccessIdentity: {
    Id: string;
    S3CanonicalUserId: string;
    CloudFrontOriginAccessIdentityConfig: {
      CallerReference: string;
      Comment?: string;
    };
  };
  ETag: string;
};

/** The input of the method `deleteCloudFrontOriginAccessIdentity`. */
export type DeleteCloudFrontOriginAccessIdentityInput = {
  Id: string;
  IfMatch: string;
};

/** What the method `deleteCloudFrontOriginAccessIdentity` returns. */
export type DeleteCloudFrontOriginAccessIdentityOutput = {};

/** The input of the method `listCloudFrontOriginAccessIdentities`. */
export type ListCloudFrontOriginAccessIdentitiesInput = {
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listCloudFrontOriginAccessIdentities` returns. */
export type ListCloudFrontOriginAccessIdentitiesOutput = {
  CloudFrontOriginAccessIdentityList: {
    Marker: string;
    NextMarker?: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
    Items?: Array<{ Id: string; S3CanonicalUserId: string; Comment?: string }>;
  };
};

/** The input of the method `createOriginRequestPolicy`. */
export type CreateOriginRequestPolicyInput = {
  OriginRequestPolicyConfig: {
    Name: string;
    Comment?: string;
    HeadersConfig:
      | { HeaderBehavior: "none" | "allViewer" }
      | {
          HeaderBehavior:
            "whitelist" | "allViewerAndWhitelistCloudFront" | "allExcept";
          Headers: { Quantity: number; Items?: Array<string> };
        };
    CookiesConfig:
      | { CookieBehavior: "none" | "all" }
      | {
          CookieBehavior: "whitelist" | "allExcept";
          Cookies: { Quantity: number; Items?: Array<string> };
        };
    QueryStringsConfig:
      | { QueryStringBehavior: "none" | "all" }
      | {
          QueryStringBehavior: "whitelist" | "allExcept";
          QueryStrings: { Quantity: number; Items?: Array<string> };
        };
  };
};

/** What the method `createOriginRequestPolicy` returns. */
export type CreateOriginRequestPolicyOutput = {
  OriginRequestPolicy: {
    Id: string;
    LastModifiedTime: Date;
    OriginRequestPolicyConfig: {
      Name: string;
      Comment?: string;
      HeadersConfig:
        | { HeaderBehavior: "none" | "allViewer" }
        | {
            HeaderBehavior:
              "whitelist" | "allViewerAndWhitelistCloudFront" | "allExcept";
            Headers: { Quantity: number; Items?: Array<string> };
          };
      CookiesConfig:
        | { CookieBehavior: "none" | "all" }
        | {
            CookieBehavior: "whitelist" | "allExcept";
            Cookies: { Quantity: number; Items?: Array<string> };
          };
      QueryStringsConfig:
        | { QueryStringBehavior: "none" | "all" }
        | {
            QueryStringBehavior: "whitelist" | "allExcept";
            QueryStrings: { Quantity: number; Items?: Array<string> };
          };
    };
  };
  ETag: string;
  Location: string;
};

/** The input of the method `getOriginRequestPolicy`. */
export type GetOriginRequestPolicyInput = { Id: string };

/** What the method `getOriginRequestPolicy` returns. */
export type GetOriginRequestPolicyOutput = {
  OriginRequestPolicy: {
    Id: string;
    LastModifiedTime: Date;
    OriginRequestPolicyConfig: {
      Name: string;
      Comment?: string;
      HeadersConfig:
        | { HeaderBehavior: "none" | "allViewer" }
        | {
            HeaderBehavior:
              "whitelist" | "allViewerAndWhitelistCloudFront" | "allExcept";
            Headers: { Quantity: number; Items?: Array<string> };
          };
      CookiesConfig:
        | { CookieBehavior: "none" | "all" }
        | {
            CookieBehavior: "whitelist" | "allExcept";
            Cookies: { Quantity: number; Items?: Array<string> };
          };
      QueryStringsConfig:
        | { QueryStringBehavior: "none" | "all" }
        | {
            QueryStringBehavior: "whitelist" | "allExcept";
            QueryStrings: { Quantity: number; Items?: Array<string> };
          };
    };
  };
  ETag: string;
};

/** The input of the method `getOriginRequestPolicyConfig`. */
export type GetOriginRequestPolicyConfigInput = { Id: string };

/** What the method `getOriginRequestPolicyConfig` returns. */
export type GetOriginRequestPolicyConfigOutput = {
  OriginRequestPolicyConfig: {
    Name: string;
    Comment?: string;
    HeadersConfig:
      | { HeaderBehavior: "none" | "allViewer" }
      | {
          HeaderBehavior:
            "whitelist" | "allViewerAndWhitelistCloudFront" | "allExcept";
          Headers: { Quantity: number; Items?: Array<string> };
        };
    CookiesConfig:
      | { CookieBehavior: "none" | "all" }
      | {
          CookieBehavior: "whitelist" | "allExcept";
          Cookies: { Quantity: number; Items?: Array<string> };
        };
    QueryStringsConfig:
      | { QueryStringBehavior: "none" | "all" }
      | {
          QueryStringBehavior: "whitelist" | "allExcept";
          QueryStrings: { Quantity: number; Items?: Array<string> };
        };
  };
  ETag: string;
};

/** The input of the method `updateOriginRequestPolicy`. */
export type UpdateOriginRequestPolicyInput = {
  Id: string;
  IfMatch: string;
  OriginRequestPolicyConfig: {
    Name: string;
    Comment?: string;
    HeadersConfig:
      | { HeaderBehavior: "none" | "allViewer" }
      | {
          HeaderBehavior:
            "whitelist" | "allViewerAndWhitelistCloudFront" | "allExcept";
          Headers: { Quantity: number; Items?: Array<string> };
        };
    CookiesConfig:
      | { CookieBehavior: "none" | "all" }
      | {
          CookieBehavior: "whitelist" | "allExcept";
          Cookies: { Quantity: number; Items?: Array<string> };
        };
    QueryStringsConfig:
      | { QueryStringBehavior: "none" | "all" }
      | {
          QueryStringBehavior: "whitelist" | "allExcept";
          QueryStrings: { Quantity: number; Items?: Array<string> };
        };
  };
};

/** What the method `updateOriginRequestPolicy` returns. */
export type UpdateOriginRequestPolicyOutput = {
  OriginRequestPolicy: {
    Id: string;
    LastModifiedTime: Date;
    OriginRequestPolicyConfig: {
      Name: string;
      Comment?: string;
      HeadersConfig:
        | { HeaderBehavior: "none" | "allViewer" }
        | {
            HeaderBehavior:
              "whitelist" | "allViewerAndWhitelistCloudFront" | "allExcept";
            Headers: { Quantity: number; Items?: Array<string> };
          };
      CookiesConfig:
        | { CookieBehavior: "none" | "all" }
        | {
            CookieBehavior: "whitelist" | "allExcept";
            Cookies: { Quantity: number; Items?: Array<string> };
          };
      QueryStringsConfig:
        | { QueryStringBehavior: "none" | "all" }
        | {
            QueryStringBehavior: "whitelist" | "allExcept";
            QueryStrings: { Quantity: number; Items?: Array<string> };
          };
    };
  };
  ETag: string;
};

/** The input of the method `deleteOriginRequestPolicy`. */
export type DeleteOriginRequestPolicyInput = { Id: string; IfMatch: string };

/** What the method `deleteOriginRequestPolicy` returns. */
export type DeleteOriginRequestPolicyOutput = {};

/** The input of the method `listOriginRequestPolicies`. */
export type ListOriginRequestPoliciesInput = {
  Type?: "managed" | "custom";
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listOriginRequestPolicies` returns. */
export type ListOriginRequestPoliciesOutput = {
  OriginRequestPolicyList: {
    Items?: Array<{
      Type: originRequestPolicy.OriginRequestPolicyType;
      OriginRequestPolicy: {
        Id: string;
        LastModifiedTime: Date;
        OriginRequestPolicyConfig: {
          Name: string;
          Comment?: string;
          HeadersConfig:
            | { HeaderBehavior: "none" | "allViewer" }
            | {
                HeaderBehavior:
                  "whitelist" | "allViewerAndWhitelistCloudFront" | "allExcept";
                Headers: { Quantity: number; Items?: Array<string> };
              };
          CookiesConfig:
            | { CookieBehavior: "none" | "all" }
            | {
                CookieBehavior: "whitelist" | "allExcept";
                Cookies: { Quantity: number; Items?: Array<string> };
              };
          QueryStringsConfig:
            | { QueryStringBehavior: "none" | "all" }
            | {
                QueryStringBehavior: "whitelist" | "allExcept";
                QueryStrings: { Quantity: number; Items?: Array<string> };
              };
        };
      };
    }>;
    NextMarker?: string;
    MaxItems: number;
    Quantity: number;
  };
};

/** The input of the method `createPublicKey`. */
export type CreatePublicKeyInput = {
  PublicKeyConfig: {
    CallerReference: string;
    Name: string;
    EncodedKey: string;
    Comment?: string;
  };
};

/** What the method `createPublicKey` returns. */
export type CreatePublicKeyOutput = {
  PublicKey: {
    Id: string;
    CreatedTime: Date;
    PublicKeyConfig: {
      CallerReference: string;
      Name: string;
      EncodedKey: string;
      Comment: string;
    };
  };
  ETag: string;
  Location: string;
};

/** The input of the method `getPublicKey`. */
export type GetPublicKeyInput = { Id: string };

/** What the method `getPublicKey` returns. */
export type GetPublicKeyOutput = {
  PublicKey: {
    Id: string;
    CreatedTime: Date;
    PublicKeyConfig: {
      CallerReference: string;
      Name: string;
      EncodedKey: string;
      Comment: string;
    };
  };
  ETag: string;
};

/** The input of the method `getPublicKeyConfig`. */
export type GetPublicKeyConfigInput = { Id: string };

/** What the method `getPublicKeyConfig` returns. */
export type GetPublicKeyConfigOutput = {
  PublicKeyConfig: {
    CallerReference: string;
    Name: string;
    EncodedKey: string;
    Comment: string;
  };
  ETag: string;
};

/** The input of the method `updatePublicKey`. */
export type UpdatePublicKeyInput = {
  Id: string;
  IfMatch: string;
  PublicKeyConfig: {
    CallerReference: string;
    Name: string;
    EncodedKey: string;
    Comment?: string;
  };
};

/** What the method `updatePublicKey` returns. */
export type UpdatePublicKeyOutput = {
  PublicKey: {
    Id: string;
    CreatedTime: Date;
    PublicKeyConfig: {
      CallerReference: string;
      Name: string;
      EncodedKey: string;
      Comment: string;
    };
  };
  ETag: string;
};

/** The input of the method `deletePublicKey`. */
export type DeletePublicKeyInput = { Id: string; IfMatch: string };

/** What the method `deletePublicKey` returns. */
export type DeletePublicKeyOutput = {};

/** The input of the method `listPublicKeys`. */
export type ListPublicKeysInput = { Marker?: string; MaxItems?: number };

/** What the method `listPublicKeys` returns. */
export type ListPublicKeysOutput = {
  PublicKeyList: {
    NextMarker?: string;
    MaxItems: number;
    Quantity: number;
    Items: Array<{
      Id: string;
      Name: string;
      CreatedTime: Date;
      EncodedKey: string;
      Comment: string;
    }>;
  };
};

/** The input of the method `createRealtimeLogConfig`. */
export type CreateRealtimeLogConfigInput = {
  Name: string;
  SamplingRate: number;
  Fields: Array<realtimeLogConfig.RealtimeLogConfigFields>;
  EndPoints: Array<{
    StreamType: realtimeLogConfig.RealtimeLogConfigEndPointsStreamType;
    KinesisStreamConfig: { RoleARN: string; StreamARN: string };
  }>;
};

/** What the method `createRealtimeLogConfig` returns. */
export type CreateRealtimeLogConfigOutput = {
  RealtimeLogConfig: {
    ARN: string;
    Name: string;
    SamplingRate: number;
    EndPoints: Array<{
      StreamType: realtimeLogConfig.RealtimeLogConfigEndPointsStreamType;
      KinesisStreamConfig: { RoleARN: string; StreamARN: string };
    }>;
    Fields: Array<realtimeLogConfig.RealtimeLogConfigFields>;
  };
};

/** The input of the method `getRealtimeLogConfig`. */
export type GetRealtimeLogConfigInput = { Name?: string; ARN?: string };

/** What the method `getRealtimeLogConfig` returns. */
export type GetRealtimeLogConfigOutput = {
  RealtimeLogConfig: {
    ARN: string;
    Name: string;
    SamplingRate: number;
    EndPoints: Array<{
      StreamType: realtimeLogConfig.RealtimeLogConfigEndPointsStreamType;
      KinesisStreamConfig: { RoleARN: string; StreamARN: string };
    }>;
    Fields: Array<realtimeLogConfig.RealtimeLogConfigFields>;
  };
};

/** The input of the method `updateRealtimeLogConfig`. */
export type UpdateRealtimeLogConfigInput = {
  Name?: string;
  ARN?: string;
  SamplingRate?: number;
  Fields?: Array<realtimeLogConfig.RealtimeLogConfigFields>;
  EndPoints?: Array<{
    StreamType: realtimeLogConfig.RealtimeLogConfigEndPointsStreamType;
    KinesisStreamConfig: { RoleARN: string; StreamARN: string };
  }>;
};

/** What the method `updateRealtimeLogConfig` returns. */
export type UpdateRealtimeLogConfigOutput = {
  RealtimeLogConfig: {
    ARN: string;
    Name: string;
    SamplingRate: number;
    EndPoints: Array<{
      StreamType: realtimeLogConfig.RealtimeLogConfigEndPointsStreamType;
      KinesisStreamConfig: { RoleARN: string; StreamARN: string };
    }>;
    Fields: Array<realtimeLogConfig.RealtimeLogConfigFields>;
  };
};

/** The input of the method `deleteRealtimeLogConfig`. */
export type DeleteRealtimeLogConfigInput = { Name?: string; ARN?: string };

/** What the method `deleteRealtimeLogConfig` returns. */
export type DeleteRealtimeLogConfigOutput = {};

/** The input of the method `listRealtimeLogConfigs`. */
export type ListRealtimeLogConfigsInput = {
  MaxItems?: number;
  Marker?: string;
};

/** What the method `listRealtimeLogConfigs` returns. */
export type ListRealtimeLogConfigsOutput = {
  RealtimeLogConfigs: {
    Items: Array<{
      ARN: string;
      Name: string;
      SamplingRate: number;
      EndPoints: Array<{
        StreamType: realtimeLogConfig.RealtimeLogConfigEndPointsStreamType;
        KinesisStreamConfig: { RoleARN: string; StreamARN: string };
      }>;
      Fields: Array<realtimeLogConfig.RealtimeLogConfigFields>;
    }>;
    MaxItems: number;
    IsTruncated: boolean;
    Marker: string;
    NextMarker?: string;
  };
};

/** The input of the method `putResourcePolicy`. */
export type PutResourcePolicyInput = {
  ResourceArn: string;
  PolicyDocument: string;
};

/** What the method `putResourcePolicy` returns. */
export type PutResourcePolicyOutput = { ResourceArn: string };

/** The input of the method `getResourcePolicy`. */
export type GetResourcePolicyInput = { ResourceArn: string };

/** What the method `getResourcePolicy` returns. */
export type GetResourcePolicyOutput = {
  ResourceArn: string;
  PolicyDocument: string;
};

/** The input of the method `deleteResourcePolicy`. */
export type DeleteResourcePolicyInput = { ResourceArn: string };

/** What the method `deleteResourcePolicy` returns. */
export type DeleteResourcePolicyOutput = {};

/** The input of the method `createResponseHeadersPolicy`. */
export type CreateResponseHeadersPolicyInput = {
  ResponseHeadersPolicyConfig: {
    Name: string;
    Comment?: string;
    CorsConfig?: {
      AccessControlAllowOrigins: { Quantity: number; Items: Array<string> };
      AccessControlAllowHeaders: { Quantity: number; Items: Array<string> };
      AccessControlAllowMethods: {
        Quantity: number;
        Items: Array<responseHeadersPolicy.ResponseHeadersPolicyCorsConfigAccessControlAllowMethodsItems>;
      };
      AccessControlAllowCredentials: boolean;
      AccessControlExposeHeaders?: { Quantity: number; Items?: Array<string> };
      AccessControlMaxAgeSec?: number;
      OriginOverride: boolean;
    };
    SecurityHeadersConfig?: {
      XSSProtection?: {
        Override: boolean;
        Protection: boolean;
        ModeBlock?: boolean;
        ReportUri?: string;
      };
      FrameOptions?: {
        Override: boolean;
        FrameOption: responseHeadersPolicy.ResponseHeadersPolicySecurityHeadersConfigFrameOptionsFrameOption;
      };
      ReferrerPolicy?: {
        Override: boolean;
        ReferrerPolicy: responseHeadersPolicy.ResponseHeadersPolicySecurityHeadersConfigReferrerPolicyReferrerPolicy;
      };
      ContentSecurityPolicy?: {
        Override: boolean;
        ContentSecurityPolicy: string;
      };
      ContentTypeOptions?: { Override: boolean };
      StrictTransportSecurity?: {
        Override: boolean;
        IncludeSubdomains?: boolean;
        Preload?: boolean;
        AccessControlMaxAgeSec: number;
      };
    };
    ServerTimingHeadersConfig?: { Enabled: boolean; SamplingRate?: number };
    CustomHeadersConfig?: {
      Quantity: number;
      Items?: Array<{ Header: string; Value: string; Override: boolean }>;
    };
    RemoveHeadersConfig?: {
      Quantity: number;
      Items?: Array<{ Header: string }>;
    };
  };
};

/** What the method `createResponseHeadersPolicy` returns. */
export type CreateResponseHeadersPolicyOutput = {
  ResponseHeadersPolicy: {
    Id: string;
    LastModifiedTime: Date;
    ResponseHeadersPolicyConfig: {
      Name: string;
      Comment?: string;
      CorsConfig?: {
        AccessControlAllowOrigins: { Quantity: number; Items: Array<string> };
        AccessControlAllowHeaders: { Quantity: number; Items: Array<string> };
        AccessControlAllowMethods: {
          Quantity: number;
          Items: Array<responseHeadersPolicy.ResponseHeadersPolicyCorsConfigAccessControlAllowMethodsItems>;
        };
        AccessControlAllowCredentials: boolean;
        AccessControlExposeHeaders: { Quantity: number; Items?: Array<string> };
        AccessControlMaxAgeSec?: number;
        OriginOverride: boolean;
      };
      SecurityHeadersConfig?: {
        XSSProtection: {
          Override: boolean;
          Protection: boolean;
          ModeBlock?: boolean;
          ReportUri?: string;
        };
        FrameOptions: {
          Override: boolean;
          FrameOption: responseHeadersPolicy.ResponseHeadersPolicySecurityHeadersConfigFrameOptionsFrameOption;
        };
        ReferrerPolicy: {
          Override: boolean;
          ReferrerPolicy: responseHeadersPolicy.ResponseHeadersPolicySecurityHeadersConfigReferrerPolicyReferrerPolicy;
        };
        ContentSecurityPolicy: {
          Override: boolean;
          ContentSecurityPolicy: string;
        };
        ContentTypeOptions: { Override: boolean };
        StrictTransportSecurity: {
          Override: boolean;
          IncludeSubdomains?: boolean;
          Preload?: boolean;
          AccessControlMaxAgeSec: number;
        };
      };
      ServerTimingHeadersConfig?: { Enabled: boolean; SamplingRate?: number };
      CustomHeadersConfig?: {
        Quantity: number;
        Items: Array<{ Header: string; Value: string; Override: boolean }>;
      };
      RemoveHeadersConfig?: {
        Quantity: number;
        Items: Array<{ Header: string }>;
      };
    };
  };
  ETag: string;
  Location: string;
};

/** The input of the method `getResponseHeadersPolicy`. */
export type GetResponseHeadersPolicyInput = { Id: string };

/** What the method `getResponseHeadersPolicy` returns. */
export type GetResponseHeadersPolicyOutput = {
  ResponseHeadersPolicy: {
    Id: string;
    LastModifiedTime: Date;
    ResponseHeadersPolicyConfig: {
      Name: string;
      Comment?: string;
      CorsConfig?: {
        AccessControlAllowOrigins: { Quantity: number; Items: Array<string> };
        AccessControlAllowHeaders: { Quantity: number; Items: Array<string> };
        AccessControlAllowMethods: {
          Quantity: number;
          Items: Array<responseHeadersPolicy.ResponseHeadersPolicyCorsConfigAccessControlAllowMethodsItems>;
        };
        AccessControlAllowCredentials: boolean;
        AccessControlExposeHeaders: { Quantity: number; Items?: Array<string> };
        AccessControlMaxAgeSec?: number;
        OriginOverride: boolean;
      };
      SecurityHeadersConfig?: {
        XSSProtection: {
          Override: boolean;
          Protection: boolean;
          ModeBlock?: boolean;
          ReportUri?: string;
        };
        FrameOptions: {
          Override: boolean;
          FrameOption: responseHeadersPolicy.ResponseHeadersPolicySecurityHeadersConfigFrameOptionsFrameOption;
        };
        ReferrerPolicy: {
          Override: boolean;
          ReferrerPolicy: responseHeadersPolicy.ResponseHeadersPolicySecurityHeadersConfigReferrerPolicyReferrerPolicy;
        };
        ContentSecurityPolicy: {
          Override: boolean;
          ContentSecurityPolicy: string;
        };
        ContentTypeOptions: { Override: boolean };
        StrictTransportSecurity: {
          Override: boolean;
          IncludeSubdomains?: boolean;
          Preload?: boolean;
          AccessControlMaxAgeSec: number;
        };
      };
      ServerTimingHeadersConfig?: { Enabled: boolean; SamplingRate?: number };
      CustomHeadersConfig?: {
        Quantity: number;
        Items: Array<{ Header: string; Value: string; Override: boolean }>;
      };
      RemoveHeadersConfig?: {
        Quantity: number;
        Items: Array<{ Header: string }>;
      };
    };
  };
  ETag: string;
};

/** The input of the method `getResponseHeadersPolicyConfig`. */
export type GetResponseHeadersPolicyConfigInput = { Id: string };

/** What the method `getResponseHeadersPolicyConfig` returns. */
export type GetResponseHeadersPolicyConfigOutput = {
  ResponseHeadersPolicyConfig: {
    Name: string;
    Comment?: string;
    CorsConfig?: {
      AccessControlAllowOrigins: { Quantity: number; Items: Array<string> };
      AccessControlAllowHeaders: { Quantity: number; Items: Array<string> };
      AccessControlAllowMethods: {
        Quantity: number;
        Items: Array<responseHeadersPolicy.ResponseHeadersPolicyCorsConfigAccessControlAllowMethodsItems>;
      };
      AccessControlAllowCredentials: boolean;
      AccessControlExposeHeaders: { Quantity: number; Items?: Array<string> };
      AccessControlMaxAgeSec?: number;
      OriginOverride: boolean;
    };
    SecurityHeadersConfig?: {
      XSSProtection: {
        Override: boolean;
        Protection: boolean;
        ModeBlock?: boolean;
        ReportUri?: string;
      };
      FrameOptions: {
        Override: boolean;
        FrameOption: responseHeadersPolicy.ResponseHeadersPolicySecurityHeadersConfigFrameOptionsFrameOption;
      };
      ReferrerPolicy: {
        Override: boolean;
        ReferrerPolicy: responseHeadersPolicy.ResponseHeadersPolicySecurityHeadersConfigReferrerPolicyReferrerPolicy;
      };
      ContentSecurityPolicy: {
        Override: boolean;
        ContentSecurityPolicy: string;
      };
      ContentTypeOptions: { Override: boolean };
      StrictTransportSecurity: {
        Override: boolean;
        IncludeSubdomains?: boolean;
        Preload?: boolean;
        AccessControlMaxAgeSec: number;
      };
    };
    ServerTimingHeadersConfig?: { Enabled: boolean; SamplingRate?: number };
    CustomHeadersConfig?: {
      Quantity: number;
      Items: Array<{ Header: string; Value: string; Override: boolean }>;
    };
    RemoveHeadersConfig?: {
      Quantity: number;
      Items: Array<{ Header: string }>;
    };
  };
  ETag: string;
};

/** The input of the method `updateResponseHeadersPolicy`. */
export type UpdateResponseHeadersPolicyInput = {
  Id: string;
  IfMatch: string;
  ResponseHeadersPolicyConfig: {
    Name: string;
    Comment?: string;
    CorsConfig?: {
      AccessControlAllowOrigins: { Quantity: number; Items: Array<string> };
      AccessControlAllowHeaders: { Quantity: number; Items: Array<string> };
      AccessControlAllowMethods: {
        Quantity: number;
        Items: Array<responseHeadersPolicy.ResponseHeadersPolicyCorsConfigAccessControlAllowMethodsItems>;
      };
      AccessControlAllowCredentials: boolean;
      AccessControlExposeHeaders?: { Quantity: number; Items?: Array<string> };
      AccessControlMaxAgeSec?: number;
      OriginOverride: boolean;
    };
    SecurityHeadersConfig?: {
      XSSProtection?: {
        Override: boolean;
        Protection: boolean;
        ModeBlock?: boolean;
        ReportUri?: string;
      };
      FrameOptions?: {
        Override: boolean;
        FrameOption: responseHeadersPolicy.ResponseHeadersPolicySecurityHeadersConfigFrameOptionsFrameOption;
      };
      ReferrerPolicy?: {
        Override: boolean;
        ReferrerPolicy: responseHeadersPolicy.ResponseHeadersPolicySecurityHeadersConfigReferrerPolicyReferrerPolicy;
      };
      ContentSecurityPolicy?: {
        Override: boolean;
        ContentSecurityPolicy: string;
      };
      ContentTypeOptions?: { Override: boolean };
      StrictTransportSecurity?: {
        Override: boolean;
        IncludeSubdomains?: boolean;
        Preload?: boolean;
        AccessControlMaxAgeSec: number;
      };
    };
    ServerTimingHeadersConfig?: { Enabled: boolean; SamplingRate?: number };
    CustomHeadersConfig?: {
      Quantity: number;
      Items?: Array<{ Header: string; Value: string; Override: boolean }>;
    };
    RemoveHeadersConfig?: {
      Quantity: number;
      Items?: Array<{ Header: string }>;
    };
  };
};

/** What the method `updateResponseHeadersPolicy` returns. */
export type UpdateResponseHeadersPolicyOutput = {
  ResponseHeadersPolicy: {
    Id: string;
    LastModifiedTime: Date;
    ResponseHeadersPolicyConfig: {
      Name: string;
      Comment?: string;
      CorsConfig?: {
        AccessControlAllowOrigins: { Quantity: number; Items: Array<string> };
        AccessControlAllowHeaders: { Quantity: number; Items: Array<string> };
        AccessControlAllowMethods: {
          Quantity: number;
          Items: Array<responseHeadersPolicy.ResponseHeadersPolicyCorsConfigAccessControlAllowMethodsItems>;
        };
        AccessControlAllowCredentials: boolean;
        AccessControlExposeHeaders: { Quantity: number; Items?: Array<string> };
        AccessControlMaxAgeSec?: number;
        OriginOverride: boolean;
      };
      SecurityHeadersConfig?: {
        XSSProtection: {
          Override: boolean;
          Protection: boolean;
          ModeBlock?: boolean;
          ReportUri?: string;
        };
        FrameOptions: {
          Override: boolean;
          FrameOption: responseHeadersPolicy.ResponseHeadersPolicySecurityHeadersConfigFrameOptionsFrameOption;
        };
        ReferrerPolicy: {
          Override: boolean;
          ReferrerPolicy: responseHeadersPolicy.ResponseHeadersPolicySecurityHeadersConfigReferrerPolicyReferrerPolicy;
        };
        ContentSecurityPolicy: {
          Override: boolean;
          ContentSecurityPolicy: string;
        };
        ContentTypeOptions: { Override: boolean };
        StrictTransportSecurity: {
          Override: boolean;
          IncludeSubdomains?: boolean;
          Preload?: boolean;
          AccessControlMaxAgeSec: number;
        };
      };
      ServerTimingHeadersConfig?: { Enabled: boolean; SamplingRate?: number };
      CustomHeadersConfig?: {
        Quantity: number;
        Items: Array<{ Header: string; Value: string; Override: boolean }>;
      };
      RemoveHeadersConfig?: {
        Quantity: number;
        Items: Array<{ Header: string }>;
      };
    };
  };
  ETag: string;
};

/** The input of the method `deleteResponseHeadersPolicy`. */
export type DeleteResponseHeadersPolicyInput = { Id: string; IfMatch: string };

/** What the method `deleteResponseHeadersPolicy` returns. */
export type DeleteResponseHeadersPolicyOutput = {};

/** The input of the method `listResponseHeadersPolicies`. */
export type ListResponseHeadersPoliciesInput = {
  Type?: "managed" | "custom";
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listResponseHeadersPolicies` returns. */
export type ListResponseHeadersPoliciesOutput = {
  ResponseHeadersPolicyList: {
    NextMarker?: string;
    MaxItems: number;
    Quantity: number;
    Items?: Array<{
      Type: responseHeadersPolicy.ResponseHeadersPolicyType;
      ResponseHeadersPolicy: {
        Id: string;
        LastModifiedTime: Date;
        ResponseHeadersPolicyConfig: {
          Name: string;
          Comment?: string;
          CorsConfig?: {
            AccessControlAllowOrigins: {
              Quantity: number;
              Items: Array<string>;
            };
            AccessControlAllowHeaders: {
              Quantity: number;
              Items: Array<string>;
            };
            AccessControlAllowMethods: {
              Quantity: number;
              Items: Array<responseHeadersPolicy.ResponseHeadersPolicyCorsConfigAccessControlAllowMethodsItems>;
            };
            AccessControlAllowCredentials: boolean;
            AccessControlExposeHeaders: {
              Quantity: number;
              Items?: Array<string>;
            };
            AccessControlMaxAgeSec?: number;
            OriginOverride: boolean;
          };
          SecurityHeadersConfig?: {
            XSSProtection: {
              Override: boolean;
              Protection: boolean;
              ModeBlock?: boolean;
              ReportUri?: string;
            };
            FrameOptions: {
              Override: boolean;
              FrameOption: responseHeadersPolicy.ResponseHeadersPolicySecurityHeadersConfigFrameOptionsFrameOption;
            };
            ReferrerPolicy: {
              Override: boolean;
              ReferrerPolicy: responseHeadersPolicy.ResponseHeadersPolicySecurityHeadersConfigReferrerPolicyReferrerPolicy;
            };
            ContentSecurityPolicy: {
              Override: boolean;
              ContentSecurityPolicy: string;
            };
            ContentTypeOptions: { Override: boolean };
            StrictTransportSecurity: {
              Override: boolean;
              IncludeSubdomains?: boolean;
              Preload?: boolean;
              AccessControlMaxAgeSec: number;
            };
          };
          ServerTimingHeadersConfig?: {
            Enabled: boolean;
            SamplingRate?: number;
          };
          CustomHeadersConfig?: {
            Quantity: number;
            Items: Array<{ Header: string; Value: string; Override: boolean }>;
          };
          RemoveHeadersConfig?: {
            Quantity: number;
            Items: Array<{ Header: string }>;
          };
        };
      };
    }>;
  };
};

/** The input of the method `listTagsForResource`. */
export type ListTagsForResourceInput = { Resource: string };

/** What the method `listTagsForResource` returns. */
export type ListTagsForResourceOutput = {
  Tags: { Items: Array<{ Key: string; Value: string }> };
};

/** The input of the method `tagResource`. */
export type TagResourceInput = {
  Resource: string;
  Tags: { Items?: Array<{ Key: string; Value?: string }> };
};

/** What the method `tagResource` returns. */
export type TagResourceOutput = {};

/** The input of the method `untagResource`. */
export type UntagResourceInput = {
  Resource: string;
  TagKeys: { Items?: Array<string> };
};

/** What the method `untagResource` returns. */
export type UntagResourceOutput = {};

/** The input of the method `createTrustStore`. */
export type CreateTrustStoreInput = {
  Name: string;
  CaCertificatesBundleSource: {
    CaCertificatesBundleS3Location: {
      Bucket: string;
      Key: string;
      Region: string;
      Version?: string;
    };
  };
  UseClientCertificateOCSPEndpoint?: boolean;
  Tags?: { Items?: Array<{ Key: string; Value?: string }> };
};

/** What the method `createTrustStore` returns. */
export type CreateTrustStoreOutput = {
  TrustStore: {
    Id: string;
    Arn: string;
    Name: string;
    Status: trustStore.TrustStoreStatus;
    NumberOfCaCertificates: number;
    LastModifiedTime: Date;
    Reason?: string;
    UseClientCertificateOCSPEndpoint: boolean;
  };
  ETag: string;
};

/** The input of the method `getTrustStore`. */
export type GetTrustStoreInput = { Identifier: string };

/** What the method `getTrustStore` returns. */
export type GetTrustStoreOutput = {
  TrustStore: {
    Id: string;
    Arn: string;
    Name: string;
    Status: trustStore.TrustStoreStatus;
    NumberOfCaCertificates: number;
    LastModifiedTime: Date;
    Reason?: string;
    UseClientCertificateOCSPEndpoint: boolean;
  };
  ETag: string;
};

/** The input of the method `updateTrustStore`. */
export type UpdateTrustStoreInput = {
  Id: string;
  IfMatch: string;
  CaCertificatesBundleSource?: {
    CaCertificatesBundleS3Location: {
      Bucket: string;
      Key: string;
      Region: string;
      Version?: string;
    };
  };
  UseClientCertificateOCSPEndpoint?: boolean;
};

/** What the method `updateTrustStore` returns. */
export type UpdateTrustStoreOutput = {
  TrustStore: {
    Id: string;
    Arn: string;
    Name: string;
    Status: trustStore.TrustStoreStatus;
    NumberOfCaCertificates: number;
    LastModifiedTime: Date;
    Reason?: string;
    UseClientCertificateOCSPEndpoint: boolean;
  };
  ETag: string;
};

/** The input of the method `deleteTrustStore`. */
export type DeleteTrustStoreInput = { Id: string; IfMatch: string };

/** What the method `deleteTrustStore` returns. */
export type DeleteTrustStoreOutput = {};

/** The input of the method `listTrustStores`. */
export type ListTrustStoresInput = { Marker?: string; MaxItems?: number };

/** What the method `listTrustStores` returns. */
export type ListTrustStoresOutput = {
  TrustStoreList: Array<{
    Id: string;
    Arn: string;
    Name: string;
    Status: trustStore.TrustStoreStatus;
    NumberOfCaCertificates: number;
    LastModifiedTime: Date;
    Reason?: string;
    ETag: string;
  }>;
  NextMarker?: string;
};

/** The input of the method `createVpcOrigin`. */
export type CreateVpcOriginInput = {
  VpcOriginEndpointConfig: {
    Name: string;
    Arn: string;
    HTTPPort: number;
    HTTPSPort: number;
    OriginProtocolPolicy: vpcOrigin.VpcOriginEndpointConfigOriginProtocolPolicy;
    OriginSslProtocols?: {
      Quantity: number;
      Items: Array<vpcOrigin.VpcOriginEndpointConfigOriginSslProtocolsItems>;
    };
    IpAddressType?: vpcOrigin.VpcOriginEndpointConfigIpAddressType;
  };
  Tags?: { Items?: Array<{ Key: string; Value?: string }> };
};

/** What the method `createVpcOrigin` returns. */
export type CreateVpcOriginOutput = {
  VpcOrigin: {
    Id: string;
    Arn: string;
    AccountId: string;
    Status: string;
    CreatedTime: Date;
    LastModifiedTime: Date;
    VpcOriginEndpointConfig: {
      Name: string;
      Arn: string;
      HTTPPort: number;
      HTTPSPort: number;
      OriginProtocolPolicy: vpcOrigin.VpcOriginEndpointConfigOriginProtocolPolicy;
      OriginSslProtocols: {
        Quantity: number;
        Items: Array<vpcOrigin.VpcOriginEndpointConfigOriginSslProtocolsItems>;
      };
      IpAddressType: vpcOrigin.VpcOriginEndpointConfigIpAddressType;
    };
  };
  ETag: string;
  Location: string;
};

/** The input of the method `getVpcOrigin`. */
export type GetVpcOriginInput = { Id: string };

/** What the method `getVpcOrigin` returns. */
export type GetVpcOriginOutput = {
  VpcOrigin: {
    Id: string;
    Arn: string;
    AccountId: string;
    Status: string;
    CreatedTime: Date;
    LastModifiedTime: Date;
    VpcOriginEndpointConfig: {
      Name: string;
      Arn: string;
      HTTPPort: number;
      HTTPSPort: number;
      OriginProtocolPolicy: vpcOrigin.VpcOriginEndpointConfigOriginProtocolPolicy;
      OriginSslProtocols: {
        Quantity: number;
        Items: Array<vpcOrigin.VpcOriginEndpointConfigOriginSslProtocolsItems>;
      };
      IpAddressType: vpcOrigin.VpcOriginEndpointConfigIpAddressType;
    };
  };
  ETag: string;
};

/** The input of the method `updateVpcOrigin`. */
export type UpdateVpcOriginInput = {
  Id: string;
  IfMatch: string;
  VpcOriginEndpointConfig: {
    Name: string;
    Arn: string;
    HTTPPort: number;
    HTTPSPort: number;
    OriginProtocolPolicy: vpcOrigin.VpcOriginEndpointConfigOriginProtocolPolicy;
    OriginSslProtocols?: {
      Quantity: number;
      Items: Array<vpcOrigin.VpcOriginEndpointConfigOriginSslProtocolsItems>;
    };
    IpAddressType?: vpcOrigin.VpcOriginEndpointConfigIpAddressType;
  };
};

/** What the method `updateVpcOrigin` returns. */
export type UpdateVpcOriginOutput = {
  VpcOrigin: {
    Id: string;
    Arn: string;
    AccountId: string;
    Status: string;
    CreatedTime: Date;
    LastModifiedTime: Date;
    VpcOriginEndpointConfig: {
      Name: string;
      Arn: string;
      HTTPPort: number;
      HTTPSPort: number;
      OriginProtocolPolicy: vpcOrigin.VpcOriginEndpointConfigOriginProtocolPolicy;
      OriginSslProtocols: {
        Quantity: number;
        Items: Array<vpcOrigin.VpcOriginEndpointConfigOriginSslProtocolsItems>;
      };
      IpAddressType: vpcOrigin.VpcOriginEndpointConfigIpAddressType;
    };
  };
  ETag: string;
};

/** The input of the method `deleteVpcOrigin`. */
export type DeleteVpcOriginInput = { Id: string; IfMatch: string };

/** What the method `deleteVpcOrigin` returns. */
export type DeleteVpcOriginOutput = {
  VpcOrigin: {
    Id: string;
    Arn: string;
    AccountId: string;
    Status: string;
    CreatedTime: Date;
    LastModifiedTime: Date;
    VpcOriginEndpointConfig: {
      Name: string;
      Arn: string;
      HTTPPort: number;
      HTTPSPort: number;
      OriginProtocolPolicy: vpcOrigin.VpcOriginEndpointConfigOriginProtocolPolicy;
      OriginSslProtocols: {
        Quantity: number;
        Items: Array<vpcOrigin.VpcOriginEndpointConfigOriginSslProtocolsItems>;
      };
      IpAddressType: vpcOrigin.VpcOriginEndpointConfigIpAddressType;
    };
  };
  ETag: string;
};

/** The input of the method `listVpcOrigins`. */
export type ListVpcOriginsInput = { Marker?: string; MaxItems?: number };

/** What the method `listVpcOrigins` returns. */
export type ListVpcOriginsOutput = {
  VpcOriginList: {
    Items: Array<{
      Id: string;
      Arn: string;
      AccountId: string;
      Name: string;
      OriginEndpointArn: string;
      IpAddressType: vpcOrigin.VpcOriginEndpointConfigIpAddressType;
      Status: string;
      CreatedTime: Date;
      LastModifiedTime: Date;
    }>;
    Marker: string;
    NextMarker: string;
    MaxItems: number;
    IsTruncated: boolean;
    Quantity: number;
  };
};

/**
 * Builds the `Resource` of the CloudFront distribution,
 * which ListTagsForResource, TagResource and UntagResource take:
 * `arn:aws:cloudfront::{account}:distribution/{Id}`.
 */
export function distributionArn(values: {
  account: string;
  Id: string;
}): string {
  return `arn:aws:cloudfront::${values.account}:distribution/${values.Id}`;
}

/**
 * Builds the `Resource` of the CloudFront function,
 * which ListTagsForResource, TagResource and UntagResource take:
 * `arn:aws:cloudfront::{account}:function/{Name}`.
 */
export function functionArn(values: { account: string; Name: string }): string {
  return `arn:aws:cloudfront::${values.account}:function/${values.Name}`;
}

/**
 * Builds the `Resource` of the CloudFront KeyValueStore,
 * which ListTagsForResource, TagResource and UntagResource take:
 * `arn:aws:cloudfront::{account}:key-value-store/{Id}`.
 */
export function keyValueStoreArn(values: {
  account: string;
  Id: string;
}): string {
  return `arn:aws:cloudfront::${values.account}:key-value-store/${values.Id}`;
}

/**
 * Builds the `Resource` of the CloudFront connection function,
 * which ListTagsForResource, TagResource and UntagResource take:
 * `arn:aws:cloudfront::{account}:connection-function/{Id}`.
 */
export function connectionFunctionArn(values: {
  account: string;
  Id: string;
}): string {
  return `arn:aws:cloudfront::${values.account}:connection-function/${values.Id}`;
}

/**
 * Builds the `Resource` of the CloudFront trust store,
 * which ListTagsForResource, TagResource and UntagResource take:
 * `arn:aws:cloudfront::{account}:trust-store/{Id}`.
 */
export function trustStoreArn(values: { account: string; Id: string }): string {
  return `arn:aws:cloudfront::${values.account}:trust-store/${values.Id}`;
}

/**
 * Builds the `Resource` of the CloudFront connection group,
 * which ListTagsForResource, TagResource and UntagResource take:
 * `arn:aws:cloudfront::{account}:connection-group/{Id}`.
 */
export function connectionGroupArn(values: {
  account: string;
  Id: string;
}): string {
  return `arn:aws:cloudfront::${values.account}:connection-group/${values.Id}`;
}

/**
 * Builds the `Resource` of the CloudFront distribution tenant,
 * which ListTagsForResource, TagResource and UntagResource take:
 * `arn:aws:cloudfront::{account}:distribution-tenant/{Id}`.
 */
export function distributionTenantArn(values: {
  account: string;
  Id: string;
}): string {
  return `arn:aws:cloudfront::${values.account}:distribution-tenant/${values.Id}`;
}

/**
 * Builds the `Resource` of the CloudFront VPC origin,
 * which ListTagsForResource, TagResource and UntagResource take:
 * `arn:aws:cloudfront::{account}:vpcorigin/{Id}`.
 */
export function vpcOriginArn(values: { account: string; Id: string }): string {
  return `arn:aws:cloudfront::${values.account}:vpcorigin/${values.Id}`;
}

/**
 * Builds the `Resource` of the CloudFront Anycast static IP list,
 * which ListTagsForResource, TagResource and UntagResource take:
 * `arn:aws:cloudfront::{account}:anycast-ip-list/{Id}`.
 */
export function anycastIpListArn(values: {
  account: string;
  Id: string;
}): string {
  return `arn:aws:cloudfront::${values.account}:anycast-ip-list/${values.Id}`;
}

const method = serviceMethod("cloudfront");

/**
 * A client of AWS CloudFront, such as `new CloudFront({ region })`. It sends each
 * call with the AWS SDK v3's `CloudFrontClient`. A method returns the SDK's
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
export class CloudFront extends AwsClient {
  constructor(options: AwsClientOptions = {}) {
    super(new CloudFrontClient(sdkOptions(options)), options);
  }

  /** `CreateAnycastIpList` */
  readonly createAnycastIpList = method<
    CreateAnycastIpListInput,
    CreateAnycastIpListOutput,
    Errors<"createAnycastIpList">
  >(
    this,
    "CreateAnycastIpList",
    errors.createAnycastIpList,
    (input) => new CreateAnycastIpListCommand(input),
  );

  /** `GetAnycastIpList` */
  readonly getAnycastIpList = method<
    GetAnycastIpListInput,
    GetAnycastIpListOutput,
    Errors<"getAnycastIpList">
  >(
    this,
    "GetAnycastIpList",
    errors.getAnycastIpList,
    (input) => new GetAnycastIpListCommand(input),
  );

  /** `UpdateAnycastIpList` */
  readonly updateAnycastIpList = method<
    UpdateAnycastIpListInput,
    UpdateAnycastIpListOutput,
    Errors<"updateAnycastIpList">
  >(
    this,
    "UpdateAnycastIpList",
    errors.updateAnycastIpList,
    (input) => new UpdateAnycastIpListCommand(input),
  );

  /** `DeleteAnycastIpList` */
  readonly deleteAnycastIpList = method<
    DeleteAnycastIpListInput,
    DeleteAnycastIpListOutput,
    Errors<"deleteAnycastIpList">
  >(
    this,
    "DeleteAnycastIpList",
    errors.deleteAnycastIpList,
    (input) => new DeleteAnycastIpListCommand(input),
  );

  /** `ListAnycastIpLists` */
  readonly listAnycastIpLists = method<
    ListAnycastIpListsInput,
    ListAnycastIpListsOutput,
    Errors<"listAnycastIpLists">
  >(
    this,
    "ListAnycastIpLists",
    errors.listAnycastIpLists,
    (input) => new ListAnycastIpListsCommand(input),
  );

  /** `CreateCachePolicy` */
  readonly createCachePolicy = method<
    CreateCachePolicyInput,
    CreateCachePolicyOutput,
    Errors<"createCachePolicy">
  >(
    this,
    "CreateCachePolicy",
    errors.createCachePolicy,
    (input) => new CreateCachePolicyCommand(input),
  );

  /** `GetCachePolicy` */
  readonly getCachePolicy = method<
    GetCachePolicyInput,
    GetCachePolicyOutput,
    Errors<"getCachePolicy">
  >(
    this,
    "GetCachePolicy",
    errors.getCachePolicy,
    (input) => new GetCachePolicyCommand(input),
  );

  /** `GetCachePolicyConfig` */
  readonly getCachePolicyConfig = method<
    GetCachePolicyConfigInput,
    GetCachePolicyConfigOutput,
    Errors<"getCachePolicyConfig">
  >(
    this,
    "GetCachePolicyConfig",
    errors.getCachePolicyConfig,
    (input) => new GetCachePolicyConfigCommand(input),
  );

  /** `UpdateCachePolicy` */
  readonly updateCachePolicy = method<
    UpdateCachePolicyInput,
    UpdateCachePolicyOutput,
    Errors<"updateCachePolicy">
  >(
    this,
    "UpdateCachePolicy",
    errors.updateCachePolicy,
    (input) => new UpdateCachePolicyCommand(input),
  );

  /** `DeleteCachePolicy` */
  readonly deleteCachePolicy = method<
    DeleteCachePolicyInput,
    DeleteCachePolicyOutput,
    Errors<"deleteCachePolicy">
  >(
    this,
    "DeleteCachePolicy",
    errors.deleteCachePolicy,
    (input) => new DeleteCachePolicyCommand(input),
  );

  /** `ListCachePolicies` */
  readonly listCachePolicies = method<
    ListCachePoliciesInput,
    ListCachePoliciesOutput,
    Errors<"listCachePolicies">
  >(
    this,
    "ListCachePolicies",
    errors.listCachePolicies,
    (input) => new ListCachePoliciesCommand(input),
  );

  /** `CreateConnectionFunction` */
  readonly createConnectionFunction = method<
    CreateConnectionFunctionInput,
    CreateConnectionFunctionOutput,
    Errors<"createConnectionFunction">
  >(
    this,
    "CreateConnectionFunction",
    errors.createConnectionFunction,
    (input) => new CreateConnectionFunctionCommand(input),
  );

  /** `DescribeConnectionFunction` */
  readonly describeConnectionFunction = method<
    DescribeConnectionFunctionInput,
    DescribeConnectionFunctionOutput,
    Errors<"describeConnectionFunction">
  >(
    this,
    "DescribeConnectionFunction",
    errors.describeConnectionFunction,
    (input) => new DescribeConnectionFunctionCommand(input),
  );

  /** `GetConnectionFunction` */
  readonly getConnectionFunction = method<
    GetConnectionFunctionInput,
    GetConnectionFunctionOutput,
    Errors<"getConnectionFunction">
  >(
    this,
    "GetConnectionFunction",
    errors.getConnectionFunction,
    (input) => new GetConnectionFunctionCommand(input),
  );

  /** `UpdateConnectionFunction` */
  readonly updateConnectionFunction = method<
    UpdateConnectionFunctionInput,
    UpdateConnectionFunctionOutput,
    Errors<"updateConnectionFunction">
  >(
    this,
    "UpdateConnectionFunction",
    errors.updateConnectionFunction,
    (input) => new UpdateConnectionFunctionCommand(input),
  );

  /** `DeleteConnectionFunction` */
  readonly deleteConnectionFunction = method<
    DeleteConnectionFunctionInput,
    DeleteConnectionFunctionOutput,
    Errors<"deleteConnectionFunction">
  >(
    this,
    "DeleteConnectionFunction",
    errors.deleteConnectionFunction,
    (input) => new DeleteConnectionFunctionCommand(input),
  );

  /** `PublishConnectionFunction` */
  readonly publishConnectionFunction = method<
    PublishConnectionFunctionInput,
    PublishConnectionFunctionOutput,
    Errors<"publishConnectionFunction">
  >(
    this,
    "PublishConnectionFunction",
    errors.publishConnectionFunction,
    (input) => new PublishConnectionFunctionCommand(input),
  );

  /** `TestConnectionFunction` */
  readonly testConnectionFunction = method<
    TestConnectionFunctionInput,
    TestConnectionFunctionOutput,
    Errors<"testConnectionFunction">
  >(
    this,
    "TestConnectionFunction",
    errors.testConnectionFunction,
    (input) => new TestConnectionFunctionCommand(input),
  );

  /** `ListConnectionFunctions` */
  readonly listConnectionFunctions = method<
    ListConnectionFunctionsInput,
    ListConnectionFunctionsOutput,
    Errors<"listConnectionFunctions">
  >(
    this,
    "ListConnectionFunctions",
    errors.listConnectionFunctions,
    (input) => new ListConnectionFunctionsCommand(input),
  );

  /** `CreateConnectionGroup` */
  readonly createConnectionGroup = method<
    CreateConnectionGroupInput,
    CreateConnectionGroupOutput,
    Errors<"createConnectionGroup">
  >(
    this,
    "CreateConnectionGroup",
    errors.createConnectionGroup,
    (input) => new CreateConnectionGroupCommand(input),
  );

  /** `GetConnectionGroup` */
  readonly getConnectionGroup = method<
    GetConnectionGroupInput,
    GetConnectionGroupOutput,
    Errors<"getConnectionGroup">
  >(
    this,
    "GetConnectionGroup",
    errors.getConnectionGroup,
    (input) => new GetConnectionGroupCommand(input),
  );

  /** `GetConnectionGroupByRoutingEndpoint` */
  readonly getConnectionGroupByRoutingEndpoint = method<
    GetConnectionGroupByRoutingEndpointInput,
    GetConnectionGroupByRoutingEndpointOutput,
    Errors<"getConnectionGroupByRoutingEndpoint">
  >(
    this,
    "GetConnectionGroupByRoutingEndpoint",
    errors.getConnectionGroupByRoutingEndpoint,
    (input) => new GetConnectionGroupByRoutingEndpointCommand(input),
  );

  /** `UpdateConnectionGroup` */
  readonly updateConnectionGroup = method<
    UpdateConnectionGroupInput,
    UpdateConnectionGroupOutput,
    Errors<"updateConnectionGroup">
  >(
    this,
    "UpdateConnectionGroup",
    errors.updateConnectionGroup,
    (input) => new UpdateConnectionGroupCommand(input),
  );

  /** `DeleteConnectionGroup` */
  readonly deleteConnectionGroup = method<
    DeleteConnectionGroupInput,
    DeleteConnectionGroupOutput,
    Errors<"deleteConnectionGroup">
  >(
    this,
    "DeleteConnectionGroup",
    errors.deleteConnectionGroup,
    (input) => new DeleteConnectionGroupCommand(input),
  );

  /** `ListConnectionGroups` */
  readonly listConnectionGroups = method<
    ListConnectionGroupsInput,
    ListConnectionGroupsOutput,
    Errors<"listConnectionGroups">
  >(
    this,
    "ListConnectionGroups",
    errors.listConnectionGroups,
    (input) => new ListConnectionGroupsCommand(input),
  );

  /** `CreateContinuousDeploymentPolicy` */
  readonly createContinuousDeploymentPolicy = method<
    CreateContinuousDeploymentPolicyInput,
    CreateContinuousDeploymentPolicyOutput,
    Errors<"createContinuousDeploymentPolicy">
  >(
    this,
    "CreateContinuousDeploymentPolicy",
    errors.createContinuousDeploymentPolicy,
    (input) => new CreateContinuousDeploymentPolicyCommand(input),
  );

  /** `GetContinuousDeploymentPolicy` */
  readonly getContinuousDeploymentPolicy = method<
    GetContinuousDeploymentPolicyInput,
    GetContinuousDeploymentPolicyOutput,
    Errors<"getContinuousDeploymentPolicy">
  >(
    this,
    "GetContinuousDeploymentPolicy",
    errors.getContinuousDeploymentPolicy,
    (input) => new GetContinuousDeploymentPolicyCommand(input),
  );

  /** `GetContinuousDeploymentPolicyConfig` */
  readonly getContinuousDeploymentPolicyConfig = method<
    GetContinuousDeploymentPolicyConfigInput,
    GetContinuousDeploymentPolicyConfigOutput,
    Errors<"getContinuousDeploymentPolicyConfig">
  >(
    this,
    "GetContinuousDeploymentPolicyConfig",
    errors.getContinuousDeploymentPolicyConfig,
    (input) => new GetContinuousDeploymentPolicyConfigCommand(input),
  );

  /** `UpdateContinuousDeploymentPolicy` */
  readonly updateContinuousDeploymentPolicy = method<
    UpdateContinuousDeploymentPolicyInput,
    UpdateContinuousDeploymentPolicyOutput,
    Errors<"updateContinuousDeploymentPolicy">
  >(
    this,
    "UpdateContinuousDeploymentPolicy",
    errors.updateContinuousDeploymentPolicy,
    (input) => new UpdateContinuousDeploymentPolicyCommand(input),
  );

  /** `DeleteContinuousDeploymentPolicy` */
  readonly deleteContinuousDeploymentPolicy = method<
    DeleteContinuousDeploymentPolicyInput,
    DeleteContinuousDeploymentPolicyOutput,
    Errors<"deleteContinuousDeploymentPolicy">
  >(
    this,
    "DeleteContinuousDeploymentPolicy",
    errors.deleteContinuousDeploymentPolicy,
    (input) => new DeleteContinuousDeploymentPolicyCommand(input),
  );

  /** `ListContinuousDeploymentPolicies` */
  readonly listContinuousDeploymentPolicies = method<
    ListContinuousDeploymentPoliciesInput,
    ListContinuousDeploymentPoliciesOutput,
    Errors<"listContinuousDeploymentPolicies">
  >(
    this,
    "ListContinuousDeploymentPolicies",
    errors.listContinuousDeploymentPolicies,
    (input) => new ListContinuousDeploymentPoliciesCommand(input),
  );

  /** `CreateInvalidationForDistributionTenant` */
  readonly createInvalidationForDistributionTenant = method<
    CreateInvalidationForDistributionTenantInput,
    CreateInvalidationForDistributionTenantOutput,
    Errors<"createInvalidationForDistributionTenant">
  >(
    this,
    "CreateInvalidationForDistributionTenant",
    errors.createInvalidationForDistributionTenant,
    (input) => new CreateInvalidationForDistributionTenantCommand(input),
  );

  /** `GetInvalidationForDistributionTenant` */
  readonly getInvalidationForDistributionTenant = method<
    GetInvalidationForDistributionTenantInput,
    GetInvalidationForDistributionTenantOutput,
    Errors<"getInvalidationForDistributionTenant">
  >(
    this,
    "GetInvalidationForDistributionTenant",
    errors.getInvalidationForDistributionTenant,
    (input) => new GetInvalidationForDistributionTenantCommand(input),
  );

  /** `ListInvalidationsForDistributionTenant` */
  readonly listInvalidationsForDistributionTenant = method<
    ListInvalidationsForDistributionTenantInput,
    ListInvalidationsForDistributionTenantOutput,
    Errors<"listInvalidationsForDistributionTenant">
  >(
    this,
    "ListInvalidationsForDistributionTenant",
    errors.listInvalidationsForDistributionTenant,
    (input) => new ListInvalidationsForDistributionTenantCommand(input),
  );

  /** `CreateDistributionTenant` */
  readonly createDistributionTenant = method<
    CreateDistributionTenantInput,
    CreateDistributionTenantOutput,
    Errors<"createDistributionTenant">
  >(
    this,
    "CreateDistributionTenant",
    errors.createDistributionTenant,
    (input) => new CreateDistributionTenantCommand(input),
  );

  /** `GetDistributionTenant` */
  readonly getDistributionTenant = method<
    GetDistributionTenantInput,
    GetDistributionTenantOutput,
    Errors<"getDistributionTenant">
  >(
    this,
    "GetDistributionTenant",
    errors.getDistributionTenant,
    (input) => new GetDistributionTenantCommand(input),
  );

  /** `GetDistributionTenantByDomain` */
  readonly getDistributionTenantByDomain = method<
    GetDistributionTenantByDomainInput,
    GetDistributionTenantByDomainOutput,
    Errors<"getDistributionTenantByDomain">
  >(
    this,
    "GetDistributionTenantByDomain",
    errors.getDistributionTenantByDomain,
    (input) => new GetDistributionTenantByDomainCommand(input),
  );

  /** `UpdateDistributionTenant` */
  readonly updateDistributionTenant = method<
    UpdateDistributionTenantInput,
    UpdateDistributionTenantOutput,
    Errors<"updateDistributionTenant">
  >(
    this,
    "UpdateDistributionTenant",
    errors.updateDistributionTenant,
    (input) => new UpdateDistributionTenantCommand(input),
  );

  /** `DeleteDistributionTenant` */
  readonly deleteDistributionTenant = method<
    DeleteDistributionTenantInput,
    DeleteDistributionTenantOutput,
    Errors<"deleteDistributionTenant">
  >(
    this,
    "DeleteDistributionTenant",
    errors.deleteDistributionTenant,
    (input) => new DeleteDistributionTenantCommand(input),
  );

  /** `ListDistributionTenants` */
  readonly listDistributionTenants = method<
    ListDistributionTenantsInput,
    ListDistributionTenantsOutput,
    Errors<"listDistributionTenants">
  >(
    this,
    "ListDistributionTenants",
    errors.listDistributionTenants,
    (input) => new ListDistributionTenantsCommand(input),
  );

  /** `ListDistributionTenantsByCustomization` */
  readonly listDistributionTenantsByCustomization = method<
    ListDistributionTenantsByCustomizationInput,
    ListDistributionTenantsByCustomizationOutput,
    Errors<"listDistributionTenantsByCustomization">
  >(
    this,
    "ListDistributionTenantsByCustomization",
    errors.listDistributionTenantsByCustomization,
    (input) => new ListDistributionTenantsByCustomizationCommand(input),
  );

  /** `AssociateDistributionTenantWebACL` */
  readonly associateDistributionTenantWebACL = method<
    AssociateDistributionTenantWebACLInput,
    AssociateDistributionTenantWebACLOutput,
    Errors<"associateDistributionTenantWebACL">
  >(
    this,
    "AssociateDistributionTenantWebACL",
    errors.associateDistributionTenantWebACL,
    (input) => new AssociateDistributionTenantWebACLCommand(input),
  );

  /** `DisassociateDistributionTenantWebACL` */
  readonly disassociateDistributionTenantWebACL = method<
    DisassociateDistributionTenantWebACLInput,
    DisassociateDistributionTenantWebACLOutput,
    Errors<"disassociateDistributionTenantWebACL">
  >(
    this,
    "DisassociateDistributionTenantWebACL",
    errors.disassociateDistributionTenantWebACL,
    (input) => new DisassociateDistributionTenantWebACLCommand(input),
  );

  /** `GetManagedCertificateDetails` */
  readonly getManagedCertificateDetails = method<
    GetManagedCertificateDetailsInput,
    GetManagedCertificateDetailsOutput,
    Errors<"getManagedCertificateDetails">
  >(
    this,
    "GetManagedCertificateDetails",
    errors.getManagedCertificateDetails,
    (input) => new GetManagedCertificateDetailsCommand(input),
  );

  /** `VerifyDnsConfiguration` */
  readonly verifyDnsConfiguration = method<
    VerifyDnsConfigurationInput,
    VerifyDnsConfigurationOutput,
    Errors<"verifyDnsConfiguration">
  >(
    this,
    "VerifyDnsConfiguration",
    errors.verifyDnsConfiguration,
    (input) => new VerifyDnsConfigurationCommand(input),
  );

  /** `ListDomainConflicts` */
  readonly listDomainConflicts = method<
    ListDomainConflictsInput,
    ListDomainConflictsOutput,
    Errors<"listDomainConflicts">
  >(
    this,
    "ListDomainConflicts",
    errors.listDomainConflicts,
    (input) => new ListDomainConflictsCommand(input),
  );

  /** `UpdateDomainAssociation` */
  readonly updateDomainAssociation = method<
    UpdateDomainAssociationInput,
    UpdateDomainAssociationOutput,
    Errors<"updateDomainAssociation">
  >(
    this,
    "UpdateDomainAssociation",
    errors.updateDomainAssociation,
    (input) => new UpdateDomainAssociationCommand(input),
  );

  /** `CreateDistribution` */
  readonly createDistribution = method<
    CreateDistributionInput,
    CreateDistributionOutput,
    Errors<"createDistribution">
  >(
    this,
    "CreateDistribution",
    errors.createDistribution,
    (input) => new CreateDistributionCommand(input),
  );

  /** `CreateDistributionWithTags` */
  readonly createDistributionWithTags = method<
    CreateDistributionWithTagsInput,
    CreateDistributionWithTagsOutput,
    Errors<"createDistributionWithTags">
  >(
    this,
    "CreateDistributionWithTags",
    errors.createDistributionWithTags,
    (input) => new CreateDistributionWithTagsCommand(input),
  );

  /** `GetDistribution` */
  readonly getDistribution = method<
    GetDistributionInput,
    GetDistributionOutput,
    Errors<"getDistribution">
  >(
    this,
    "GetDistribution",
    errors.getDistribution,
    (input) => new GetDistributionCommand(input),
  );

  /** `GetDistributionConfig` */
  readonly getDistributionConfig = method<
    GetDistributionConfigInput,
    GetDistributionConfigOutput,
    Errors<"getDistributionConfig">
  >(
    this,
    "GetDistributionConfig",
    errors.getDistributionConfig,
    (input) => new GetDistributionConfigCommand(input),
  );

  /** `UpdateDistribution` */
  readonly updateDistribution = method<
    UpdateDistributionInput,
    UpdateDistributionOutput,
    Errors<"updateDistribution">
  >(
    this,
    "UpdateDistribution",
    errors.updateDistribution,
    (input) => new UpdateDistributionCommand(input),
  );

  /** `DeleteDistribution` */
  readonly deleteDistribution = method<
    DeleteDistributionInput,
    DeleteDistributionOutput,
    Errors<"deleteDistribution">
  >(
    this,
    "DeleteDistribution",
    errors.deleteDistribution,
    (input) => new DeleteDistributionCommand(input),
  );

  /** `ListDistributions` */
  readonly listDistributions = method<
    ListDistributionsInput,
    ListDistributionsOutput,
    Errors<"listDistributions">
  >(
    this,
    "ListDistributions",
    errors.listDistributions,
    (input) => new ListDistributionsCommand(input),
  );

  /** `ListDistributionsByAnycastIpListId` */
  readonly listDistributionsByAnycastIpListId = method<
    ListDistributionsByAnycastIpListIdInput,
    ListDistributionsByAnycastIpListIdOutput,
    Errors<"listDistributionsByAnycastIpListId">
  >(
    this,
    "ListDistributionsByAnycastIpListId",
    errors.listDistributionsByAnycastIpListId,
    (input) => new ListDistributionsByAnycastIpListIdCommand(input),
  );

  /** `ListDistributionsByConnectionFunction` */
  readonly listDistributionsByConnectionFunction = method<
    ListDistributionsByConnectionFunctionInput,
    ListDistributionsByConnectionFunctionOutput,
    Errors<"listDistributionsByConnectionFunction">
  >(
    this,
    "ListDistributionsByConnectionFunction",
    errors.listDistributionsByConnectionFunction,
    (input) => new ListDistributionsByConnectionFunctionCommand(input),
  );

  /** `ListDistributionsByConnectionMode` */
  readonly listDistributionsByConnectionMode = method<
    ListDistributionsByConnectionModeInput,
    ListDistributionsByConnectionModeOutput,
    Errors<"listDistributionsByConnectionMode">
  >(
    this,
    "ListDistributionsByConnectionMode",
    errors.listDistributionsByConnectionMode,
    (input) => new ListDistributionsByConnectionModeCommand(input),
  );

  /** `ListDistributionsByRealtimeLogConfig` */
  readonly listDistributionsByRealtimeLogConfig = method<
    ListDistributionsByRealtimeLogConfigInput,
    ListDistributionsByRealtimeLogConfigOutput,
    Errors<"listDistributionsByRealtimeLogConfig">
  >(
    this,
    "ListDistributionsByRealtimeLogConfig",
    errors.listDistributionsByRealtimeLogConfig,
    (input) => new ListDistributionsByRealtimeLogConfigCommand(input),
  );

  /** `ListDistributionsByTrustStore` */
  readonly listDistributionsByTrustStore = method<
    ListDistributionsByTrustStoreInput,
    ListDistributionsByTrustStoreOutput,
    Errors<"listDistributionsByTrustStore">
  >(
    this,
    "ListDistributionsByTrustStore",
    errors.listDistributionsByTrustStore,
    (input) => new ListDistributionsByTrustStoreCommand(input),
  );

  /** `ListDistributionsByWebACLId` */
  readonly listDistributionsByWebACLId = method<
    ListDistributionsByWebACLIdInput,
    ListDistributionsByWebACLIdOutput,
    Errors<"listDistributionsByWebACLId">
  >(
    this,
    "ListDistributionsByWebACLId",
    errors.listDistributionsByWebACLId,
    (input) => new ListDistributionsByWebACLIdCommand(input),
  );

  /** `ListDistributionsByCachePolicyId` */
  readonly listDistributionsByCachePolicyId = method<
    ListDistributionsByCachePolicyIdInput,
    ListDistributionsByCachePolicyIdOutput,
    Errors<"listDistributionsByCachePolicyId">
  >(
    this,
    "ListDistributionsByCachePolicyId",
    errors.listDistributionsByCachePolicyId,
    (input) => new ListDistributionsByCachePolicyIdCommand(input),
  );

  /** `ListDistributionsByKeyGroup` */
  readonly listDistributionsByKeyGroup = method<
    ListDistributionsByKeyGroupInput,
    ListDistributionsByKeyGroupOutput,
    Errors<"listDistributionsByKeyGroup">
  >(
    this,
    "ListDistributionsByKeyGroup",
    errors.listDistributionsByKeyGroup,
    (input) => new ListDistributionsByKeyGroupCommand(input),
  );

  /** `ListDistributionsByOriginRequestPolicyId` */
  readonly listDistributionsByOriginRequestPolicyId = method<
    ListDistributionsByOriginRequestPolicyIdInput,
    ListDistributionsByOriginRequestPolicyIdOutput,
    Errors<"listDistributionsByOriginRequestPolicyId">
  >(
    this,
    "ListDistributionsByOriginRequestPolicyId",
    errors.listDistributionsByOriginRequestPolicyId,
    (input) => new ListDistributionsByOriginRequestPolicyIdCommand(input),
  );

  /** `ListDistributionsByResponseHeadersPolicyId` */
  readonly listDistributionsByResponseHeadersPolicyId = method<
    ListDistributionsByResponseHeadersPolicyIdInput,
    ListDistributionsByResponseHeadersPolicyIdOutput,
    Errors<"listDistributionsByResponseHeadersPolicyId">
  >(
    this,
    "ListDistributionsByResponseHeadersPolicyId",
    errors.listDistributionsByResponseHeadersPolicyId,
    (input) => new ListDistributionsByResponseHeadersPolicyIdCommand(input),
  );

  /** `ListDistributionsByVpcOriginId` */
  readonly listDistributionsByVpcOriginId = method<
    ListDistributionsByVpcOriginIdInput,
    ListDistributionsByVpcOriginIdOutput,
    Errors<"listDistributionsByVpcOriginId">
  >(
    this,
    "ListDistributionsByVpcOriginId",
    errors.listDistributionsByVpcOriginId,
    (input) => new ListDistributionsByVpcOriginIdCommand(input),
  );

  /** `ListDistributionsByOwnedResource` */
  readonly listDistributionsByOwnedResource = method<
    ListDistributionsByOwnedResourceInput,
    ListDistributionsByOwnedResourceOutput,
    Errors<"listDistributionsByOwnedResource">
  >(
    this,
    "ListDistributionsByOwnedResource",
    errors.listDistributionsByOwnedResource,
    (input) => new ListDistributionsByOwnedResourceCommand(input),
  );

  /** `CopyDistribution` */
  readonly copyDistribution = method<
    CopyDistributionInput,
    CopyDistributionOutput,
    Errors<"copyDistribution">
  >(
    this,
    "CopyDistribution",
    errors.copyDistribution,
    (input) => new CopyDistributionCommand(input),
  );

  /** `UpdateDistributionWithStagingConfig` */
  readonly updateDistributionWithStagingConfig = method<
    UpdateDistributionWithStagingConfigInput,
    UpdateDistributionWithStagingConfigOutput,
    Errors<"updateDistributionWithStagingConfig">
  >(
    this,
    "UpdateDistributionWithStagingConfig",
    errors.updateDistributionWithStagingConfig,
    (input) => new UpdateDistributionWithStagingConfigCommand(input),
  );

  /** `AssociateAlias` */
  readonly associateAlias = method<
    AssociateAliasInput,
    AssociateAliasOutput,
    Errors<"associateAlias">
  >(
    this,
    "AssociateAlias",
    errors.associateAlias,
    (input) => new AssociateAliasCommand(input),
  );

  /** `ListConflictingAliases` */
  readonly listConflictingAliases = method<
    ListConflictingAliasesInput,
    ListConflictingAliasesOutput,
    Errors<"listConflictingAliases">
  >(
    this,
    "ListConflictingAliases",
    errors.listConflictingAliases,
    (input) => new ListConflictingAliasesCommand(input),
  );

  /** `AssociateDistributionWebACL` */
  readonly associateDistributionWebACL = method<
    AssociateDistributionWebACLInput,
    AssociateDistributionWebACLOutput,
    Errors<"associateDistributionWebACL">
  >(
    this,
    "AssociateDistributionWebACL",
    errors.associateDistributionWebACL,
    (input) => new AssociateDistributionWebACLCommand(input),
  );

  /** `DisassociateDistributionWebACL` */
  readonly disassociateDistributionWebACL = method<
    DisassociateDistributionWebACLInput,
    DisassociateDistributionWebACLOutput,
    Errors<"disassociateDistributionWebACL">
  >(
    this,
    "DisassociateDistributionWebACL",
    errors.disassociateDistributionWebACL,
    (input) => new DisassociateDistributionWebACLCommand(input),
  );

  /** `CreateFieldLevelEncryptionConfig` */
  readonly createFieldLevelEncryptionConfig = method<
    CreateFieldLevelEncryptionConfigInput,
    CreateFieldLevelEncryptionConfigOutput,
    Errors<"createFieldLevelEncryptionConfig">
  >(
    this,
    "CreateFieldLevelEncryptionConfig",
    errors.createFieldLevelEncryptionConfig,
    (input) => new CreateFieldLevelEncryptionConfigCommand(input),
  );

  /** `GetFieldLevelEncryption` */
  readonly getFieldLevelEncryption = method<
    GetFieldLevelEncryptionInput,
    GetFieldLevelEncryptionOutput,
    Errors<"getFieldLevelEncryption">
  >(
    this,
    "GetFieldLevelEncryption",
    errors.getFieldLevelEncryption,
    (input) => new GetFieldLevelEncryptionCommand(input),
  );

  /** `GetFieldLevelEncryptionConfig` */
  readonly getFieldLevelEncryptionConfig = method<
    GetFieldLevelEncryptionConfigInput,
    GetFieldLevelEncryptionConfigOutput,
    Errors<"getFieldLevelEncryptionConfig">
  >(
    this,
    "GetFieldLevelEncryptionConfig",
    errors.getFieldLevelEncryptionConfig,
    (input) => new GetFieldLevelEncryptionConfigCommand(input),
  );

  /** `UpdateFieldLevelEncryptionConfig` */
  readonly updateFieldLevelEncryptionConfig = method<
    UpdateFieldLevelEncryptionConfigInput,
    UpdateFieldLevelEncryptionConfigOutput,
    Errors<"updateFieldLevelEncryptionConfig">
  >(
    this,
    "UpdateFieldLevelEncryptionConfig",
    errors.updateFieldLevelEncryptionConfig,
    (input) => new UpdateFieldLevelEncryptionConfigCommand(input),
  );

  /** `DeleteFieldLevelEncryptionConfig` */
  readonly deleteFieldLevelEncryptionConfig = method<
    DeleteFieldLevelEncryptionConfigInput,
    DeleteFieldLevelEncryptionConfigOutput,
    Errors<"deleteFieldLevelEncryptionConfig">
  >(
    this,
    "DeleteFieldLevelEncryptionConfig",
    errors.deleteFieldLevelEncryptionConfig,
    (input) => new DeleteFieldLevelEncryptionConfigCommand(input),
  );

  /** `ListFieldLevelEncryptionConfigs` */
  readonly listFieldLevelEncryptionConfigs = method<
    ListFieldLevelEncryptionConfigsInput,
    ListFieldLevelEncryptionConfigsOutput,
    Errors<"listFieldLevelEncryptionConfigs">
  >(
    this,
    "ListFieldLevelEncryptionConfigs",
    errors.listFieldLevelEncryptionConfigs,
    (input) => new ListFieldLevelEncryptionConfigsCommand(input),
  );

  /** `CreateFieldLevelEncryptionProfile` */
  readonly createFieldLevelEncryptionProfile = method<
    CreateFieldLevelEncryptionProfileInput,
    CreateFieldLevelEncryptionProfileOutput,
    Errors<"createFieldLevelEncryptionProfile">
  >(
    this,
    "CreateFieldLevelEncryptionProfile",
    errors.createFieldLevelEncryptionProfile,
    (input) => new CreateFieldLevelEncryptionProfileCommand(input),
  );

  /** `GetFieldLevelEncryptionProfile` */
  readonly getFieldLevelEncryptionProfile = method<
    GetFieldLevelEncryptionProfileInput,
    GetFieldLevelEncryptionProfileOutput,
    Errors<"getFieldLevelEncryptionProfile">
  >(
    this,
    "GetFieldLevelEncryptionProfile",
    errors.getFieldLevelEncryptionProfile,
    (input) => new GetFieldLevelEncryptionProfileCommand(input),
  );

  /** `GetFieldLevelEncryptionProfileConfig` */
  readonly getFieldLevelEncryptionProfileConfig = method<
    GetFieldLevelEncryptionProfileConfigInput,
    GetFieldLevelEncryptionProfileConfigOutput,
    Errors<"getFieldLevelEncryptionProfileConfig">
  >(
    this,
    "GetFieldLevelEncryptionProfileConfig",
    errors.getFieldLevelEncryptionProfileConfig,
    (input) => new GetFieldLevelEncryptionProfileConfigCommand(input),
  );

  /** `UpdateFieldLevelEncryptionProfile` */
  readonly updateFieldLevelEncryptionProfile = method<
    UpdateFieldLevelEncryptionProfileInput,
    UpdateFieldLevelEncryptionProfileOutput,
    Errors<"updateFieldLevelEncryptionProfile">
  >(
    this,
    "UpdateFieldLevelEncryptionProfile",
    errors.updateFieldLevelEncryptionProfile,
    (input) => new UpdateFieldLevelEncryptionProfileCommand(input),
  );

  /** `DeleteFieldLevelEncryptionProfile` */
  readonly deleteFieldLevelEncryptionProfile = method<
    DeleteFieldLevelEncryptionProfileInput,
    DeleteFieldLevelEncryptionProfileOutput,
    Errors<"deleteFieldLevelEncryptionProfile">
  >(
    this,
    "DeleteFieldLevelEncryptionProfile",
    errors.deleteFieldLevelEncryptionProfile,
    (input) => new DeleteFieldLevelEncryptionProfileCommand(input),
  );

  /** `ListFieldLevelEncryptionProfiles` */
  readonly listFieldLevelEncryptionProfiles = method<
    ListFieldLevelEncryptionProfilesInput,
    ListFieldLevelEncryptionProfilesOutput,
    Errors<"listFieldLevelEncryptionProfiles">
  >(
    this,
    "ListFieldLevelEncryptionProfiles",
    errors.listFieldLevelEncryptionProfiles,
    (input) => new ListFieldLevelEncryptionProfilesCommand(input),
  );

  /** `CreateFunction` */
  readonly createFunction = method<
    CreateFunctionInput,
    CreateFunctionOutput,
    Errors<"createFunction">
  >(
    this,
    "CreateFunction",
    errors.createFunction,
    (input) => new CreateFunctionCommand(input),
  );

  /** `DescribeFunction` */
  readonly describeFunction = method<
    DescribeFunctionInput,
    DescribeFunctionOutput,
    Errors<"describeFunction">
  >(
    this,
    "DescribeFunction",
    errors.describeFunction,
    (input) => new DescribeFunctionCommand(input),
  );

  /** `GetFunction` */
  readonly getFunction = method<
    GetFunctionInput,
    GetFunctionOutput,
    Errors<"getFunction">
  >(
    this,
    "GetFunction",
    errors.getFunction,
    (input) => new GetFunctionCommand(input),
  );

  /** `UpdateFunction` */
  readonly updateFunction = method<
    UpdateFunctionInput,
    UpdateFunctionOutput,
    Errors<"updateFunction">
  >(
    this,
    "UpdateFunction",
    errors.updateFunction,
    (input) => new UpdateFunctionCommand(input),
  );

  /** `DeleteFunction` */
  readonly deleteFunction = method<
    DeleteFunctionInput,
    DeleteFunctionOutput,
    Errors<"deleteFunction">
  >(
    this,
    "DeleteFunction",
    errors.deleteFunction,
    (input) => new DeleteFunctionCommand(input),
  );

  /** `PublishFunction` */
  readonly publishFunction = method<
    PublishFunctionInput,
    PublishFunctionOutput,
    Errors<"publishFunction">
  >(
    this,
    "PublishFunction",
    errors.publishFunction,
    (input) => new PublishFunctionCommand(input),
  );

  /** `TestFunction` */
  readonly testFunction = method<
    TestFunctionInput,
    TestFunctionOutput,
    Errors<"testFunction">
  >(
    this,
    "TestFunction",
    errors.testFunction,
    (input) => new TestFunctionCommand(input),
  );

  /** `ListFunctions` */
  readonly listFunctions = method<
    ListFunctionsInput,
    ListFunctionsOutput,
    Errors<"listFunctions">
  >(
    this,
    "ListFunctions",
    errors.listFunctions,
    (input) => new ListFunctionsCommand(input),
  );

  /** `CreateInvalidation` */
  readonly createInvalidation = method<
    CreateInvalidationInput,
    CreateInvalidationOutput,
    Errors<"createInvalidation">
  >(
    this,
    "CreateInvalidation",
    errors.createInvalidation,
    (input) => new CreateInvalidationCommand(input),
  );

  /** `GetInvalidation` */
  readonly getInvalidation = method<
    GetInvalidationInput,
    GetInvalidationOutput,
    Errors<"getInvalidation">
  >(
    this,
    "GetInvalidation",
    errors.getInvalidation,
    (input) => new GetInvalidationCommand(input),
  );

  /** `ListInvalidations` */
  readonly listInvalidations = method<
    ListInvalidationsInput,
    ListInvalidationsOutput,
    Errors<"listInvalidations">
  >(
    this,
    "ListInvalidations",
    errors.listInvalidations,
    (input) => new ListInvalidationsCommand(input),
  );

  /** `CreateKeyGroup` */
  readonly createKeyGroup = method<
    CreateKeyGroupInput,
    CreateKeyGroupOutput,
    Errors<"createKeyGroup">
  >(
    this,
    "CreateKeyGroup",
    errors.createKeyGroup,
    (input) => new CreateKeyGroupCommand(input),
  );

  /** `GetKeyGroup` */
  readonly getKeyGroup = method<
    GetKeyGroupInput,
    GetKeyGroupOutput,
    Errors<"getKeyGroup">
  >(
    this,
    "GetKeyGroup",
    errors.getKeyGroup,
    (input) => new GetKeyGroupCommand(input),
  );

  /** `GetKeyGroupConfig` */
  readonly getKeyGroupConfig = method<
    GetKeyGroupConfigInput,
    GetKeyGroupConfigOutput,
    Errors<"getKeyGroupConfig">
  >(
    this,
    "GetKeyGroupConfig",
    errors.getKeyGroupConfig,
    (input) => new GetKeyGroupConfigCommand(input),
  );

  /** `UpdateKeyGroup` */
  readonly updateKeyGroup = method<
    UpdateKeyGroupInput,
    UpdateKeyGroupOutput,
    Errors<"updateKeyGroup">
  >(
    this,
    "UpdateKeyGroup",
    errors.updateKeyGroup,
    (input) => new UpdateKeyGroupCommand(input),
  );

  /** `DeleteKeyGroup` */
  readonly deleteKeyGroup = method<
    DeleteKeyGroupInput,
    DeleteKeyGroupOutput,
    Errors<"deleteKeyGroup">
  >(
    this,
    "DeleteKeyGroup",
    errors.deleteKeyGroup,
    (input) => new DeleteKeyGroupCommand(input),
  );

  /** `ListKeyGroups` */
  readonly listKeyGroups = method<
    ListKeyGroupsInput,
    ListKeyGroupsOutput,
    Errors<"listKeyGroups">
  >(
    this,
    "ListKeyGroups",
    errors.listKeyGroups,
    (input) => new ListKeyGroupsCommand(input),
  );

  /** `CreateKeyValueStore` */
  readonly createKeyValueStore = method<
    CreateKeyValueStoreInput,
    CreateKeyValueStoreOutput,
    Errors<"createKeyValueStore">
  >(
    this,
    "CreateKeyValueStore",
    errors.createKeyValueStore,
    (input) => new CreateKeyValueStoreCommand(input),
  );

  /** `DescribeKeyValueStore` */
  readonly describeKeyValueStore = method<
    DescribeKeyValueStoreInput,
    DescribeKeyValueStoreOutput,
    Errors<"describeKeyValueStore">
  >(
    this,
    "DescribeKeyValueStore",
    errors.describeKeyValueStore,
    (input) => new DescribeKeyValueStoreCommand(input),
  );

  /** `ListKeyValueStores` */
  readonly listKeyValueStores = method<
    ListKeyValueStoresInput,
    ListKeyValueStoresOutput,
    Errors<"listKeyValueStores">
  >(
    this,
    "ListKeyValueStores",
    errors.listKeyValueStores,
    (input) => new ListKeyValueStoresCommand(input),
  );

  /** `UpdateKeyValueStore` */
  readonly updateKeyValueStore = method<
    UpdateKeyValueStoreInput,
    UpdateKeyValueStoreOutput,
    Errors<"updateKeyValueStore">
  >(
    this,
    "UpdateKeyValueStore",
    errors.updateKeyValueStore,
    (input) => new UpdateKeyValueStoreCommand(input),
  );

  /** `DeleteKeyValueStore` */
  readonly deleteKeyValueStore = method<
    DeleteKeyValueStoreInput,
    DeleteKeyValueStoreOutput,
    Errors<"deleteKeyValueStore">
  >(
    this,
    "DeleteKeyValueStore",
    errors.deleteKeyValueStore,
    (input) => new DeleteKeyValueStoreCommand(input),
  );

  /** `CreateMonitoringSubscription` */
  readonly createMonitoringSubscription = method<
    CreateMonitoringSubscriptionInput,
    CreateMonitoringSubscriptionOutput,
    Errors<"createMonitoringSubscription">
  >(
    this,
    "CreateMonitoringSubscription",
    errors.createMonitoringSubscription,
    (input) => new CreateMonitoringSubscriptionCommand(input),
  );

  /** `GetMonitoringSubscription` */
  readonly getMonitoringSubscription = method<
    GetMonitoringSubscriptionInput,
    GetMonitoringSubscriptionOutput,
    Errors<"getMonitoringSubscription">
  >(
    this,
    "GetMonitoringSubscription",
    errors.getMonitoringSubscription,
    (input) => new GetMonitoringSubscriptionCommand(input),
  );

  /** `DeleteMonitoringSubscription` */
  readonly deleteMonitoringSubscription = method<
    DeleteMonitoringSubscriptionInput,
    DeleteMonitoringSubscriptionOutput,
    Errors<"deleteMonitoringSubscription">
  >(
    this,
    "DeleteMonitoringSubscription",
    errors.deleteMonitoringSubscription,
    (input) => new DeleteMonitoringSubscriptionCommand(input),
  );

  /** `CreateOriginAccessControl` */
  readonly createOriginAccessControl = method<
    CreateOriginAccessControlInput,
    CreateOriginAccessControlOutput,
    Errors<"createOriginAccessControl">
  >(
    this,
    "CreateOriginAccessControl",
    errors.createOriginAccessControl,
    (input) => new CreateOriginAccessControlCommand(input),
  );

  /** `GetOriginAccessControl` */
  readonly getOriginAccessControl = method<
    GetOriginAccessControlInput,
    GetOriginAccessControlOutput,
    Errors<"getOriginAccessControl">
  >(
    this,
    "GetOriginAccessControl",
    errors.getOriginAccessControl,
    (input) => new GetOriginAccessControlCommand(input),
  );

  /** `GetOriginAccessControlConfig` */
  readonly getOriginAccessControlConfig = method<
    GetOriginAccessControlConfigInput,
    GetOriginAccessControlConfigOutput,
    Errors<"getOriginAccessControlConfig">
  >(
    this,
    "GetOriginAccessControlConfig",
    errors.getOriginAccessControlConfig,
    (input) => new GetOriginAccessControlConfigCommand(input),
  );

  /** `UpdateOriginAccessControl` */
  readonly updateOriginAccessControl = method<
    UpdateOriginAccessControlInput,
    UpdateOriginAccessControlOutput,
    Errors<"updateOriginAccessControl">
  >(
    this,
    "UpdateOriginAccessControl",
    errors.updateOriginAccessControl,
    (input) => new UpdateOriginAccessControlCommand(input),
  );

  /** `DeleteOriginAccessControl` */
  readonly deleteOriginAccessControl = method<
    DeleteOriginAccessControlInput,
    DeleteOriginAccessControlOutput,
    Errors<"deleteOriginAccessControl">
  >(
    this,
    "DeleteOriginAccessControl",
    errors.deleteOriginAccessControl,
    (input) => new DeleteOriginAccessControlCommand(input),
  );

  /** `ListOriginAccessControls` */
  readonly listOriginAccessControls = method<
    ListOriginAccessControlsInput,
    ListOriginAccessControlsOutput,
    Errors<"listOriginAccessControls">
  >(
    this,
    "ListOriginAccessControls",
    errors.listOriginAccessControls,
    (input) => new ListOriginAccessControlsCommand(input),
  );

  /** `CreateCloudFrontOriginAccessIdentity` */
  readonly createCloudFrontOriginAccessIdentity = method<
    CreateCloudFrontOriginAccessIdentityInput,
    CreateCloudFrontOriginAccessIdentityOutput,
    Errors<"createCloudFrontOriginAccessIdentity">
  >(
    this,
    "CreateCloudFrontOriginAccessIdentity",
    errors.createCloudFrontOriginAccessIdentity,
    (input) => new CreateCloudFrontOriginAccessIdentityCommand(input),
  );

  /** `GetCloudFrontOriginAccessIdentity` */
  readonly getCloudFrontOriginAccessIdentity = method<
    GetCloudFrontOriginAccessIdentityInput,
    GetCloudFrontOriginAccessIdentityOutput,
    Errors<"getCloudFrontOriginAccessIdentity">
  >(
    this,
    "GetCloudFrontOriginAccessIdentity",
    errors.getCloudFrontOriginAccessIdentity,
    (input) => new GetCloudFrontOriginAccessIdentityCommand(input),
  );

  /** `GetCloudFrontOriginAccessIdentityConfig` */
  readonly getCloudFrontOriginAccessIdentityConfig = method<
    GetCloudFrontOriginAccessIdentityConfigInput,
    GetCloudFrontOriginAccessIdentityConfigOutput,
    Errors<"getCloudFrontOriginAccessIdentityConfig">
  >(
    this,
    "GetCloudFrontOriginAccessIdentityConfig",
    errors.getCloudFrontOriginAccessIdentityConfig,
    (input) => new GetCloudFrontOriginAccessIdentityConfigCommand(input),
  );

  /** `UpdateCloudFrontOriginAccessIdentity` */
  readonly updateCloudFrontOriginAccessIdentity = method<
    UpdateCloudFrontOriginAccessIdentityInput,
    UpdateCloudFrontOriginAccessIdentityOutput,
    Errors<"updateCloudFrontOriginAccessIdentity">
  >(
    this,
    "UpdateCloudFrontOriginAccessIdentity",
    errors.updateCloudFrontOriginAccessIdentity,
    (input) => new UpdateCloudFrontOriginAccessIdentityCommand(input),
  );

  /** `DeleteCloudFrontOriginAccessIdentity` */
  readonly deleteCloudFrontOriginAccessIdentity = method<
    DeleteCloudFrontOriginAccessIdentityInput,
    DeleteCloudFrontOriginAccessIdentityOutput,
    Errors<"deleteCloudFrontOriginAccessIdentity">
  >(
    this,
    "DeleteCloudFrontOriginAccessIdentity",
    errors.deleteCloudFrontOriginAccessIdentity,
    (input) => new DeleteCloudFrontOriginAccessIdentityCommand(input),
  );

  /** `ListCloudFrontOriginAccessIdentities` */
  readonly listCloudFrontOriginAccessIdentities = method<
    ListCloudFrontOriginAccessIdentitiesInput,
    ListCloudFrontOriginAccessIdentitiesOutput,
    Errors<"listCloudFrontOriginAccessIdentities">
  >(
    this,
    "ListCloudFrontOriginAccessIdentities",
    errors.listCloudFrontOriginAccessIdentities,
    (input) => new ListCloudFrontOriginAccessIdentitiesCommand(input),
  );

  /** `CreateOriginRequestPolicy` */
  readonly createOriginRequestPolicy = method<
    CreateOriginRequestPolicyInput,
    CreateOriginRequestPolicyOutput,
    Errors<"createOriginRequestPolicy">
  >(
    this,
    "CreateOriginRequestPolicy",
    errors.createOriginRequestPolicy,
    (input) => new CreateOriginRequestPolicyCommand(input),
  );

  /** `GetOriginRequestPolicy` */
  readonly getOriginRequestPolicy = method<
    GetOriginRequestPolicyInput,
    GetOriginRequestPolicyOutput,
    Errors<"getOriginRequestPolicy">
  >(
    this,
    "GetOriginRequestPolicy",
    errors.getOriginRequestPolicy,
    (input) => new GetOriginRequestPolicyCommand(input),
  );

  /** `GetOriginRequestPolicyConfig` */
  readonly getOriginRequestPolicyConfig = method<
    GetOriginRequestPolicyConfigInput,
    GetOriginRequestPolicyConfigOutput,
    Errors<"getOriginRequestPolicyConfig">
  >(
    this,
    "GetOriginRequestPolicyConfig",
    errors.getOriginRequestPolicyConfig,
    (input) => new GetOriginRequestPolicyConfigCommand(input),
  );

  /** `UpdateOriginRequestPolicy` */
  readonly updateOriginRequestPolicy = method<
    UpdateOriginRequestPolicyInput,
    UpdateOriginRequestPolicyOutput,
    Errors<"updateOriginRequestPolicy">
  >(
    this,
    "UpdateOriginRequestPolicy",
    errors.updateOriginRequestPolicy,
    (input) => new UpdateOriginRequestPolicyCommand(input),
  );

  /** `DeleteOriginRequestPolicy` */
  readonly deleteOriginRequestPolicy = method<
    DeleteOriginRequestPolicyInput,
    DeleteOriginRequestPolicyOutput,
    Errors<"deleteOriginRequestPolicy">
  >(
    this,
    "DeleteOriginRequestPolicy",
    errors.deleteOriginRequestPolicy,
    (input) => new DeleteOriginRequestPolicyCommand(input),
  );

  /** `ListOriginRequestPolicies` */
  readonly listOriginRequestPolicies = method<
    ListOriginRequestPoliciesInput,
    ListOriginRequestPoliciesOutput,
    Errors<"listOriginRequestPolicies">
  >(
    this,
    "ListOriginRequestPolicies",
    errors.listOriginRequestPolicies,
    (input) => new ListOriginRequestPoliciesCommand(input),
  );

  /** `CreatePublicKey` */
  readonly createPublicKey = method<
    CreatePublicKeyInput,
    CreatePublicKeyOutput,
    Errors<"createPublicKey">
  >(
    this,
    "CreatePublicKey",
    errors.createPublicKey,
    (input) => new CreatePublicKeyCommand(input),
  );

  /** `GetPublicKey` */
  readonly getPublicKey = method<
    GetPublicKeyInput,
    GetPublicKeyOutput,
    Errors<"getPublicKey">
  >(
    this,
    "GetPublicKey",
    errors.getPublicKey,
    (input) => new GetPublicKeyCommand(input),
  );

  /** `GetPublicKeyConfig` */
  readonly getPublicKeyConfig = method<
    GetPublicKeyConfigInput,
    GetPublicKeyConfigOutput,
    Errors<"getPublicKeyConfig">
  >(
    this,
    "GetPublicKeyConfig",
    errors.getPublicKeyConfig,
    (input) => new GetPublicKeyConfigCommand(input),
  );

  /** `UpdatePublicKey` */
  readonly updatePublicKey = method<
    UpdatePublicKeyInput,
    UpdatePublicKeyOutput,
    Errors<"updatePublicKey">
  >(
    this,
    "UpdatePublicKey",
    errors.updatePublicKey,
    (input) => new UpdatePublicKeyCommand(input),
  );

  /** `DeletePublicKey` */
  readonly deletePublicKey = method<
    DeletePublicKeyInput,
    DeletePublicKeyOutput,
    Errors<"deletePublicKey">
  >(
    this,
    "DeletePublicKey",
    errors.deletePublicKey,
    (input) => new DeletePublicKeyCommand(input),
  );

  /** `ListPublicKeys` */
  readonly listPublicKeys = method<
    ListPublicKeysInput,
    ListPublicKeysOutput,
    Errors<"listPublicKeys">
  >(
    this,
    "ListPublicKeys",
    errors.listPublicKeys,
    (input) => new ListPublicKeysCommand(input),
  );

  /** `CreateRealtimeLogConfig` */
  readonly createRealtimeLogConfig = method<
    CreateRealtimeLogConfigInput,
    CreateRealtimeLogConfigOutput,
    Errors<"createRealtimeLogConfig">
  >(
    this,
    "CreateRealtimeLogConfig",
    errors.createRealtimeLogConfig,
    (input) => new CreateRealtimeLogConfigCommand(input),
  );

  /** `GetRealtimeLogConfig` */
  readonly getRealtimeLogConfig = method<
    GetRealtimeLogConfigInput,
    GetRealtimeLogConfigOutput,
    Errors<"getRealtimeLogConfig">
  >(
    this,
    "GetRealtimeLogConfig",
    errors.getRealtimeLogConfig,
    (input) => new GetRealtimeLogConfigCommand(input),
  );

  /** `UpdateRealtimeLogConfig` */
  readonly updateRealtimeLogConfig = method<
    UpdateRealtimeLogConfigInput,
    UpdateRealtimeLogConfigOutput,
    Errors<"updateRealtimeLogConfig">
  >(
    this,
    "UpdateRealtimeLogConfig",
    errors.updateRealtimeLogConfig,
    (input) => new UpdateRealtimeLogConfigCommand(input),
  );

  /** `DeleteRealtimeLogConfig` */
  readonly deleteRealtimeLogConfig = method<
    DeleteRealtimeLogConfigInput,
    DeleteRealtimeLogConfigOutput,
    Errors<"deleteRealtimeLogConfig">
  >(
    this,
    "DeleteRealtimeLogConfig",
    errors.deleteRealtimeLogConfig,
    (input) => new DeleteRealtimeLogConfigCommand(input),
  );

  /** `ListRealtimeLogConfigs` */
  readonly listRealtimeLogConfigs = method<
    ListRealtimeLogConfigsInput,
    ListRealtimeLogConfigsOutput,
    Errors<"listRealtimeLogConfigs">
  >(
    this,
    "ListRealtimeLogConfigs",
    errors.listRealtimeLogConfigs,
    (input) => new ListRealtimeLogConfigsCommand(input),
  );

  /** `PutResourcePolicy` */
  readonly putResourcePolicy = method<
    PutResourcePolicyInput,
    PutResourcePolicyOutput,
    Errors<"putResourcePolicy">
  >(
    this,
    "PutResourcePolicy",
    errors.putResourcePolicy,
    (input) => new PutResourcePolicyCommand(input),
  );

  /** `GetResourcePolicy` */
  readonly getResourcePolicy = method<
    GetResourcePolicyInput,
    GetResourcePolicyOutput,
    Errors<"getResourcePolicy">
  >(
    this,
    "GetResourcePolicy",
    errors.getResourcePolicy,
    (input) => new GetResourcePolicyCommand(input),
  );

  /** `DeleteResourcePolicy` */
  readonly deleteResourcePolicy = method<
    DeleteResourcePolicyInput,
    DeleteResourcePolicyOutput,
    Errors<"deleteResourcePolicy">
  >(
    this,
    "DeleteResourcePolicy",
    errors.deleteResourcePolicy,
    (input) => new DeleteResourcePolicyCommand(input),
  );

  /** `CreateResponseHeadersPolicy` */
  readonly createResponseHeadersPolicy = method<
    CreateResponseHeadersPolicyInput,
    CreateResponseHeadersPolicyOutput,
    Errors<"createResponseHeadersPolicy">
  >(
    this,
    "CreateResponseHeadersPolicy",
    errors.createResponseHeadersPolicy,
    (input) => new CreateResponseHeadersPolicyCommand(input),
  );

  /** `GetResponseHeadersPolicy` */
  readonly getResponseHeadersPolicy = method<
    GetResponseHeadersPolicyInput,
    GetResponseHeadersPolicyOutput,
    Errors<"getResponseHeadersPolicy">
  >(
    this,
    "GetResponseHeadersPolicy",
    errors.getResponseHeadersPolicy,
    (input) => new GetResponseHeadersPolicyCommand(input),
  );

  /** `GetResponseHeadersPolicyConfig` */
  readonly getResponseHeadersPolicyConfig = method<
    GetResponseHeadersPolicyConfigInput,
    GetResponseHeadersPolicyConfigOutput,
    Errors<"getResponseHeadersPolicyConfig">
  >(
    this,
    "GetResponseHeadersPolicyConfig",
    errors.getResponseHeadersPolicyConfig,
    (input) => new GetResponseHeadersPolicyConfigCommand(input),
  );

  /** `UpdateResponseHeadersPolicy` */
  readonly updateResponseHeadersPolicy = method<
    UpdateResponseHeadersPolicyInput,
    UpdateResponseHeadersPolicyOutput,
    Errors<"updateResponseHeadersPolicy">
  >(
    this,
    "UpdateResponseHeadersPolicy",
    errors.updateResponseHeadersPolicy,
    (input) => new UpdateResponseHeadersPolicyCommand(input),
  );

  /** `DeleteResponseHeadersPolicy` */
  readonly deleteResponseHeadersPolicy = method<
    DeleteResponseHeadersPolicyInput,
    DeleteResponseHeadersPolicyOutput,
    Errors<"deleteResponseHeadersPolicy">
  >(
    this,
    "DeleteResponseHeadersPolicy",
    errors.deleteResponseHeadersPolicy,
    (input) => new DeleteResponseHeadersPolicyCommand(input),
  );

  /** `ListResponseHeadersPolicies` */
  readonly listResponseHeadersPolicies = method<
    ListResponseHeadersPoliciesInput,
    ListResponseHeadersPoliciesOutput,
    Errors<"listResponseHeadersPolicies">
  >(
    this,
    "ListResponseHeadersPolicies",
    errors.listResponseHeadersPolicies,
    (input) => new ListResponseHeadersPoliciesCommand(input),
  );

  /** `ListTagsForResource` */
  readonly listTagsForResource = method<
    ListTagsForResourceInput,
    ListTagsForResourceOutput,
    Errors<"listTagsForResource">
  >(
    this,
    "ListTagsForResource",
    errors.listTagsForResource,
    (input) => new ListTagsForResourceCommand(input),
  );

  /** `TagResource` */
  readonly tagResource = method<
    TagResourceInput,
    TagResourceOutput,
    Errors<"tagResource">
  >(
    this,
    "TagResource",
    errors.tagResource,
    (input) => new TagResourceCommand(input),
  );

  /** `UntagResource` */
  readonly untagResource = method<
    UntagResourceInput,
    UntagResourceOutput,
    Errors<"untagResource">
  >(
    this,
    "UntagResource",
    errors.untagResource,
    (input) => new UntagResourceCommand(input),
  );

  /** `CreateTrustStore` */
  readonly createTrustStore = method<
    CreateTrustStoreInput,
    CreateTrustStoreOutput,
    Errors<"createTrustStore">
  >(
    this,
    "CreateTrustStore",
    errors.createTrustStore,
    (input) => new CreateTrustStoreCommand(input),
  );

  /** `GetTrustStore` */
  readonly getTrustStore = method<
    GetTrustStoreInput,
    GetTrustStoreOutput,
    Errors<"getTrustStore">
  >(
    this,
    "GetTrustStore",
    errors.getTrustStore,
    (input) => new GetTrustStoreCommand(input),
  );

  /** `UpdateTrustStore` */
  readonly updateTrustStore = method<
    UpdateTrustStoreInput,
    UpdateTrustStoreOutput,
    Errors<"updateTrustStore">
  >(
    this,
    "UpdateTrustStore",
    errors.updateTrustStore,
    (input) => new UpdateTrustStoreCommand(input),
  );

  /** `DeleteTrustStore` */
  readonly deleteTrustStore = method<
    DeleteTrustStoreInput,
    DeleteTrustStoreOutput,
    Errors<"deleteTrustStore">
  >(
    this,
    "DeleteTrustStore",
    errors.deleteTrustStore,
    (input) => new DeleteTrustStoreCommand(input),
  );

  /** `ListTrustStores` */
  readonly listTrustStores = method<
    ListTrustStoresInput,
    ListTrustStoresOutput,
    Errors<"listTrustStores">
  >(
    this,
    "ListTrustStores",
    errors.listTrustStores,
    (input) => new ListTrustStoresCommand(input),
  );

  /** `CreateVpcOrigin` */
  readonly createVpcOrigin = method<
    CreateVpcOriginInput,
    CreateVpcOriginOutput,
    Errors<"createVpcOrigin">
  >(
    this,
    "CreateVpcOrigin",
    errors.createVpcOrigin,
    (input) => new CreateVpcOriginCommand(input),
  );

  /** `GetVpcOrigin` */
  readonly getVpcOrigin = method<
    GetVpcOriginInput,
    GetVpcOriginOutput,
    Errors<"getVpcOrigin">
  >(
    this,
    "GetVpcOrigin",
    errors.getVpcOrigin,
    (input) => new GetVpcOriginCommand(input),
  );

  /** `UpdateVpcOrigin` */
  readonly updateVpcOrigin = method<
    UpdateVpcOriginInput,
    UpdateVpcOriginOutput,
    Errors<"updateVpcOrigin">
  >(
    this,
    "UpdateVpcOrigin",
    errors.updateVpcOrigin,
    (input) => new UpdateVpcOriginCommand(input),
  );

  /** `DeleteVpcOrigin` */
  readonly deleteVpcOrigin = method<
    DeleteVpcOriginInput,
    DeleteVpcOriginOutput,
    Errors<"deleteVpcOrigin">
  >(
    this,
    "DeleteVpcOrigin",
    errors.deleteVpcOrigin,
    (input) => new DeleteVpcOriginCommand(input),
  );

  /** `ListVpcOrigins` */
  readonly listVpcOrigins = method<
    ListVpcOriginsInput,
    ListVpcOriginsOutput,
    Errors<"listVpcOrigins">
  >(
    this,
    "ListVpcOrigins",
    errors.listVpcOrigins,
    (input) => new ListVpcOriginsCommand(input),
  );
}
