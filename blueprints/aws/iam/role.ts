// Generated from role.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "PermissionsBoundary.PermissionsBoundaryType": ["Policy"],
} as const;

/** The values of `PermissionsBoundary.PermissionsBoundaryType`. */
export type RolePermissionsBoundaryPermissionsBoundaryType =
  (typeof values)["PermissionsBoundary.PermissionsBoundaryType"][number];

/** The IAM role, with the fields of all of its calls. */
export type Role = {
  RoleName: string;
  Path?: string;
  AssumeRolePolicyDocument?: string;
  Description?: string;
  MaxSessionDuration?: number;
  MaxSigninSessionDuration?: number;
  PermissionsBoundary?: {
    PermissionsBoundaryArn?: string;
    PermissionsBoundaryType?: RolePermissionsBoundaryPermissionsBoundaryType;
  };
  Tags?: Array<{ Key?: string; Value?: string }>;
  Arn?: string;
  RoleId?: string;
  CreateDate?: Date;
  SourceRoleTemplate?: { TemplateArn?: string; TemplateMinorVersion?: number };
  RoleLastUsed?: { LastUsedDate?: Date; Region?: string };
};
