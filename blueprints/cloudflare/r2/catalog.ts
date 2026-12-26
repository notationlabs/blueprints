// Generated from catalog.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  status: ["active", "inactive"],
  jurisdiction: ["default", "fedramp"],
  credential_status: ["present", "absent"],
} as const;

/** The values of `status`. */
export type CatalogStatus = (typeof values.status)[number];

/** The values of `jurisdiction`. */
export type CatalogJurisdiction = (typeof values.jurisdiction)[number];

/** The values of `credential_status`. */
export type CatalogCredentialStatus = (typeof values.credential_status)[number];

/** The Basin Catalog, with the fields of all of its calls. */
export type Catalog = {
  account_id: string;
  bucket_name: string;
  id?: string;
  name?: string;
  catalog_uri?: string;
  status?: CatalogStatus;
  jurisdiction?: CatalogJurisdiction;
  credential?: { token?: string };
  credential_status?: CatalogCredentialStatus;
  maintenance_config?: {
    interval?: string;
    compaction?: { state?: string; target_size_mb?: string };
    snapshot_expiration?: {
      state?: string;
      min_snapshots_to_keep?: number;
      max_snapshot_age?: string;
    };
  };
};
