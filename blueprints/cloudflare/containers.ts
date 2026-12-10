// Generated from the blueprints of cloudflare/containers by `pok generate`. Do not edit.

import type { ErrorEntry } from "@notation/blueprints-core";
import { CloudflareClient, method, pagedMethod } from "./client.ts";
import type * as application from "./containers/application.ts";
import type * as imageRegistry from "./containers/registry.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  createApplication: [
    {
      kind: "invalid input",
      code: "1602",
      status: 400,
      message: '{"error":"VALIDATE_INPUT","details":{details}}',
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "1602",
      status: 400,
      message:
        "Invalid input: An application with the name {name} already exists in this account (ID: {id}).",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1601",
      status: 400,
      message:
        '{"error":"IMAGE_REGISTRY_DOESNT_CONTAIN_IMAGE","details":{details}}',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1606",
      status: 400,
      message: '{"error":"DURABLE_OBJECT_NOT_FOUND"}',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1000",
      status: 500,
      message:
        '{"error":"there has been an error checking the application durable object"}',
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "1607",
      status: 400,
      message: '{"error":"DURABLE_OBJECT_NOT_CONTAINER_ENABLED"}',
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "1608",
      status: 400,
      message:
        '{"error":"DURABLE_OBJECT_ALREADY_HAS_APPLICATION","details":{details}}',
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "1000",
      status: 403,
      message:
        '{"error":"Application startup defaults are not enabled for this account"}',
    },
  ],
  listApplications: [],
  getApplication: [{ kind: "not found", code: "1609", status: 404 }],
  modifyApplication: [
    {
      kind: "invalid input",
      code: "1602",
      status: 400,
      message: '{"error":"VALIDATE_INPUT","details":{details}}',
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "1609", status: 404 },
  ],
  deleteApplication: [{ kind: "not found", code: "1609", status: 404 }],
  createApplicationRollout: [
    {
      kind: "not found",
      code: "1000",
      status: 404,
      message:
        '{"success":false,"result":null,"messages":[],"errors":[{"code":1000,"message":"{\\"error\\":\\"application does not exist\\"}"}]}',
    },
    {
      kind: "invalid input",
      code: "1602",
      status: 400,
      message: '{"error":"VALIDATE_INPUT","details":{details}}',
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "1000", status: 404 },
  ],
  getApplicationRollout: [
    {
      kind: "not found",
      code: "1000",
      status: 404,
      message:
        '{"success":false,"result":null,"messages":[],"errors":[{"code":1000,"message":"{\\"error\\":\\"application does not exist\\"}"}]}',
    },
    { kind: "not found", code: "1000", status: 404 },
  ],
  createImageRegistry: [
    {
      kind: "invalid input",
      code: "1602",
      status: 400,
      message: '{"error":"VALIDATE_INPUT","details":{details}}',
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "1000",
      status: 409,
      message: '{"error":"IMAGE_REGISTRY_ALREADY_EXISTS"}',
      callMayHaveApplied: false,
    },
  ],
  listImageRegistries: [],
  deleteImageRegistry: [
    {
      kind: "not found",
      code: "1701",
      status: 404,
      message: '{"error":"IMAGE_REGISTRY_NOT_FOUND"}',
    },
  ],
  generateImageRegistryCredentials: [
    {
      kind: "not found",
      code: "1701",
      status: 404,
      message:
        "Image registry not found: Image registry {domain} has not been configured for this account.",
    },
    {
      kind: "invalid input",
      code: "1602",
      status: 400,
      message: '{"error":"VALIDATE_INPUT","details":{details}}',
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "1701",
      status: 404,
      message: '{"error":"IMAGE_REGISTRY_NOT_FOUND"}',
    },
    {
      kind: "permission",
      code: "1000",
      status: 403,
      message: '{"error":"TOKEN_PERMISSIONS_NOT_ALLOWED"}',
    },
    {
      kind: "refused",
      code: "1000",
      status: 500,
      message: '{"error":"image registry configuration is in a bad state"}',
      callMayHaveApplied: false,
    },
  ],
  getContainerAccount: [],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createApplication`. */
export type CreateApplicationInput = {
  account_id: string;
  name: string;
  scheduling_policy: application.ApplicationSchedulingPolicy;
  instances: number;
  max_instances?: number;
  rollout_active_grace_period?: number;
  observability?: { logs?: { enabled?: boolean } };
  constraints?: {
    regions?: Array<application.ApplicationConstraintsRegions>;
    jurisdiction?: application.ApplicationConstraintsJurisdiction;
    tiers?: Array<number>;
  };
  durable_objects?: {
    namespace_id?: string;
    script_name?: string;
    class_name?: string;
  };
  configuration: {
    image: string;
    instance_type?: application.ApplicationConfigurationInstanceType;
    vcpu?: number;
    memory_mib?: number;
    disk?: { size_mb: number };
    environment_variables?: Array<{ name: string; value: string }>;
    command?: Array<string>;
    entrypoint?: Array<string>;
    network?: {
      assign_ipv4?: application.ApplicationConfigurationNetworkAssignIpv4;
      assign_ipv6?: application.ApplicationConfigurationNetworkAssignIpv6;
      mode?: application.ApplicationConfigurationNetworkMode;
    };
    authorized_keys?: Array<{ name?: string; public_key: string }>;
    observability?: { logs?: { enabled?: boolean } };
  };
};

/** What the method `createApplication` returns. */
export type CreateApplicationOutput = {
  id: string;
  name: string;
  scheduling_policy: application.ApplicationSchedulingPolicy;
  instances: number;
  max_instances?: number;
  rollout_active_grace_period?: number;
  observability?: { logs?: { enabled?: boolean } };
  constraints?: {
    regions?: Array<application.ApplicationConstraintsRegions>;
    jurisdiction?: application.ApplicationConstraintsJurisdiction;
    tiers?: Array<number>;
  };
  durable_objects?: { namespace_id?: string };
  configuration: {
    image?: string;
    vcpu: number;
    memory_mib: number;
    disk: { size_mb: number };
    environment_variables?: Array<{ name: string; value: string }>;
    command: Array<string>;
    entrypoint: Array<string>;
    network: {
      assign_ipv4?: application.ApplicationConfigurationNetworkAssignIpv4;
      assign_ipv6?: application.ApplicationConfigurationNetworkAssignIpv6;
      mode?: application.ApplicationConfigurationNetworkMode;
    };
    authorized_keys?: Array<{ name?: string; public_key: string }>;
    wrangler_ssh?: { enabled?: boolean; port?: number };
    observability?: { logs?: { enabled?: boolean } };
  };
  version: number;
  account_id?: string;
  health: Record<string, unknown>;
};

/** The input of the method `listApplications`. */
export type ListApplicationsInput = {
  account_id: string;
  name?: string;
  image?: string;
  per_page?: number;
  page_token?: string;
};

/** What the method `listApplications` returns. */
export type ListApplicationsOutput = {
  result: Array<{
    id: string;
    name: string;
    scheduling_policy: application.ApplicationSchedulingPolicy;
    instances: number;
    max_instances?: number;
    rollout_active_grace_period?: number;
    observability?: { logs?: { enabled?: boolean } };
    constraints?: {
      regions?: Array<application.ApplicationConstraintsRegions>;
      jurisdiction?: application.ApplicationConstraintsJurisdiction;
      tiers?: Array<number>;
    };
    durable_objects?: { namespace_id?: string };
    configuration: {
      image?: string;
      vcpu: number;
      memory_mib: number;
      disk: { size_mb: number };
      environment_variables?: Array<{ name: string; value: string }>;
      command: Array<string>;
      entrypoint: Array<string>;
      network: {
        assign_ipv4?: application.ApplicationConfigurationNetworkAssignIpv4;
        assign_ipv6?: application.ApplicationConfigurationNetworkAssignIpv6;
        mode?: application.ApplicationConfigurationNetworkMode;
      };
      authorized_keys?: Array<{ name?: string; public_key: string }>;
      wrangler_ssh?: { enabled?: boolean; port?: number };
      observability?: { logs?: { enabled?: boolean } };
    };
    version: number;
    active_rollout_id?: string;
    created_at: string;
    updated_at: string;
    account_id?: string;
    health: Record<string, unknown>;
  }>;
  result_info: {
    per_page: number;
    next_page_token?: string;
    page_token?: string;
  };
};

/** The input of the method `getApplication`. */
export type GetApplicationInput = {
  account_id: string;
  application_id: string;
};

/** What the method `getApplication` returns. */
export type GetApplicationOutput = {
  id: string;
  name: string;
  scheduling_policy: application.ApplicationSchedulingPolicy;
  instances: number;
  max_instances?: number;
  rollout_active_grace_period?: number;
  observability?: { logs?: { enabled?: boolean } };
  constraints?: {
    regions?: Array<application.ApplicationConstraintsRegions>;
    jurisdiction?: application.ApplicationConstraintsJurisdiction;
    tiers?: Array<number>;
  };
  durable_objects?: { namespace_id?: string };
  configuration: {
    image?: string;
    vcpu: number;
    memory_mib: number;
    disk: { size_mb: number };
    environment_variables?: Array<{ name: string; value: string }>;
    command: Array<string>;
    entrypoint: Array<string>;
    network: {
      assign_ipv4?: application.ApplicationConfigurationNetworkAssignIpv4;
      assign_ipv6?: application.ApplicationConfigurationNetworkAssignIpv6;
      mode?: application.ApplicationConfigurationNetworkMode;
    };
    authorized_keys?: Array<{ name?: string; public_key: string }>;
    wrangler_ssh?: { enabled?: boolean; port?: number };
    observability?: { logs?: { enabled?: boolean } };
  };
  version: number;
  active_rollout_id?: string;
  created_at: string;
  updated_at: string;
  account_id?: string;
  health: Record<string, unknown>;
};

/** The input of the method `modifyApplication`. */
export type ModifyApplicationInput = {
  account_id: string;
  application_id: string;
  max_instances?: number;
  rollout_active_grace_period?: number;
  observability?: { logs?: { enabled?: boolean } };
  constraints?: {
    regions?: Array<application.ApplicationConstraintsRegions>;
    jurisdiction?: application.ApplicationConstraintsJurisdiction;
    tiers?: Array<number>;
  };
  configuration?: {
    authorized_keys?: Array<{ name?: string; public_key: string }>;
    wrangler_ssh?: { enabled?: boolean; port?: number };
  };
};

/** What the method `modifyApplication` returns. */
export type ModifyApplicationOutput = {
  id: string;
  name: string;
  scheduling_policy: application.ApplicationSchedulingPolicy;
  instances: number;
  max_instances?: number;
  rollout_active_grace_period?: number;
  observability?: {};
  constraints?: {};
  durable_objects?: {};
  configuration: {
    image?: string;
    vcpu: number;
    memory_mib: number;
    disk: {};
    environment_variables?: Array<{}>;
    command: Array<string>;
    entrypoint: Array<string>;
    network: {};
    authorized_keys?: Array<{}>;
    wrangler_ssh?: {};
    observability?: {};
  };
  version: number;
  created_at: string;
  updated_at: string;
  account_id?: string;
  health: Record<string, unknown>;
};

/** The input of the method `deleteApplication`. */
export type DeleteApplicationInput = {
  account_id: string;
  application_id: string;
};

/** What the method `deleteApplication` returns. */
export type DeleteApplicationOutput = { message: string };

/** The input of the method `createApplicationRollout`. */
export type CreateApplicationRolloutInput = {
  account_id: string;
  application_id: string;
  description: string;
  strategy: "rolling" | "new_instances";
  kind?: "full_auto" | "full_manual";
  step_percentage?: number;
  steps?: Array<{ description: string; step_size: { percentage: number } }>;
  percentage?: number;
  target_configuration: {
    image?: string;
    instance_type?: application.ApplicationConfigurationInstanceType;
    vcpu?: number;
    memory_mib?: number;
    disk?: { size_mb: number };
    environment_variables?: Array<{ name: string; value: string }>;
    command?: Array<string>;
    entrypoint?: Array<string>;
    network?: {
      assign_ipv4?: application.ApplicationConfigurationNetworkAssignIpv4;
      assign_ipv6?: application.ApplicationConfigurationNetworkAssignIpv6;
      mode?: application.ApplicationConfigurationNetworkMode;
    };
    authorized_keys?: Array<{ name?: string; public_key: string }>;
    observability?: { logs?: { enabled?: boolean } };
  };
};

/** What the method `createApplicationRollout` returns. */
export type CreateApplicationRolloutOutput = {
  id: string;
  status: "pending" | "progressing" | "completed" | "reverted" | "replaced";
  kind: "full_auto" | "full_manual" | "durable_objects_auto";
  strategy: string;
  description: string;
  current_version: number;
  target_version: number;
  current_configuration: Record<string, unknown>;
  target_configuration: Record<string, unknown>;
  steps: Array<Record<string, unknown>>;
  progress: Record<string, unknown>;
  created_at: string;
  last_updated_at: string;
};

/** The input of the method `getApplicationRollout`. */
export type GetApplicationRolloutInput = {
  account_id: string;
  application_id: string;
  rollout_id: string;
};

/** What the method `getApplicationRollout` returns. */
export type GetApplicationRolloutOutput = {
  id: string;
  status: "pending" | "progressing" | "completed" | "reverted" | "replaced";
  kind: "full_auto" | "full_manual" | "durable_objects_auto";
  strategy: string;
  description: string;
  current_version: number;
  target_version: number;
  current_configuration: Record<string, unknown>;
  target_configuration: Record<string, unknown>;
  steps: Array<{
    id: number;
    status: "pending" | "progressing" | "reverting" | "completed" | "reverted";
    reason?: string;
    description: string;
    step_size: { percentage: number };
    started_at?: string;
    completed_at?: string;
  }>;
  progress: {
    total_steps: number;
    current_step: number;
    updated_instances: number;
    total_instances: number;
  };
  health: {
    instances: {
      active: number;
      healthy: number;
      failed: number;
      starting: number;
      scheduling: number;
    };
  };
  created_at: string;
  last_updated_at: string;
};

/** The input of the method `createImageRegistry`. */
export type CreateImageRegistryInput = {
  account_id: string;
  domain: string;
  kind: Exclude<imageRegistry.ImageRegistryKind, "default">;
  auth: {
    public_credential: string;
    private_credential: { store_id: string; secret_name: string };
  };
  is_public?: boolean;
};

/** What the method `createImageRegistry` returns. */
export type CreateImageRegistryOutput = { domain: string; created_at: string };

/** The input of the method `listImageRegistries`. */
export type ListImageRegistriesInput = { account_id: string };

/** What the method `listImageRegistries` returns. */
export type ListImageRegistriesOutput = Array<{
  domain: string;
  kind: imageRegistry.ImageRegistryKind;
  public_key: string;
  private_credential: { store_id: string; secret_name: string };
  created_at: string;
}>;

/** The input of the method `deleteImageRegistry`. */
export type DeleteImageRegistryInput = { account_id: string; domain: string };

/** What the method `deleteImageRegistry` returns. */
export type DeleteImageRegistryOutput = {
  domain: string;
  secrets_store_ref: string;
};

/** The input of the method `generateImageRegistryCredentials`. */
export type GenerateImageRegistryCredentialsInput = {
  account_id: string;
  domain: string;
  expiration_minutes: number;
  permissions: Array<"pull" | "push" | "list" | "library_push">;
};

/** What the method `generateImageRegistryCredentials` returns. */
export type GenerateImageRegistryCredentialsOutput = {
  account_id: string;
  registry_host: string;
  username: string;
  password: string;
};

/** The input of the method `getContainerAccount`. */
export type GetContainerAccountInput = { account_id: string };

/** What the method `getContainerAccount` returns. */
export type GetContainerAccountOutput = {
  external_account_id: string;
  legacy_identity: string;
  defaults: unknown;
  limits: unknown;
  locations: Array<unknown>;
};

/**
 * A client of Cloudflare Containers. Each method makes one call, as `call` from the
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
export class Containers extends CloudflareClient {
  /** `POST /accounts/{account_id}/containers/applications` */
  readonly createApplication = method<
    CreateApplicationInput,
    CreateApplicationOutput,
    Errors<"createApplication">
  >(
    this,
    "POST /accounts/{account_id}/containers/applications",
    errors.createApplication,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        name: input.name,
        scheduling_policy: input.scheduling_policy,
        instances: input.instances,
        max_instances: input.max_instances,
        rollout_active_grace_period: input.rollout_active_grace_period,
        observability: input.observability,
        constraints: input.constraints,
        durable_objects: input.durable_objects,
        configuration: input.configuration,
      },
    }),
  );

  /** `GET /accounts/{account_id}/containers/applications` */
  readonly listApplications = pagedMethod<
    ListApplicationsInput,
    ListApplicationsOutput,
    Errors<"listApplications">
  >(
    this,
    "GET /accounts/{account_id}/containers/applications",
    errors.listApplications,
    (input) => ({
      path: { account_id: input.account_id },
      query: {
        name: input.name,
        image: input.image,
        per_page: input.per_page,
        page_token: input.page_token,
      },
    }),
  );

  /** `GET /accounts/{account_id}/containers/applications/{application_id}` */
  readonly getApplication = method<
    GetApplicationInput,
    GetApplicationOutput,
    Errors<"getApplication">
  >(
    this,
    "GET /accounts/{account_id}/containers/applications/{application_id}",
    errors.getApplication,
    (input) => ({
      path: {
        account_id: input.account_id,
        application_id: input.application_id,
      },
    }),
  );

  /** `PATCH /accounts/{account_id}/containers/applications/{application_id}` */
  readonly modifyApplication = method<
    ModifyApplicationInput,
    ModifyApplicationOutput,
    Errors<"modifyApplication">
  >(
    this,
    "PATCH /accounts/{account_id}/containers/applications/{application_id}",
    errors.modifyApplication,
    (input) => ({
      path: {
        account_id: input.account_id,
        application_id: input.application_id,
      },
      body: {
        max_instances: input.max_instances,
        rollout_active_grace_period: input.rollout_active_grace_period,
        observability: input.observability,
        constraints: input.constraints,
        configuration: input.configuration,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/containers/applications/{application_id}` */
  readonly deleteApplication = method<
    DeleteApplicationInput,
    DeleteApplicationOutput,
    Errors<"deleteApplication">
  >(
    this,
    "DELETE /accounts/{account_id}/containers/applications/{application_id}",
    errors.deleteApplication,
    (input) => ({
      path: {
        account_id: input.account_id,
        application_id: input.application_id,
      },
    }),
  );

  /** `POST /accounts/{account_id}/containers/applications/{application_id}/rollouts` */
  readonly createApplicationRollout = method<
    CreateApplicationRolloutInput,
    CreateApplicationRolloutOutput,
    Errors<"createApplicationRollout">
  >(
    this,
    "POST /accounts/{account_id}/containers/applications/{application_id}/rollouts",
    errors.createApplicationRollout,
    (input) => ({
      path: {
        account_id: input.account_id,
        application_id: input.application_id,
      },
      body: {
        description: input.description,
        strategy: input.strategy,
        kind: input.kind,
        step_percentage: input.step_percentage,
        steps: input.steps,
        percentage: input.percentage,
        target_configuration: input.target_configuration,
      },
    }),
  );

  /** `GET /accounts/{account_id}/containers/applications/{application_id}/rollouts/{rollout_id}` */
  readonly getApplicationRollout = method<
    GetApplicationRolloutInput,
    GetApplicationRolloutOutput,
    Errors<"getApplicationRollout">
  >(
    this,
    "GET /accounts/{account_id}/containers/applications/{application_id}/rollouts/{rollout_id}",
    errors.getApplicationRollout,
    (input) => ({
      path: {
        account_id: input.account_id,
        application_id: input.application_id,
        rollout_id: input.rollout_id,
      },
    }),
  );

  /** `POST /accounts/{account_id}/containers/registries` */
  readonly createImageRegistry = method<
    CreateImageRegistryInput,
    CreateImageRegistryOutput,
    Errors<"createImageRegistry">
  >(
    this,
    "POST /accounts/{account_id}/containers/registries",
    errors.createImageRegistry,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        domain: input.domain,
        kind: input.kind,
        auth: input.auth,
        is_public: input.is_public,
      },
    }),
  );

  /** `GET /accounts/{account_id}/containers/registries` */
  readonly listImageRegistries = method<
    ListImageRegistriesInput,
    ListImageRegistriesOutput,
    Errors<"listImageRegistries">
  >(
    this,
    "GET /accounts/{account_id}/containers/registries",
    errors.listImageRegistries,
    (input) => ({ path: { account_id: input.account_id } }),
  );

  /** `DELETE /accounts/{account_id}/containers/registries/{domain}` */
  readonly deleteImageRegistry = method<
    DeleteImageRegistryInput,
    DeleteImageRegistryOutput,
    Errors<"deleteImageRegistry">
  >(
    this,
    "DELETE /accounts/{account_id}/containers/registries/{domain}",
    errors.deleteImageRegistry,
    (input) => ({
      path: { account_id: input.account_id, domain: input.domain },
    }),
  );

  /** `POST /accounts/{account_id}/containers/registries/{domain}/credentials` */
  readonly generateImageRegistryCredentials = method<
    GenerateImageRegistryCredentialsInput,
    GenerateImageRegistryCredentialsOutput,
    Errors<"generateImageRegistryCredentials">
  >(
    this,
    "POST /accounts/{account_id}/containers/registries/{domain}/credentials",
    errors.generateImageRegistryCredentials,
    (input) => ({
      path: { account_id: input.account_id, domain: input.domain },
      body: {
        expiration_minutes: input.expiration_minutes,
        permissions: input.permissions,
      },
    }),
  );

  /** `GET /accounts/{account_id}/containers/me` */
  readonly getContainerAccount = method<
    GetContainerAccountInput,
    GetContainerAccountOutput,
    Errors<"getContainerAccount">
  >(
    this,
    "GET /accounts/{account_id}/containers/me",
    errors.getContainerAccount,
    (input) => ({ path: { account_id: input.account_id } }),
  );
}
