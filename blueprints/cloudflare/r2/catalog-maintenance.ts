// Generated from catalog-maintenance.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  credential_status: ["present", "absent"],
  credential_probe_status: ["valid", "invalid", "absent"],
  "compaction.state": ["enabled", "disabled"],
  "compaction.target_size_mb": ["64", "128", "256", "512"],
  "snapshot_expiration.state": ["enabled", "disabled"],
} as const;

/** The values of `credential_status`. */
export type CatalogMaintenanceCredentialStatus =
  (typeof values.credential_status)[number];

/** The values of `credential_probe_status`. */
export type CatalogMaintenanceCredentialProbeStatus =
  (typeof values.credential_probe_status)[number];

/** The values of `compaction.state`. */
export type CatalogMaintenanceCompactionState =
  (typeof values)["compaction.state"][number];

/** The values of `compaction.target_size_mb`. */
export type CatalogMaintenanceCompactionTargetSizeMb =
  (typeof values)["compaction.target_size_mb"][number];

/** The values of `snapshot_expiration.state`. */
export type CatalogMaintenanceSnapshotExpirationState =
  (typeof values)["snapshot_expiration.state"][number];

/** The Basin Catalog maintenance, with the fields of all of its calls. */
export type CatalogMaintenance = {
  account_id: string;
  bucket_name: string;
  token?: string;
  credential_status?: CatalogMaintenanceCredentialStatus;
  credential_probe_status?: CatalogMaintenanceCredentialProbeStatus;
  compaction?: {
    state?: CatalogMaintenanceCompactionState;
    target_size_mb?: CatalogMaintenanceCompactionTargetSizeMb;
  };
  snapshot_expiration?: {
    state?: CatalogMaintenanceSnapshotExpirationState;
    max_snapshot_age?: string;
    min_snapshots_to_keep?: number;
  };
  interval?: string;
};
