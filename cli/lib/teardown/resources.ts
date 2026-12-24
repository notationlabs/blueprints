import fs from "node:fs";
import { readJson } from "../../utils/json.ts";
import { listBlueprintFiles } from "../files/blueprints.ts";
import { type Api, isMissing, Waiting } from "./api.ts";
import { otherResources } from "./other-resources.ts";
import type { Fields, Sources } from "./recorder.mts";

/** A kind of resource that tests make, and how to remove one. */
export type Resource = {
  id: string;
  /**
   * The fields that identify a resource, besides the account. The last one tells
   * it from the others of its parent.
   */
  identity: string[];
  creates: Record<string, Sources>;
  deletes: Record<string, Sources>;
  /**
   * Removes a resource. Throws a {@link Waiting} while the provider is still
   * working on it. Without this, the provider removes the resource with its
   * parent, or it needs no removal, such as an execution.
   */
  remove?: (fields: Fields, api: Api) => Promise<unknown>;
  /** Finds resources that the provider made for this one, and that outlive it. */
  related?: (
    fields: Fields,
    api: Api,
  ) => Promise<{ resource: string; fields: Fields }[]>;
  /** Codes of the errors that say that the resource is gone. */
  missing?: string[];
  /** Removed after the resources of other kinds, which can need it. */
  last?: boolean;
};

type Mapping = { path: string; field?: string; in?: string; const?: unknown };
type Call = {
  name: string;
  sends: Mapping[];
  returns: Mapping[];
  notFound?: { error?: { code?: string } };
};
type Step = { when?: string; oneOfCalls: string[] };
type BlueprintJson = {
  id?: string;
  identity: { fields: string[] };
  operations: { name: string; steps: Step[] }[];
  calls: Call[];
};

// Versions of a resource, which a removal reads just before it needs them.
const VERSION = "ETag";
// A delete call takes these, but doesn't need them.
const OPTIONAL = new Set(["RevisionId", "Qualifier", "etag"]);

const isAws = (provider: string) => provider === "aws";

/** The calls of a service, under the names that the recorder gives them. */
const callName = (provider: string, service: string, name: string) =>
  isAws(provider) ? `${service}.${name}` : name;

const sourceOf = ({ path, in: part }: Mapping) =>
  `${part && part !== "body" ? part : "body"}:${path}`;

/** Sets a value at a path, such as `ids[]` or `Config.Name`. */
function assign(target: Record<string, any>, path: string, value: unknown) {
  const keys = path.split(".");
  let current = target;
  keys.forEach((key, i) => {
    const name = key.replace(/\[0?\]$/, "");
    const list = name !== key;
    if (i === keys.length - 1) current[name] = list ? [value] : value;
    else if (list) current = (current[name] ??= [{}])[0];
    else current = current[name] ??= {};
  });
}

/** Sends a call of a blueprint with the fields of a resource. */
async function send(
  provider: string,
  service: string,
  call: Call,
  fields: Fields,
  api: Api,
  extra: Record<string, unknown> = {},
) {
  const parts: Record<string, Record<string, any>> = {};
  for (const mapping of call.sends) {
    // Some path parameters, such as a zone, have no field in the blueprint.
    const value =
      mapping.const ??
      fields[mapping.field ?? mapping.path] ??
      extra[mapping.path];
    if (value === undefined) continue;
    const part = (parts[mapping.in ?? "body"] ??= {});
    if (mapping.path.startsWith("$[]")) parts.body = [value] as never;
    else assign(part, mapping.path, value);
  }
  return isAws(provider)
    ? api.aws(service, call.name, parts.body ?? {})
    : api.cloudflare(call.name, parts);
}

const pluck = (value: any, path: string): any =>
  path
    .split(".")
    .reduce((current, key) => (key ? current?.[key] : current), value);

/** Derives from a blueprint how to record and remove its resource. */
export function fromBlueprint(
  provider: string,
  service: string,
  blueprint: BlueprintJson & { id: string },
): Resource | undefined {
  const calls = new Map(blueprint.calls.map((call) => [call.name, call]));
  const steps = (name: string) =>
    blueprint.operations.find((o) => o.name === name)?.steps ?? [];
  const named = (names: string[]) =>
    names.map((name) => calls.get(name)!).filter(Boolean);
  const makers = named(steps("create")[0]?.oneOfCalls ?? []);
  if (!makers.length) return;
  // The steps before the last prepare the removal, such as by disabling the
  // resource. The resources that need that have their own `remove`.
  const removers = named(steps("delete").at(-1)?.oneOfCalls ?? []);
  const reader = named(steps("read")[0]?.oneOfCalls ?? [])[0];
  // A header, such as a jurisdiction, qualifies the resource and can be left
  // out, so it never is the field that tells the resource from others.
  const inHeader = new Set(
    makers.flatMap(({ sends }) =>
      sends.flatMap((m) => (m.in === "header" && m.field ? [m.field] : [])),
    ),
  );
  const identity = [...blueprint.identity.fields].sort(
    (a, b) => Number(inHeader.has(b)) - Number(inHeader.has(a)),
  );

  const wanted = new Set([
    ...identity,
    ...removers.flatMap(({ sends }) =>
      sends.flatMap(({ field }) => (field ? [field] : [])),
    ),
  ]);
  wanted.delete(VERSION);
  for (const name of OPTIONAL)
    if (!identity.includes(name)) wanted.delete(name);

  const sources = (sends: Mapping[], returns: Mapping[] = []) => {
    const found: Sources = {};
    for (const [mappings, source] of [
      [returns, (m: Mapping) => "out:" + m.path],
      [sends, sourceOf],
    ] as const)
      for (const mapping of mappings) {
        const field =
          mapping.field ?? (mapping.in === "path" ? mapping.path : undefined);
        if (field && (wanted.has(field) || mapping.in === "path"))
          (found[field] ??= []).push(source(mapping));
      }
    return found;
  };

  const name = (call: string) => callName(provider, service, call);
  const resource: Resource = {
    id: blueprint.id,
    identity: identity.filter((field) => field !== "account_id"),
    creates: Object.fromEntries(
      makers.map((call) => [
        name(call.name),
        sources(call.sends, call.returns),
      ]),
    ),
    deletes: Object.fromEntries(
      removers.map((call) => [name(call.name), sources(call.sends)]),
    ),
    missing: [...removers, ...(reader ? [reader] : [])].flatMap(
      ({ notFound }) => notFound?.error?.code ?? [],
    ),
  };

  if (removers.length)
    resource.remove = async (fields, api) => {
      // A resource of a zone can't be removed through its account.
      const remover =
        removers.find(({ sends }) =>
          sends.every(
            (m) => m.in !== "path" || fields[m.field ?? m.path] !== undefined,
          ),
        ) ?? removers[0]!;
      let version = {};
      const needsVersion = remover.sends.some(({ field }) => field === VERSION);
      if (needsVersion && reader) {
        const answer = await send(provider, service, reader, fields, api);
        const from = reader.returns.find(({ field }) => field === VERSION);
        version = { [VERSION]: from && pluck(answer, from.path) };
        // The remover can name the resource by a name that another resource
        // took since. The answer that gives the version must be of this one.
        const sent = new Set(remover.sends.map(({ field }) => field));
        for (const field of identity) {
          const returned = reader.returns.find((m) => m.field === field);
          if (sent.has(field) || !returned) continue;
          const current = pluck(answer, returned.path);
          if (!current || current !== fields[field])
            throw new Error(
              `${reader.name} gave ${field} ${current}, not ${fields[field]}`,
            );
        }
      }
      await send(provider, service, remover, { ...fields, ...version }, api, {
        force: true,
      });
    };

  return resource;
}

/** Ignores that a part of a resource is missing, as the rest can still exist. */
const ifPresent = (call: Promise<any>) =>
  call.catch((error: unknown) => {
    if (!isMissing(error)) throw error;
  });

/** The versions of `remove` that need more than the delete call. */
const preparations: Record<string, Partial<Resource>> = {
  "aws/sqs/queue": {
    remove: async ({ QueueName, QueueUrl }, api) => {
      const { QueueUrl: url = QueueUrl } = QueueUrl
        ? {}
        : await api.aws("sqs", "GetQueueUrl", { QueueName });
      await api.aws("sqs", "DeleteQueue", { QueueUrl: url });
    },
  },
  "aws/iam/role": {
    // Lambda needs the role to remove the network interfaces of a function.
    last: true,
    remove: async ({ RoleName }, api) => {
      const iam = (command: string, input: object = {}) =>
        api.aws("iam", command, { RoleName, ...input });
      const { PolicyNames = [] } = await iam("ListRolePolicies");
      for (const PolicyName of PolicyNames)
        await ifPresent(iam("DeleteRolePolicy", { PolicyName }));
      const { AttachedPolicies = [] } = await iam("ListAttachedRolePolicies");
      for (const { PolicyArn } of AttachedPolicies)
        await ifPresent(iam("DetachRolePolicy", { PolicyArn }));
      const { InstanceProfiles = [] } = await iam(
        "ListInstanceProfilesForRole",
      );
      for (const { InstanceProfileName } of InstanceProfiles)
        await ifPresent(
          iam("RemoveRoleFromInstanceProfile", { InstanceProfileName }),
        );
      await iam("DeleteRole");
    },
  },
  "aws/cloudwatch-logs/log-group": {
    remove: async ({ logGroupName }, api) => {
      await api.aws("cloudwatch-logs", "PutLogGroupDeletionProtection", {
        logGroupIdentifier: logGroupName,
        deletionProtectionEnabled: false,
      });
      await api.aws("cloudwatch-logs", "DeleteLogGroup", { logGroupName });
    },
  },
  "aws/eventbridge/rule": {
    remove: async ({ Name, EventBusName }, api) => {
      const { Targets = [] } = await api.aws(
        "eventbridge",
        "ListTargetsByRule",
        { Rule: Name, EventBusName },
      );
      if (Targets.length)
        await api.aws("eventbridge", "RemoveTargets", {
          Rule: Name,
          EventBusName,
          Ids: Targets.map(({ Id }: { Id: string }) => Id),
        });
      await api.aws("eventbridge", "DeleteRule", { Name, EventBusName });
    },
  },
  "aws/cloudfront/distribution": {
    remove: async ({ Id }, api) => {
      const { Distribution, ETag } = await api.aws(
        "cloudfront",
        "GetDistribution",
        { Id },
      );
      const { DistributionConfig, Status } = Distribution;
      if (DistributionConfig.Enabled)
        await api.aws("cloudfront", "UpdateDistribution", {
          Id,
          IfMatch: ETag,
          DistributionConfig: { ...DistributionConfig, Enabled: false },
        });
      if (DistributionConfig.Enabled || Status !== "Deployed")
        throw new Waiting("CloudFront is disabling it");
      await api.aws("cloudfront", "DeleteDistribution", { Id, IfMatch: ETag });
    },
  },
  "aws/cloudfront/distribution-tenant": {
    // CloudFront can request a certificate for a tenant.
    related: async ({ Id }, api) => {
      const answer = await ifPresent(
        api.aws("cloudfront", "GetManagedCertificateDetails", {
          Identifier: Id,
        }),
      );
      const { CertificateArn } = answer?.ManagedCertificateDetails ?? {};
      return CertificateArn
        ? [{ resource: "aws/acm/certificate", fields: { CertificateArn } }]
        : [];
    },
    remove: ({ Id }, api) => removeDisabled("DistributionTenant", Id!, api),
  },
  "aws/cloudfront/connection-group": {
    remove: ({ Id }, api) => removeDisabled("ConnectionGroup", Id!, api),
  },
  "cloudflare/r2/event-notification": {
    // The rules can't outlive their bucket or their queue. Cloudflare answers
    // 400, not 404, when the bucket is missing.
    missing: ["10085", "11000", "11011", "11015"],
  },
  "cloudflare/r2/bucket": {
    remove: async ({ account_id, name, jurisdiction }, api) => {
      const bucket = {
        path: { account_id, bucket_name: name },
        header: { "cf-r2-jurisdiction": jurisdiction },
      };
      const BUCKET = "/accounts/{account_id}/r2/buckets/{bucket_name}";
      // A lock rule can forbid that objects are deleted.
      await api.cloudflare(`PUT ${BUCKET}/lock`, {
        ...bucket,
        body: { rules: [] },
      });
      for (;;) {
        const { result } = await api.cloudflare(
          `GET ${BUCKET}/objects`,
          bucket,
        );
        if (!result?.length) break;
        for (const { key } of result as { key: string }[])
          await ifPresent(
            api.cloudflare(`DELETE ${BUCKET}/objects/{key}`, {
              ...bucket,
              path: { ...bucket.path, key },
            }),
          );
      }
      await api.cloudflare(`DELETE ${BUCKET}`, bucket);
    },
  },
};

async function removeDisabled(
  kind: "DistributionTenant" | "ConnectionGroup",
  Id: string,
  api: Api,
) {
  let { ETag, [kind]: found } = await api.aws("cloudfront", `Get${kind}`, {
    Identifier: Id,
  });
  if (found.Enabled)
    ({ ETag } = await api.aws("cloudfront", `Update${kind}`, {
      Id,
      IfMatch: ETag,
      Enabled: false,
    }));
  await api.aws("cloudfront", `Delete${kind}`, { Id, IfMatch: ETag });
}

/** The resources that go with their parent, which tests make themselves. */
export const removedWithParent = new Set([
  "aws/apigatewayv2/authorizer",
  "aws/apigatewayv2/integration",
  "aws/apigatewayv2/route",
  "aws/apigatewayv2/stage",
  "aws/cloudfront-keyvaluestore/key",
  "aws/cloudfront/monitoring-subscription",
  "aws/cloudfront/resource-policy",
  "aws/cloudfront/tag",
  "aws/eventbridge/target",
  "aws/iam/role-policy",
  "aws/iam/role-policy-attachment",
  "aws/lambda/permission",
  "aws/s3vectors/vector",
  "aws/s3vectors/vector-bucket-policy",
  "aws/sfn/state-machine-alias",
  "aws/sfn/state-machine-version",
  "cloudflare/access/application-ca",
  "cloudflare/access/application-policy",
  "cloudflare/kv/value",
  "cloudflare/r2/cors",
  "cloudflare/r2/lifecycle",
  "cloudflare/r2/local-uploads",
  "cloudflare/r2/lock",
  "cloudflare/r2/managed-domain",
  "cloudflare/r2/sippy",
  "cloudflare/vectorize/metadata-index",
  "cloudflare/vectorize/vector",
  "cloudflare/workers-builds/environment-variables",
  "cloudflare/workers/deployment",
  "cloudflare/workers/version",
  "cloudflare/workflows/instance",
]);

/**
 * The kinds of resources that a teardown can remove. Most come from the
 * blueprints, so a new blueprint adds its own.
 */
export function resources() {
  const found = new Map<string, Resource>();
  const known = new Set<string>();
  for (const file of listBlueprintFiles()) {
    const blueprint = readJson(file) as BlueprintJson;
    const [, provider, service] = file.split("/") as [string, string, string];
    // A draft may not have calls yet.
    if (!blueprint.calls || !blueprint.operations || !blueprint.identity)
      continue;
    const id = file.replace(/^blueprints\/|\.json$/g, "");
    for (const { name } of blueprint.calls)
      known.add(callName(provider, service, name));
    const resource = fromBlueprint(provider, service, { ...blueprint, id });
    if (!resource) continue;
    if (removedWithParent.has(id)) delete resource.remove;
    found.set(id, { ...resource, ...preparations[id] });
  }
  for (const resource of otherResources) {
    const creates = Object.entries(resource.creates);
    const blueprint = [...found.values()].find((other) =>
      creates.some(([call]) => call in other.creates),
    );
    // With two kinds for a call, its create and its delete could be recorded
    // under different ones. So a blueprint only gets the additional fields.
    if (blueprint)
      for (const [call, fields] of creates)
        blueprint.creates[call] = { ...blueprint.creates[call], ...fields };
    else found.set(resource.id, resource);
  }
  // Its answer doesn't name the records that it made. So after a crash, a person
  // has to look for them.
  known.delete("POST /zones/{zone_id}/dns_records/import");
  return { resources: found, known };
}
