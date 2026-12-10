// Generated from registry.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = { kind: ["ECR", "DockerHub", "GAR", "default"] } as const;

/** The values of `kind`. */
export type ImageRegistryKind = (typeof values.kind)[number];

/** The Containers image registry, with the fields of all of its calls. */
export type ImageRegistry = {
  account_id: string;
  domain: string;
  kind?: ImageRegistryKind;
  auth?: {
    public_credential?: string;
    private_credential?: { store_id?: string; secret_name?: string };
  };
  created_at?: string;
};
