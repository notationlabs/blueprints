// Generated from permission.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = { FunctionUrlAuthType: ["NONE", "AWS_IAM"] } as const;

/** The values of `FunctionUrlAuthType`. */
export type PermissionFunctionUrlAuthType =
  (typeof values.FunctionUrlAuthType)[number];

/** The Lambda permission, with the fields of all of its calls. */
export type Permission = {
  FunctionName: string;
  Qualifier: string;
  StatementId: string;
  Action?: string;
  Principal?: string;
  SourceArn?: string;
  SourceAccount?: string;
  EventSourceToken?: string;
  PrincipalOrgID?: string;
  FunctionUrlAuthType?: PermissionFunctionUrlAuthType;
  InvokedViaFunctionUrl?: boolean;
  Statement?: string;
  RevisionId?: string;
};
