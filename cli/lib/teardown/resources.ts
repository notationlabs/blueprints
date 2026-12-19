import fs from "node:fs";
import { readJson } from "../../utils/json.ts";
import { listBlueprintFiles } from "../files/blueprints.ts";
import { type Api, errorCode, isMissing, Waiting } from "./api.ts";
import { otherResources } from "./other-resources.ts";
import type { Fields, Recorded, Sources } from "./recorder.mts";

/** A kind of resource that tests make, and how to remove one. */
export type Resource = {
  id: string;
  /**
   * The fields that identify a resource, besides the account. The last one tells
   * it from the others of its parent.
   */
  identity: string[];
  creates: Record<string, Omit<Recorded, "resource">>;
  deletes: Record<string, Sources>;
  /**
   * Removes a resource. Throws a {@link Waiting} while the provider is still
   * working on it. Without this, the provider removes the resource with its
   * parent, or it needs no removal, such as an execution.
   */
  remove?: (fields: Fields, api: Api) => Promise<unknown>;
  /** Finds the resources of a create call whose answer wasn't received. */
  find?: (fields: Fields, label: Fields, api: Api) => Promise<Fields[]>;
  /** Codes of the errors that say that the resource is gone. */
  missing?: string[];
  /** Removed after the resources of other kinds, which can need it. */
  last?: boolean;
};

type Mapping = { path: string; field?: string; in?: string };
type Call = {
  name: string;
  sends: Mapping[];
  returns: Mapping[];
  pageParameter?: string;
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
const OPTIONAL = new Set(["RevisionId", "Qualifier"]);

// The fields in which a test puts a name of its own.
const NAMES = /(name|title|comment|description|reference)$/i;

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
    const value = fields[mapping.field ?? mapping.path] ?? extra[mapping.path];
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
function fromBlueprint(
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
  const lister = named(steps("list")[0]?.oneOfCalls ?? [])[0];
  const { fields: identity } = blueprint.identity;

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

  const list = lister?.returns.filter(
    ({ path, field }) => field && /\[\]\.[^[\]]+$|\[\]$/.test(path),
  );
  const listed = new Set(list?.map(({ field }) => field));
  const label = (call: Call): Sources => {
    const found: Sources = {};
    for (const mapping of call.sends)
      if (
        mapping.field &&
        listed.has(mapping.field) &&
        NAMES.test(mapping.field) &&
        !mapping.path.includes("[")
      )
        found[mapping.field] = [sourceOf(mapping)];
    return found;
  };

  const name = (call: string) => callName(provider, service, call);
  const resource: Resource = {
    id: blueprint.id,
    identity: identity.filter((field) => field !== "account_id"),
    creates: Object.fromEntries(
      makers.map((call) => [
        name(call.name),
        { fields: sources(call.sends, call.returns), label: label(call) },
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
      }
      await send(provider, service, remover, { ...fields, ...version }, api, {
        force: true,
      });
    };

  if (lister && list?.length)
    resource.find = async (fields, label, api) => {
      const prefix = list[0]!.path.slice(0, list[0]!.path.lastIndexOf("[]"));
      const own = list.filter((m) => m.path.startsWith(prefix + "[]"));
      const next = lister.returns.find(
        ({ path, field }) =>
          !field &&
          /(^|\.)(next)?_?(marker|(page_?)?token|cursor)$/i.test(path) &&
          !/\.Marker$/.test(path),
      );
      const found: Fields[] = [];
      let page: string | undefined;
      for (let number = 1; ; number++) {
        const paging =
          lister.pageParameter === "page"
            ? { page: number }
            : page && lister.pageParameter
              ? { [lister.pageParameter]: page }
              : {};
        const answer = await send(
          provider,
          service,
          lister,
          fields,
          api,
          paging,
        );
        const entries: any[] = pluck(answer, prefix) ?? [];
        for (const entry of entries) {
          const values: Fields = {};
          for (const { path, field } of own) {
            const value = pluck(entry, path.slice(prefix.length + 3));
            if (
              value !== undefined &&
              value !== null &&
              typeof value !== "object"
            )
              values[field!] = String(value);
          }
          if (Object.entries(label).every(([key, v]) => values[key] === v))
            found.push({
              ...fields,
              ...Object.fromEntries(
                Object.entries(values).filter(([key]) => wanted.has(key)),
              ),
            });
        }
        const before = page;
        page = next && pluck(answer, next.path);
        if (
          lister.pageParameter === "page"
            ? !entries.length
            : !page || page === before
        )
          return found;
      }
    };
  return resource;
}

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
        await iam("DeleteRolePolicy", { PolicyName });
      const { AttachedPolicies = [] } = await iam("ListAttachedRolePolicies");
      for (const { PolicyArn } of AttachedPolicies)
        await iam("DetachRolePolicy", { PolicyArn });
      const { InstanceProfiles = [] } = await iam(
        "ListInstanceProfilesForRole",
      );
      for (const { InstanceProfileName } of InstanceProfiles)
        await iam("RemoveRoleFromInstanceProfile", { InstanceProfileName });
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
    remove: async ({ Id }, api) => {
      // CloudFront can request a certificate for a tenant, which outlives it.
      const certificate = await api
        .aws("cloudfront", "GetManagedCertificateDetails", { Identifier: Id })
        .then((a) => a.ManagedCertificateDetails?.CertificateArn)
        .catch((error: unknown) => {
          if (errorCode(error) !== "EntityNotFound") throw error;
        });
      await removeDisabled("DistributionTenant", Id!, api);
      if (certificate)
        await api.aws("acm", "DeleteCertificate", {
          CertificateArn: certificate,
        });
    },
  },
  "aws/cloudfront/connection-group": {
    remove: ({ Id }, api) => removeDisabled("ConnectionGroup", Id!, api),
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
          await api.cloudflare(`DELETE ${BUCKET}/objects/{key}`, {
            ...bucket,
            path: { ...bucket.path, key },
          });
      }
      await api.cloudflare(`DELETE ${BUCKET}`, bucket);
    },
  },
  // They are removed with their trigger.
  "cloudflare/workers-builds/environment-variables": { remove: undefined },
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
    if (resource) found.set(id, { ...resource, ...preparations[id] });
  }
  for (const resource of otherResources) found.set(resource.id, resource);
  return { resources: found, known };
}
