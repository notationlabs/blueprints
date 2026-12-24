// Generated from the blueprints of cloudflare/workers-routing by `pok generate`. Do not edit.

import type { ErrorEntry } from "@notation/blueprints-core";
import { CloudflareClient, method, pagedMethod } from "./client.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  putCustomDomain: [
    {
      kind: "invalid input",
      code: "100112",
      status: 400,
      message:
        "The given hostname '{hostname}' does not contain the zone '{zone_name}'. Make sure the hostname is either the same as the zone, or contains it as a suffix.",
    },
    {
      kind: "invalid input",
      code: "100113",
      status: 400,
      message: "The hostname '{hostname}' is invalid. {reason}",
    },
    {
      kind: "already exists",
      code: "100116",
      status: 409,
      message:
        "Hostname '{hostname}' already in use by other custom domain. Either delete it, try a different hostname, or use the option 'override_existing_origin' to override.",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "100117",
      status: 409,
      message:
        "Hostname '{hostname}' already has externally managed DNS records (A, CNAME, etc). Delete them first or try a different hostname.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
    {
      kind: "invalid input",
      code: "100111",
      status: 400,
      message:
        "Missing hostname for the custom domain. Please provide a hostname to use for the custom domain.",
    },
    {
      kind: "invalid input",
      code: "10091",
      status: 404,
      message:
        "Missing required url parameter 'name', please check the url you are requesting is valid.",
    },
    {
      kind: "not found",
      code: "10083",
      status: 404,
      message: 'The zone "{zone_name}" does not exist on your account.',
    },
    {
      kind: "invalid input",
      code: "10082",
      status: 400,
      message:
        'Can\'t infer zone from route, please specify zone for "{hostname}"',
    },
    {
      kind: "invalid input",
      code: "100159",
      status: 400,
      message:
        "Invalid custom domain configuration: at least one of 'enabled' or 'previews_enabled' must be true.",
    },
    {
      kind: "not found",
      code: "10092",
      status: 404,
      message: "This environment does not exist on this Worker.",
    },
  ],
  getCustomDomain: [
    {
      kind: "not found",
      code: "100114",
      status: 404,
      message: "Origin '{domain_id}' not found.",
    },
  ],
  listCustomDomains: [],
  deleteCustomDomain: [
    {
      kind: "not found",
      code: "100114",
      status: 404,
      message: "Origin '{domain_id}' not found.",
    },
  ],
  createRoute: [
    {
      kind: "already exists",
      code: "10020",
      status: 409,
      message:
        "A route with the same pattern already exists{used_by}. Either delete the existing route or try a different pattern.",
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "10022", status: 400, message: "{reason}" },
    {
      kind: "invalid input",
      code: "10019",
      status: 400,
      message:
        "Cannot configure a route for a Worker which does not exist. Please ensure this Worker exists and try again.",
    },
    {
      kind: "invalid input",
      code: "10026",
      status: 400,
      message:
        "Could not parse request body. Please ensure the request is valid and try again.",
    },
  ],
  getRoute: [
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
  ],
  listRoutes: [
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  replaceRoute: [
    {
      kind: "not found",
      code: "10009",
      status: 404,
      message: "The route you are trying to access does not exist.",
    },
    {
      kind: "already exists",
      code: "10020",
      status: 409,
      message:
        "A route with the same pattern already exists{used_by}. Either delete the existing route or try a different pattern.",
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "10022", status: 400, message: "{reason}" },
    {
      kind: "invalid input",
      code: "10019",
      status: 400,
      message:
        "Cannot configure a route for a Worker which does not exist. Please ensure this Worker exists and try again.",
    },
    {
      kind: "invalid input",
      code: "10026",
      status: 400,
      message:
        "Could not parse request body. Please ensure the request is valid and try again.",
    },
  ],
  deleteRoute: [
    {
      kind: "not found",
      code: "10009",
      status: 404,
      message: "The route you are trying to access does not exist.",
    },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `putCustomDomain`. */
export type PutCustomDomainInput = {
  account_id: string;
  hostname: string;
  service: string;
  zone_id?: string;
  zone_name?: string;
  environment?: string;
  enabled?: boolean;
  previews_enabled?: boolean;
  override_existing_origin?: boolean;
  override_existing_dns_record?: boolean;
};

/** What the method `putCustomDomain` returns. */
export type PutCustomDomainOutput = {
  id: string;
  hostname: string;
  service: string;
  zone_id: string;
  zone_name: string;
  environment: string;
  enabled: boolean;
  previews_enabled: boolean;
  cert_id: string;
};

/** The input of the method `getCustomDomain`. */
export type GetCustomDomainInput = { account_id: string; domain_id: string };

/** What the method `getCustomDomain` returns. */
export type GetCustomDomainOutput = {
  id: string;
  hostname: string;
  service: string;
  zone_id: string;
  zone_name: string;
  environment: string;
  enabled: boolean;
  previews_enabled: boolean;
  cert_id: string;
};

/** The input of the method `listCustomDomains`. */
export type ListCustomDomainsInput = {
  account_id: string;
  hostname?: string;
  service?: string;
  zone_id?: string;
  zone_name?: string;
  environment?: string;
  enabled?: boolean;
  previews_enabled?: boolean;
  page?: number;
  per_page?: number;
};

/** What the method `listCustomDomains` returns. */
export type ListCustomDomainsOutput = {
  result: Array<{
    id: string;
    hostname: string;
    service: string;
    zone_id: string;
    zone_name: string;
    environment: string;
    enabled: boolean;
    previews_enabled: boolean;
    cert_id: string;
  }>;
  result_info: {
    page: number;
    per_page: number;
    count: number;
    total_count: number;
  };
};

/** The input of the method `deleteCustomDomain`. */
export type DeleteCustomDomainInput = { account_id: string; domain_id: string };

/** What the method `deleteCustomDomain` returns. */
export type DeleteCustomDomainOutput = unknown;

/** The input of the method `createRoute`. */
export type CreateRouteInput = {
  zone_id: string;
  pattern: string;
  script?: string;
  request_limit_fail_open?: boolean;
};

/** What the method `createRoute` returns. */
export type CreateRouteOutput = {
  id: string;
  pattern: string;
  script: string | null;
  request_limit_fail_open: boolean;
};

/** The input of the method `getRoute`. */
export type GetRouteInput = { zone_id: string; route_id: string };

/** What the method `getRoute` returns. */
export type GetRouteOutput = {
  id: string;
  pattern: string;
  script: string | null;
  request_limit_fail_open: boolean;
};

/** The input of the method `listRoutes`. */
export type ListRoutesInput = { zone_id: string };

/** What the method `listRoutes` returns. */
export type ListRoutesOutput = Array<{
  id: string;
  pattern: string;
  script: string | null;
  request_limit_fail_open: boolean;
}>;

/** The input of the method `replaceRoute`. */
export type ReplaceRouteInput = {
  zone_id: string;
  route_id: string;
  pattern: string;
  script?: string;
  request_limit_fail_open?: boolean;
};

/** What the method `replaceRoute` returns. */
export type ReplaceRouteOutput = {
  id: string;
  pattern: string;
  script: string | null;
  request_limit_fail_open: boolean;
};

/** The input of the method `deleteRoute`. */
export type DeleteRouteInput = { zone_id: string; route_id: string };

/** What the method `deleteRoute` returns. */
export type DeleteRouteOutput = { id: string };

/**
 * A client of Cloudflare Workers Routing. Each method makes one call, as `call` from the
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
export class WorkersRouting extends CloudflareClient {
  /** `PUT /accounts/{account_id}/workers/domains` */
  readonly putCustomDomain = method<
    PutCustomDomainInput,
    PutCustomDomainOutput,
    Errors<"putCustomDomain">
  >(
    this,
    "PUT /accounts/{account_id}/workers/domains",
    errors.putCustomDomain,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        hostname: input.hostname,
        service: input.service,
        zone_id: input.zone_id,
        zone_name: input.zone_name,
        environment: input.environment,
        enabled: input.enabled,
        previews_enabled: input.previews_enabled,
        override_existing_origin: input.override_existing_origin,
        override_existing_dns_record: input.override_existing_dns_record,
      },
    }),
  );

  /** `GET /accounts/{account_id}/workers/domains/{domain_id}` */
  readonly getCustomDomain = method<
    GetCustomDomainInput,
    GetCustomDomainOutput,
    Errors<"getCustomDomain">
  >(
    this,
    "GET /accounts/{account_id}/workers/domains/{domain_id}",
    errors.getCustomDomain,
    (input) => ({
      path: { account_id: input.account_id, domain_id: input.domain_id },
    }),
  );

  /** `GET /accounts/{account_id}/workers/domains` */
  readonly listCustomDomains = pagedMethod<
    ListCustomDomainsInput,
    ListCustomDomainsOutput,
    Errors<"listCustomDomains">
  >(
    this,
    "GET /accounts/{account_id}/workers/domains",
    errors.listCustomDomains,
    (input) => ({
      path: { account_id: input.account_id },
      query: {
        hostname: input.hostname,
        service: input.service,
        zone_id: input.zone_id,
        zone_name: input.zone_name,
        environment: input.environment,
        enabled: input.enabled,
        previews_enabled: input.previews_enabled,
        page: input.page,
        per_page: input.per_page,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/workers/domains/{domain_id}` */
  readonly deleteCustomDomain = method<
    DeleteCustomDomainInput,
    DeleteCustomDomainOutput,
    Errors<"deleteCustomDomain">
  >(
    this,
    "DELETE /accounts/{account_id}/workers/domains/{domain_id}",
    errors.deleteCustomDomain,
    (input) => ({
      path: { account_id: input.account_id, domain_id: input.domain_id },
    }),
  );

  /** `POST /zones/{zone_id}/workers/routes` */
  readonly createRoute = method<
    CreateRouteInput,
    CreateRouteOutput,
    Errors<"createRoute">
  >(
    this,
    "POST /zones/{zone_id}/workers/routes",
    errors.createRoute,
    (input) => ({
      path: { zone_id: input.zone_id },
      body: {
        pattern: input.pattern,
        script: input.script,
        request_limit_fail_open: input.request_limit_fail_open,
      },
    }),
  );

  /** `GET /zones/{zone_id}/workers/routes/{route_id}` */
  readonly getRoute = method<GetRouteInput, GetRouteOutput, Errors<"getRoute">>(
    this,
    "GET /zones/{zone_id}/workers/routes/{route_id}",
    errors.getRoute,
    (input) => ({ path: { zone_id: input.zone_id, route_id: input.route_id } }),
  );

  /** `GET /zones/{zone_id}/workers/routes` */
  readonly listRoutes = method<
    ListRoutesInput,
    ListRoutesOutput,
    Errors<"listRoutes">
  >(
    this,
    "GET /zones/{zone_id}/workers/routes",
    errors.listRoutes,
    (input) => ({ path: { zone_id: input.zone_id } }),
  );

  /** `PUT /zones/{zone_id}/workers/routes/{route_id}` */
  readonly replaceRoute = method<
    ReplaceRouteInput,
    ReplaceRouteOutput,
    Errors<"replaceRoute">
  >(
    this,
    "PUT /zones/{zone_id}/workers/routes/{route_id}",
    errors.replaceRoute,
    (input) => ({
      path: { zone_id: input.zone_id, route_id: input.route_id },
      body: {
        pattern: input.pattern,
        script: input.script,
        request_limit_fail_open: input.request_limit_fail_open,
      },
    }),
  );

  /** `DELETE /zones/{zone_id}/workers/routes/{route_id}` */
  readonly deleteRoute = method<
    DeleteRouteInput,
    DeleteRouteOutput,
    Errors<"deleteRoute">
  >(
    this,
    "DELETE /zones/{zone_id}/workers/routes/{route_id}",
    errors.deleteRoute,
    (input) => ({ path: { zone_id: input.zone_id, route_id: input.route_id } }),
  );
}
