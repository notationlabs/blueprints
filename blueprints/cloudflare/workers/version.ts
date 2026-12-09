// Generated from version.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "bindings[].type": [
    "ai",
    "ai_search",
    "ai_search_namespace",
    "messaging",
    "analytics_engine",
    "artifacts",
    "assets",
    "browser",
    "d1",
    "data_blob",
    "dispatch_namespace",
    "durable_object_namespace",
    "hyperdrive",
    "inherit",
    "images",
    "json",
    "kv_namespace",
    "media",
    "mtls_certificate",
    "plain_text",
    "pipelines",
    "k2",
    "queue",
    "ratelimit",
    "r2_bucket",
    "secret_text",
    "send_email",
    "service",
    "text_blob",
    "vectorize",
    "version_metadata",
    "secrets_store_secret",
    "flagship",
    "secret_key",
    "workflow",
    "wasm_module",
    "vpc_service",
    "vpc_network",
    "worker_loader",
  ],
  "bindings[].jurisdiction": ["eu", "fedramp", "fedramp-high", "us"],
  "bindings[].format": ["raw", "pkcs8", "spki", "jwk"],
  "bindings[].usages": [
    "encrypt",
    "decrypt",
    "sign",
    "verify",
    "deriveKey",
    "deriveBits",
    "wrapKey",
    "unwrapKey",
  ],
  "bindings[].identity": ["runtime-email-alpha"],
  "exports[].state": [
    "created",
    "deleted",
    "renamed",
    "transferred",
    "expecting-transfer",
  ],
  "exports[].type": ["worker", "durable-object"],
  "exports[].storage": ["sqlite", "legacy-kv"],
  "assets.config.html_handling": [
    "auto-trailing-slash",
    "force-trailing-slash",
    "drop-trailing-slash",
    "none",
  ],
  "assets.config.not_found_handling": [
    "none",
    "404-page",
    "single-page-application",
  ],
  "placement.mode": ["smart", "targeted"],
} as const;

/** The values of `bindings[].type`. */
export type VersionBindingsType = (typeof values)["bindings[].type"][number];

/** The values of `bindings[].jurisdiction`. */
export type VersionBindingsJurisdiction =
  (typeof values)["bindings[].jurisdiction"][number];

/** The values of `bindings[].format`. */
export type VersionBindingsFormat =
  (typeof values)["bindings[].format"][number];

/** The values of `bindings[].usages`. */
export type VersionBindingsUsages =
  (typeof values)["bindings[].usages"][number];

/** The values of `bindings[].identity`. */
export type VersionBindingsIdentity =
  (typeof values)["bindings[].identity"][number];

/** The values of `exports[].state`. */
export type VersionExportsState = (typeof values)["exports[].state"][number];

/** The values of `exports[].type`. */
export type VersionExportsType = (typeof values)["exports[].type"][number];

/** The values of `exports[].storage`. */
export type VersionExportsStorage =
  (typeof values)["exports[].storage"][number];

/** The values of `assets.config.html_handling`. */
export type VersionAssetsConfigHtmlHandling =
  (typeof values)["assets.config.html_handling"][number];

/** The values of `assets.config.not_found_handling`. */
export type VersionAssetsConfigNotFoundHandling =
  (typeof values)["assets.config.not_found_handling"][number];

/** The values of `placement.mode`. */
export type VersionPlacementMode = (typeof values)["placement.mode"][number];

/** The Worker version, with the fields of all of its calls. */
export type Version = {
  account_id: string;
  worker_id: string;
  id: string;
  number?: number;
  annotations?: {
    "workers/message"?: string;
    "workers/tag"?: string;
    "workers/triggered_by"?: string;
  };
  compatibility_date?: string;
  compatibility_flags?: Array<string>;
  main_module?: string;
  modules?: Array<{
    content_base64?: string;
    content_type?: string;
    name?: string;
  }>;
  bindings?: Array<{
    type?: VersionBindingsType;
    name?: string;
    instance_name?: string;
    namespace?: string;
    dataset?: string;
    database_id?: string;
    id?: string;
    part?: string;
    outbound?: {
      params?: Array<{ name?: string }>;
      worker?: { entrypoint?: string; environment?: string; service?: string };
    };
    class_name?: string;
    dispatch_namespace?: string;
    environment?: string;
    namespace_id?: string;
    script_name?: string;
    old_name?: string;
    version_id?: string;
    certificate_id?: string;
    text?: string;
    json?: unknown;
    pipeline?: string;
    stream?: string;
    queue_name?: string;
    simple?: { limit?: number; mitigation_timeout?: number; period?: number };
    bucket_name?: string;
    jurisdiction?: VersionBindingsJurisdiction;
    allowed_destination_addresses?: Array<string>;
    allowed_sender_addresses?: Array<string>;
    destination_address?: string;
    entrypoint?: string;
    service?: string;
    index_name?: string;
    secret_name?: string;
    store_id?: string;
    app_id?: string;
    algorithm?: unknown;
    format?: VersionBindingsFormat;
    key_base64?: string;
    key_jwk?: unknown;
    usages?: Array<VersionBindingsUsages>;
    workflow_name?: string;
    service_id?: string;
    identity?: VersionBindingsIdentity;
    network_id?: string;
    tunnel_id?: string;
  }>;
  exports?: Record<
    string,
    {
      cache?: { enabled?: boolean };
      state?: VersionExportsState;
      type?: VersionExportsType;
      container?: string;
      storage?: VersionExportsStorage;
      renamed_to?: string;
      transferred_to?: string;
      transfer_from?: string;
    }
  >;
  containers?: Array<{ class_name?: string; name?: string }>;
  migrations?: {
    new_tag?: string;
    old_tag?: string;
    deleted_classes?: Array<string>;
    new_classes?: Array<string>;
    new_sqlite_classes?: Array<string>;
    renamed_classes?: Array<{ from?: string; to?: string }>;
    transferred_classes?: Array<{
      from?: string;
      from_script?: string;
      to?: string;
    }>;
    steps?: Array<{
      deleted_classes?: Array<string>;
      new_classes?: Array<string>;
      new_sqlite_classes?: Array<string>;
      renamed_classes?: Array<{ from?: string; to?: string }>;
      transferred_classes?: Array<{
        from?: string;
        from_script?: string;
        to?: string;
      }>;
    }>;
  };
  assets?: {
    config?: {
      base_path?: string;
      html_handling?: VersionAssetsConfigHtmlHandling;
      not_found_handling?: VersionAssetsConfigNotFoundHandling;
      run_worker_first?: unknown;
    };
    jwt?: string;
  };
  placement?: {
    mode?: VersionPlacementMode;
    region?: string;
    hostname?: string;
    host?: string;
    target?: Array<{ region?: string; hostname?: string; host?: string }>;
  };
  limits?: { cpu_ms?: number; subrequests?: number };
  cache_options?: { cross_version_cache?: boolean; enabled?: boolean };
  package_dependencies?: Array<{
    installedVersion?: string;
    name?: string;
    packageJsonVersion?: string;
  }>;
  migration_tag?: string;
  created_on?: string;
  author_email?: string;
  author_id?: string;
  source?: string;
  startup_time_ms?: number;
  urls?: Array<string>;
};
