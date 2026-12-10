// Generated from application.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  scheduling_policy: ["default", "durable_object"],
  "constraints.regions": [
    "ENAM",
    "WNAM",
    "EEUR",
    "WEUR",
    "APAC",
    "SAM",
    "ME",
    "OC",
    "AFR",
  ],
  "constraints.jurisdiction": ["eu", "us", "fedramp"],
  "configuration.instance_type": [
    "lite",
    "basic",
    "standard-1",
    "standard-2",
    "standard-3",
    "standard-4",
    "standard",
    "dev",
  ],
  "configuration.network.assign_ipv4": ["none", "predefined"],
  "configuration.network.assign_ipv6": ["none", "predefined"],
  "configuration.network.mode": ["private", "public"],
} as const;

/** The values of `scheduling_policy`. */
export type ApplicationSchedulingPolicy =
  (typeof values.scheduling_policy)[number];

/** The values of `constraints.regions`. */
export type ApplicationConstraintsRegions =
  (typeof values)["constraints.regions"][number];

/** The values of `constraints.jurisdiction`. */
export type ApplicationConstraintsJurisdiction =
  (typeof values)["constraints.jurisdiction"][number];

/** The values of `configuration.instance_type`. */
export type ApplicationConfigurationInstanceType =
  (typeof values)["configuration.instance_type"][number];

/** The values of `configuration.network.assign_ipv4`. */
export type ApplicationConfigurationNetworkAssignIpv4 =
  (typeof values)["configuration.network.assign_ipv4"][number];

/** The values of `configuration.network.assign_ipv6`. */
export type ApplicationConfigurationNetworkAssignIpv6 =
  (typeof values)["configuration.network.assign_ipv6"][number];

/** The values of `configuration.network.mode`. */
export type ApplicationConfigurationNetworkMode =
  (typeof values)["configuration.network.mode"][number];

/** The Containers application, with the fields of all of its calls. */
export type Application = {
  account_id: string;
  id: string;
  name?: string;
  scheduling_policy?: ApplicationSchedulingPolicy;
  instances?: number;
  max_instances?: number;
  rollout_active_grace_period?: number;
  observability?: { logs?: { enabled?: boolean } };
  constraints?: {
    regions?: Array<ApplicationConstraintsRegions>;
    jurisdiction?: ApplicationConstraintsJurisdiction;
    tiers?: Array<number>;
  };
  durable_objects?: { namespace_id?: string };
  configuration?: {
    image?: string;
    instance_type?: ApplicationConfigurationInstanceType;
    vcpu?: number;
    memory_mib?: number;
    disk?: { size_mb?: number };
    environment_variables?: Array<{ name?: string; value?: string }>;
    command?: Array<string>;
    entrypoint?: Array<string>;
    network?: {
      assign_ipv4?: ApplicationConfigurationNetworkAssignIpv4;
      assign_ipv6?: ApplicationConfigurationNetworkAssignIpv6;
      mode?: ApplicationConfigurationNetworkMode;
    };
    authorized_keys?: Array<{ name?: string; public_key?: string }>;
    wrangler_ssh?: { enabled?: boolean; port?: number };
    observability?: { logs?: { enabled?: boolean } };
  };
  version?: number;
  active_rollout_id?: string;
  created_at?: string;
  updated_at?: string;
};
