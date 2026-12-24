import type { Api } from "./api.ts";
import type { Sources } from "./recorder.mts";
import type { Resource } from "./resources.ts";

// The resources that the tests make for their fixtures and that no blueprint
// describes.

type Rest = Pick<Resource, "missing"> & {
  /** The call that tests remove it with, if `remove` isn't only that call. */
  removedBy?: string;
};

/**
 * A resource of AWS. `fields` has the paths of its fields in the answer of the
 * create call, or in its input when they start with `body:`.
 */
function aws(
  service: string,
  id: string,
  create: string,
  fields: Record<string, string>,
  remove?: string | Resource["remove"],
  { removedBy, ...rest }: Rest = {},
): Resource {
  const deletion = typeof remove === "string" ? remove : removedBy;
  const sources = Object.fromEntries(
    Object.entries(fields).map(([field, path]) => [
      field,
      [path.includes(":") ? path : "out:" + path],
    ]),
  );
  return {
    id: `aws/${service}/${id}`,
    identity: Object.keys(fields),
    creates: { [`${service}.${create}`]: sources },
    deletes: deletion
      ? {
          [`${service}.${deletion}`]: Object.fromEntries(
            Object.keys(fields).map((field) => [field, ["body:" + field]]),
          ),
        }
      : {},
    remove:
      typeof remove === "string"
        ? (values, api) => api.aws(service, remove, values)
        : remove,
    ...rest,
  };
}

/** A resource of Cloudflare, whose delete path has a parameter `key`. */
function cloudflare(
  id: string,
  create: string,
  remove: string,
  key: string,
  source: string,
  query?: Record<string, unknown>,
  extra: Sources = {},
): Resource {
  const parameters = [...remove.matchAll(/\{(\w+)\}/g)].map(
    ([, name]) => name!,
  );
  const fields: Sources = Object.fromEntries(
    parameters.map((name) => [name, [name === key ? source : "path:" + name]]),
  );
  return {
    id: "cloudflare/" + id,
    identity: parameters.filter((name) => name !== "account_id"),
    creates: { [create]: { ...fields, ...extra } },
    deletes: {
      [remove]: Object.fromEntries(
        parameters.map((name) => [name, ["path:" + name]]),
      ),
    },
    remove: (path, api) => api.cloudflare(remove, { path, query }),
  };
}

async function emptyBucket(Bucket: string, api: Api) {
  for (;;) {
    const { Versions = [], DeleteMarkers = [] } = await api.aws(
      "s3",
      "ListObjectVersions",
      { Bucket },
    );
    const Objects = [...Versions, ...DeleteMarkers].map(
      ({ Key, VersionId }) => ({ Key, VersionId }),
    );
    if (!Objects.length) return;
    const { Errors = [] } = await api.aws("s3", "DeleteObjects", {
      Bucket,
      Delete: { Objects },
    });
    if (Errors.length) throw new Error(Errors[0].Message);
  }
}

const ACCESS = "/accounts/{account_id}/access";
const SCRIPT = "/accounts/{account_id}/workers/scripts/{script_name}";
const IMAGE =
  "registry.cloudflare.com/v2/{account_id}/{repository}/manifests/{tag}";

export const otherResources: Resource[] = [
  aws(
    "acm",
    "certificate",
    "RequestCertificate",
    { CertificateArn: "CertificateArn" },
    "DeleteCertificate",
  ),
  aws(
    "api-gateway",
    "client-certificate",
    "GenerateClientCertificate",
    { clientCertificateId: "clientCertificateId" },
    "DeleteClientCertificate",
  ),
  aws(
    "cloudfront",
    "function",
    "CreateFunction",
    { Name: "body:Name" },
    async ({ Name }, api) => {
      const { ETag } = await api.aws("cloudfront", "DescribeFunction", {
        Name,
      });
      await api.aws("cloudfront", "DeleteFunction", { Name, IfMatch: ETag });
    },
    { removedBy: "DeleteFunction" },
  ),
  aws(
    "cloudwatch-logs",
    "account-policy",
    "PutAccountPolicy",
    { policyName: "body:policyName", policyType: "body:policyType" },
    "DeleteAccountPolicy",
  ),
  aws("ec2", "vpc", "CreateVpc", { VpcId: "Vpc.VpcId" }, "DeleteVpc"),
  aws(
    "ec2",
    "subnet",
    "CreateSubnet",
    { SubnetId: "Subnet.SubnetId" },
    "DeleteSubnet",
  ),
  aws(
    "ec2",
    "security-group",
    "CreateSecurityGroup",
    { GroupId: "GroupId" },
    "DeleteSecurityGroup",
  ),
  aws(
    "ec2",
    "internet-gateway",
    "CreateInternetGateway",
    { InternetGatewayId: "InternetGateway.InternetGatewayId" },
    "DeleteInternetGateway",
  ),
  aws(
    "ec2",
    "internet-gateway-attachment",
    "AttachInternetGateway",
    { InternetGatewayId: "body:InternetGatewayId", VpcId: "body:VpcId" },
    "DetachInternetGateway",
    { missing: ["Gateway.NotAttached"] },
  ),
  aws(
    "ec2",
    "instance",
    "RunInstances",
    { InstanceId: "Instances[].InstanceId" },
    ({ InstanceId }, api) =>
      api.aws("ec2", "TerminateInstances", { InstanceIds: [InstanceId] }),
  ),
  aws(
    "ecr",
    "repository",
    "CreateRepository",
    { repositoryName: "body:repositoryName" },
    ({ repositoryName }, api) =>
      api.aws("ecr", "DeleteRepository", { repositoryName, force: true }),
    { removedBy: "DeleteRepository" },
  ),
  aws(
    "iam",
    "policy",
    "CreatePolicy",
    { PolicyArn: "Policy.Arn" },
    "DeletePolicy",
  ),
  aws(
    "iam",
    "instance-profile",
    "CreateInstanceProfile",
    { InstanceProfileName: "body:InstanceProfileName" },
    "DeleteInstanceProfile",
  ),
  aws(
    "iam",
    "service-linked-role",
    "CreateServiceLinkedRole",
    { RoleName: "Role.RoleName" },
    "DeleteServiceLinkedRole",
  ),
  aws(
    "kms",
    "key",
    "CreateKey",
    { KeyId: "KeyMetadata.KeyId" },
    async ({ KeyId }, api) => {
      const { KeyMetadata } = await api.aws("kms", "DescribeKey", { KeyId });
      if (KeyMetadata.KeyState === "PendingDeletion") return;
      // KMS deletes no key sooner than this.
      await api.aws("kms", "ScheduleKeyDeletion", {
        KeyId,
        PendingWindowInDays: 7,
      });
    },
    { removedBy: "ScheduleKeyDeletion" },
  ),
  aws(
    "kms",
    "alias",
    "CreateAlias",
    { AliasName: "body:AliasName" },
    "DeleteAlias",
  ),
  aws(
    "lambda",
    "code-signing-config",
    "CreateCodeSigningConfig",
    { CodeSigningConfigArn: "CodeSigningConfig.CodeSigningConfigArn" },
    "DeleteCodeSigningConfig",
  ),
  aws(
    "lambda",
    "layer-version",
    "PublishLayerVersion",
    { LayerName: "body:LayerName", VersionNumber: "Version" },
    "DeleteLayerVersion",
  ),
  aws(
    "s3",
    "bucket",
    "CreateBucket",
    { Bucket: "body:Bucket" },
    async ({ Bucket }, api) => {
      await emptyBucket(Bucket!, api);
      await api.aws("s3", "DeleteBucket", { Bucket });
    },
    { removedBy: "DeleteBucket" },
  ),
  aws(
    "wafv2",
    "web-acl",
    "CreateWebACL",
    { Name: "Summary.Name", Scope: "body:Scope", Id: "Summary.Id" },
    async (webAcl, api) => {
      const { LockToken } = await api.aws("wafv2", "GetWebACL", webAcl);
      await api.aws("wafv2", "DeleteWebACL", { ...webAcl, LockToken });
    },
    { removedBy: "DeleteWebACL" },
  ),

  cloudflare(
    "access/group",
    `POST ${ACCESS}/groups`,
    `DELETE ${ACCESS}/groups/{id}`,
    "id",
    "out:result.id",
  ),
  cloudflare(
    "access/service-token",
    `POST ${ACCESS}/service_tokens`,
    `DELETE ${ACCESS}/service_tokens/{id}`,
    "id",
    "out:result.id",
  ),
  cloudflare(
    "access/tag",
    `POST ${ACCESS}/tags`,
    `DELETE ${ACCESS}/tags/{name}`,
    "name",
    "body:name",
  ),
  {
    ...cloudflare(
      "dns/record",
      "POST /zones/{zone_id}/dns_records",
      "DELETE /zones/{zone_id}/dns_records/{id}",
      "id",
      "out:result.id",
    ),
    creates: {
      "POST /zones/{zone_id}/dns_records": {
        zone_id: ["path:zone_id"],
        id: ["out:result.id"],
      },
      "POST /zones/{zone_id}/dns_records/batch": {
        zone_id: ["path:zone_id"],
        id: ["out:result.posts[].id"],
      },
    },
  },
  cloudflare(
    "queues/queue",
    "POST /accounts/{account_id}/queues",
    "DELETE /accounts/{account_id}/queues/{queue_id}",
    "queue_id",
    "out:result.queue_id",
  ),
  cloudflare(
    "pages/project",
    "POST /accounts/{account_id}/pages/projects",
    "DELETE /accounts/{account_id}/pages/projects/{name}",
    "name",
    "body:name",
  ),
  cloudflare(
    "workers/domain",
    "PUT /accounts/{account_id}/workers/domains",
    "DELETE /accounts/{account_id}/workers/domains/{id}",
    "id",
    "out:result.id",
    undefined,
    // Tells a domain of the tests from one that existed before.
    { hostname: ["body:hostname"] },
  ),
  cloudflare(
    "workers/script",
    `PUT ${SCRIPT}`,
    `DELETE ${SCRIPT}`,
    "script_name",
    "path:script_name",
    { force: true },
  ),
  {
    ...cloudflare(
      "containers/image",
      `PUT ${IMAGE}`,
      `DELETE ${IMAGE}`,
      "tag",
      "path:tag",
    ),
    remove: async (image, api) => {
      const { result } = await api.cloudflare(
        "POST /accounts/{account_id}/containers/registries/{domain}/credentials",
        {
          path: {
            account_id: image.account_id,
            domain: "registry.cloudflare.com",
          },
          body: { expiration_minutes: 15, permissions: ["push", "pull"] },
        },
      );
      const basic = Buffer.from(`v1:${result.password}`).toString("base64");
      const url = IMAGE.replace(/\{(\w+)\}/g, (_, name) => image[name]!);
      const response = await fetch("https://" + url, {
        method: "DELETE",
        headers: { authorization: `Basic ${basic}` },
      });
      if (!response.ok && response.status !== 404)
        throw new Error(`The registry answered ${response.status}`);
    },
  },
];

/**
 * The calls that look as if they make a resource, but make a part of one that
 * a teardown removes, or nothing that lasts.
 */
export const harmlessCalls = [
  "apigatewayv2.CreateDeployment",
  "apigatewayv2.CreateModel",
  "ecr.InitiateLayerUpload",
  "kms.GenerateDataKey",
  "lambda.CreateAlias",
  "cloudfront.PublishFunction",
  "lambda.PublishVersion",
  // The SDK's own calls to get credentials.
  "signin.CreateOAuth2Token",
  "sso-oidc.CreateToken",
  "POST /accounts/{account_id}/pages/projects/{name}/deployments",
  "POST /accounts/{account_id}/workers/scripts/{script_name}/assets-upload-session",
  "POST /accounts/{account_id}/workers/assets/upload",
  "POST /accounts/{account_id}/workers/workers/{worker_id}/previews",
  "POST /accounts/{account_id}/workers/workers/{worker_id}/previews/{preview_id}/deployments",
];
