// Generated from the blueprints of cloudflare/zones by `pok generate`. Do not edit.

import type { ErrorEntry } from "@notation/blueprints-core";
import { CloudflareClient, method, pagedMethod } from "./client.ts";
import type * as zone from "./zones/zone.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  getHold: [
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  createHold: [],
  updateHold: [],
  deleteHold: [],
  getSetting: [
    {
      kind: "not found",
      code: "1003",
      status: 400,
      message: "Undefined zone setting: {setting_id}",
    },
    {
      kind: "not found",
      code: "9109",
      status: 403,
      message: "Invalid zone identifier",
    },
  ],
  listSettings: [
    {
      kind: "not found",
      code: "9109",
      status: 403,
      message: "Invalid zone identifier",
    },
  ],
  updateSetting: [],
  createZone: [],
  getZone: [
    {
      kind: "not found",
      code: "9109",
      status: 403,
      message: "Invalid zone identifier",
    },
  ],
  listZones: [
    {
      kind: "not found",
      code: "70503",
      status: 400,
      message: "account with given Tag doesn't exist",
    },
  ],
  updateZone: [],
  deleteZone: [],
  checkZoneActivation: [],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `getHold`. */
export type GetHoldInput = { zone_id: string };

/** What the method `getHold` returns. */
export type GetHoldOutput = {
  hold: boolean;
  hold_after: string | null;
  include_subdomains: boolean;
};

/** The input of the method `createHold`. */
export type CreateHoldInput = { zone_id: string; include_subdomains?: boolean };

/** What the method `createHold` returns. */
export type CreateHoldOutput = {
  hold: boolean;
  hold_after: string | null;
  include_subdomains: boolean;
};

/** The input of the method `updateHold`. */
export type UpdateHoldInput = {
  zone_id: string;
  hold_after?: string;
  include_subdomains?: boolean;
};

/** What the method `updateHold` returns. */
export type UpdateHoldOutput = {
  hold: boolean;
  hold_after: string | null;
  include_subdomains: boolean;
};

/** The input of the method `deleteHold`. */
export type DeleteHoldInput = { zone_id: string; hold_after?: string };

/** What the method `deleteHold` returns. */
export type DeleteHoldOutput = {
  hold: boolean;
  hold_after: string | null;
  include_subdomains: boolean;
};

/** The input of the method `getSetting`. */
export type GetSettingInput = { zone_id: string; setting_id: string };

/** What the method `getSetting` returns. */
export type GetSettingOutput = {
  id?: string;
  value?: unknown;
  editable: boolean;
  modified_on: string | null;
  time_remaining?: number | null;
  certificate_status?: string;
};

/** The input of the method `listSettings`. */
export type ListSettingsInput = { zone_id: string };

/** What the method `listSettings` returns. */
export type ListSettingsOutput = Array<{
  id?: string;
  value?: unknown;
  editable: boolean;
  modified_on: string | null;
  time_remaining?: number | null;
  certificate_status?: string;
}>;

/** The input of the method `updateSetting`. */
export type UpdateSettingInput = {
  zone_id: string;
  setting_id: string;
  value?: unknown;
};

/** What the method `updateSetting` returns. */
export type UpdateSettingOutput = {
  id?: string;
  value?: unknown;
  editable: boolean;
  modified_on: string | null;
  time_remaining?: number | null;
  certificate_status?: string;
};

/** The input of the method `createZone`. */
export type CreateZoneInput = {
  account?: { id?: string };
  name?: string;
  type?: zone.ZoneType;
};

/** What the method `createZone` returns. */
export type CreateZoneOutput = {
  id: string;
  account: { id?: string; name: string };
  name?: string;
  type?: zone.ZoneType;
  paused?: boolean;
  vanity_name_servers?: Array<string>;
  status: zone.ZoneStatus;
  name_servers: Array<string>;
  original_name_servers: Array<string> | null;
  original_registrar: string | null;
  original_dnshost: string | null;
  verification_key?: string;
  cname_suffix?: string;
  development_mode: number;
  meta: {
    step: number;
    custom_certificate_quota: number;
    page_rule_quota: number;
    phishing_detected: boolean;
    cdn_only: boolean;
    dns_only: boolean;
    foundation_dns: boolean;
  };
  owner: { id: string; type: string; name: string };
  tenant: { id: string; name: string | null };
  tenant_unit: { id: string };
  plan: { id?: string; name: string; legacy_id: string };
  created_on: string;
  modified_on: string;
  activated_on: string | null;
};

/** The input of the method `getZone`. */
export type GetZoneInput = { zone_id: string };

/** What the method `getZone` returns. */
export type GetZoneOutput = {
  id: string;
  account: { id?: string; name: string };
  name?: string;
  type?: zone.ZoneType;
  paused?: boolean;
  vanity_name_servers?: Array<string>;
  status: zone.ZoneStatus;
  name_servers: Array<string>;
  original_name_servers: Array<string> | null;
  original_registrar: string | null;
  original_dnshost: string | null;
  verification_key?: string;
  cname_suffix?: string;
  development_mode: number;
  meta: {
    step: number;
    custom_certificate_quota: number;
    page_rule_quota: number;
    phishing_detected: boolean;
    cdn_only: boolean;
    dns_only: boolean;
    foundation_dns: boolean;
  };
  owner: { id: string; type: string; name: string };
  tenant: { id: string; name: string | null };
  tenant_unit: { id: string };
  plan: { id?: string; name: string; legacy_id: string };
  created_on: string;
  modified_on: string;
  activated_on: string | null;
};

/** The input of the method `listZones`. */
export type ListZonesInput = {
  name?: string;
  account?: { id?: string; name?: string };
  type?: string;
  status?: "initializing" | "pending" | "active" | "moved";
  match?: "any" | "all";
  order?: "name" | "status" | "account.id" | "account.name" | "plan.id";
  direction?: "asc" | "desc";
  page?: number;
  per_page?: number;
};

/** What the method `listZones` returns. */
export type ListZonesOutput = {
  result: Array<{
    id: string;
    account: { id?: string; name: string };
    name?: string;
    type?: zone.ZoneType;
    paused?: boolean;
    vanity_name_servers?: Array<string>;
    status: zone.ZoneStatus;
    name_servers: Array<string>;
    original_name_servers: Array<string> | null;
    original_registrar: string | null;
    original_dnshost: string | null;
    verification_key?: string;
    cname_suffix?: string;
    development_mode: number;
    meta: {
      step: number;
      custom_certificate_quota: number;
      page_rule_quota: number;
      phishing_detected: boolean;
      cdn_only: boolean;
      dns_only: boolean;
      foundation_dns: boolean;
    };
    owner: { id: string; type: string; name: string };
    tenant: { id: string; name: string | null };
    tenant_unit: { id: string };
    plan: { id?: string; name: string; legacy_id: string };
    created_on: string;
    modified_on: string;
    activated_on: string | null;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
    total_pages: number;
  };
};

/** The input of the method `updateZone`. */
export type UpdateZoneInput = {
  zone_id: string;
  paused?: boolean;
  type?: zone.ZoneType;
  vanity_name_servers?: Array<string>;
  plan?: { id?: string };
};

/** What the method `updateZone` returns. */
export type UpdateZoneOutput = {
  id: string;
  account: { id?: string; name: string };
  name?: string;
  type?: zone.ZoneType;
  paused?: boolean;
  vanity_name_servers?: Array<string>;
  status: zone.ZoneStatus;
  name_servers: Array<string>;
  original_name_servers: Array<string> | null;
  original_registrar: string | null;
  original_dnshost: string | null;
  verification_key?: string;
  cname_suffix?: string;
  development_mode: number;
  meta: {
    step: number;
    custom_certificate_quota: number;
    page_rule_quota: number;
    phishing_detected: boolean;
    cdn_only: boolean;
    dns_only: boolean;
    foundation_dns: boolean;
  };
  owner: { id: string; type: string; name: string };
  tenant: { id: string; name: string | null };
  tenant_unit: { id: string };
  plan: { id?: string; name: string; legacy_id: string };
  created_on: string;
  modified_on: string;
  activated_on: string | null;
};

/** The input of the method `deleteZone`. */
export type DeleteZoneInput = { zone_id: string };

/** What the method `deleteZone` returns. */
export type DeleteZoneOutput = { id: string };

/** The input of the method `checkZoneActivation`. */
export type CheckZoneActivationInput = { zone_id: string };

/** What the method `checkZoneActivation` returns. */
export type CheckZoneActivationOutput = { id: string };

/**
 * A client of Cloudflare Zones. Each method makes one call, as `call` from the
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
export class Zones extends CloudflareClient {
  /** `GET /zones/{zone_id}/hold` */
  readonly getHold = method<GetHoldInput, GetHoldOutput, Errors<"getHold">>(
    this,
    "GET /zones/{zone_id}/hold",
    errors.getHold,
    (input) => ({ path: { zone_id: input.zone_id } }),
  );

  /** `POST /zones/{zone_id}/hold` */
  readonly createHold = method<
    CreateHoldInput,
    CreateHoldOutput,
    Errors<"createHold">
  >(this, "POST /zones/{zone_id}/hold", errors.createHold, (input) => ({
    path: { zone_id: input.zone_id },
    query: { include_subdomains: input.include_subdomains },
  }));

  /** `PATCH /zones/{zone_id}/hold` */
  readonly updateHold = method<
    UpdateHoldInput,
    UpdateHoldOutput,
    Errors<"updateHold">
  >(this, "PATCH /zones/{zone_id}/hold", errors.updateHold, (input) => ({
    path: { zone_id: input.zone_id },
    body: {
      hold_after: input.hold_after,
      include_subdomains: input.include_subdomains,
    },
  }));

  /** `DELETE /zones/{zone_id}/hold` */
  readonly deleteHold = method<
    DeleteHoldInput,
    DeleteHoldOutput,
    Errors<"deleteHold">
  >(this, "DELETE /zones/{zone_id}/hold", errors.deleteHold, (input) => ({
    path: { zone_id: input.zone_id },
    query: { hold_after: input.hold_after },
  }));

  /** `GET /zones/{zone_id}/settings/{setting_id}` */
  readonly getSetting = method<
    GetSettingInput,
    GetSettingOutput,
    Errors<"getSetting">
  >(
    this,
    "GET /zones/{zone_id}/settings/{setting_id}",
    errors.getSetting,
    (input) => ({
      path: { zone_id: input.zone_id, setting_id: input.setting_id },
    }),
  );

  /** `GET /zones/{zone_id}/settings` */
  readonly listSettings = method<
    ListSettingsInput,
    ListSettingsOutput,
    Errors<"listSettings">
  >(this, "GET /zones/{zone_id}/settings", errors.listSettings, (input) => ({
    path: { zone_id: input.zone_id },
  }));

  /** `PATCH /zones/{zone_id}/settings/{setting_id}` */
  readonly updateSetting = method<
    UpdateSettingInput,
    UpdateSettingOutput,
    Errors<"updateSetting">
  >(
    this,
    "PATCH /zones/{zone_id}/settings/{setting_id}",
    errors.updateSetting,
    (input) => ({
      path: { zone_id: input.zone_id, setting_id: input.setting_id },
      body: { value: input.value },
    }),
  );

  /** `POST /zones` */
  readonly createZone = method<
    CreateZoneInput,
    CreateZoneOutput,
    Errors<"createZone">
  >(this, "POST /zones", errors.createZone, (input) => ({
    body: { account: input.account, name: input.name, type: input.type },
  }));

  /** `GET /zones/{zone_id}` */
  readonly getZone = method<GetZoneInput, GetZoneOutput, Errors<"getZone">>(
    this,
    "GET /zones/{zone_id}",
    errors.getZone,
    (input) => ({ path: { zone_id: input.zone_id } }),
  );

  /** `GET /zones` */
  readonly listZones = pagedMethod<
    ListZonesInput,
    ListZonesOutput,
    Errors<"listZones">
  >(this, "GET /zones", errors.listZones, (input) => ({
    query: {
      name: input.name,
      account: input.account,
      type: input.type,
      status: input.status,
      match: input.match,
      order: input.order,
      direction: input.direction,
      page: input.page,
      per_page: input.per_page,
    },
  }));

  /** `PATCH /zones/{zone_id}` */
  readonly updateZone = method<
    UpdateZoneInput,
    UpdateZoneOutput,
    Errors<"updateZone">
  >(this, "PATCH /zones/{zone_id}", errors.updateZone, (input) => ({
    path: { zone_id: input.zone_id },
    body: {
      paused: input.paused,
      type: input.type,
      vanity_name_servers: input.vanity_name_servers,
      plan: input.plan,
    },
  }));

  /** `DELETE /zones/{zone_id}` */
  readonly deleteZone = method<
    DeleteZoneInput,
    DeleteZoneOutput,
    Errors<"deleteZone">
  >(this, "DELETE /zones/{zone_id}", errors.deleteZone, (input) => ({
    path: { zone_id: input.zone_id },
  }));

  /** `PUT /zones/{zone_id}/activation_check` */
  readonly checkZoneActivation = method<
    CheckZoneActivationInput,
    CheckZoneActivationOutput,
    Errors<"checkZoneActivation">
  >(
    this,
    "PUT /zones/{zone_id}/activation_check",
    errors.checkZoneActivation,
    (input) => ({ path: { zone_id: input.zone_id } }),
  );
}
