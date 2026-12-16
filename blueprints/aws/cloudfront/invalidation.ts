// Generated from invalidation.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The CloudFront invalidation, with the fields of all of its calls. */
export type Invalidation = {
  DistributionId: string;
  Id: string;
  Status?: string;
  CreateTime?: Date;
  Paths?: { Quantity?: number; Items?: Array<string> };
  CallerReference?: string;
};
