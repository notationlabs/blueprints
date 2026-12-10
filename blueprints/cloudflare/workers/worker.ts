// Generated from worker.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "observability.traces.propagation_policy": ["authenticated", "accept"],
  "previews_base_config.observability.traces.propagation_policy": [
    "authenticated",
    "accept",
  ],
  "previews_base_config.placement.mode": ["smart", "targeted"],
} as const;

/** The values of `observability.traces.propagation_policy`. */
export type WorkerObservabilityTracesPropagationPolicy =
  (typeof values)["observability.traces.propagation_policy"][number];

/** The values of `previews_base_config.observability.traces.propagation_policy`. */
export type WorkerPreviewsBaseConfigObservabilityTracesPropagationPolicy =
  (typeof values)["previews_base_config.observability.traces.propagation_policy"][number];

/** The values of `previews_base_config.placement.mode`. */
export type WorkerPreviewsBaseConfigPlacementMode =
  (typeof values)["previews_base_config.placement.mode"][number];

/** The Worker, with the fields of all of its calls. */
export type Worker = {
  account_id: string;
  id: string;
  name?: string;
  subdomain?: {
    enabled?: boolean;
    preview_url_suffix?: string;
    previews_enabled?: boolean;
    url?: string;
  };
  logpush?: boolean;
  observability?: {
    enabled?: boolean;
    head_sampling_rate?: number;
    issues?: { enabled?: boolean };
    logs?: {
      destinations?: Array<string>;
      enabled?: boolean;
      head_sampling_rate?: number;
      invocation_logs?: boolean;
      persist?: boolean;
    };
    redact_query_string?: boolean;
    traces?: {
      destinations?: Array<string>;
      enabled?: boolean;
      head_sampling_rate?: number;
      persist?: boolean;
      propagation_policy?: WorkerObservabilityTracesPropagationPolicy;
    };
  };
  tail_consumers?: Array<{ name?: string; service?: string }>;
  tags?: Array<string>;
  previews_base_config?: {
    cache_options?: { cross_version_cache?: boolean; enabled?: boolean };
    env?: Record<string, { type?: string }>;
    limits?: { cpu_ms?: number; subrequests?: number };
    logpush?: boolean;
    observability?: {
      enabled?: boolean;
      head_sampling_rate?: number;
      issues?: { enabled?: boolean };
      logs?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        invocation_logs?: boolean;
        persist?: boolean;
      };
      redact_query_string?: boolean;
      traces?: {
        destinations?: Array<string>;
        enabled?: boolean;
        head_sampling_rate?: number;
        persist?: boolean;
        propagation_policy?: WorkerPreviewsBaseConfigObservabilityTracesPropagationPolicy;
      };
    };
    placement?: {
      mode?: WorkerPreviewsBaseConfigPlacementMode;
      region?: string;
      hostname?: string;
      host?: string;
      target?: Array<{ region?: string; hostname?: string; host?: string }>;
    };
    tail_consumers?: Array<{ name?: string }>;
  };
  references?: {
    dispatch_namespace_outbounds?: Array<{
      namespace_id?: string;
      namespace_name?: string;
      worker_id?: string;
      worker_name?: string;
    }>;
    domains?: Array<{
      certificate_id?: string;
      hostname?: string;
      id?: string;
      zone_id?: string;
      zone_name?: string;
    }>;
    durable_objects?: Array<{
      namespace_id?: string;
      namespace_name?: string;
      worker_id?: string;
      worker_name?: string;
    }>;
    queues?: Array<{
      queue_consumer_id?: string;
      queue_id?: string;
      queue_name?: string;
    }>;
    workers?: Array<{ id?: string; name?: string }>;
  };
  created_on?: string;
  updated_on?: string;
  deployed_on?: string;
  schedules?: Array<{
    cron?: string;
    created_on?: string;
    modified_on?: string;
  }>;
};
