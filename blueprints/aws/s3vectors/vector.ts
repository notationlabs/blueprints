// Generated from vector.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

export type AwsDocument =
  | null
  | boolean
  | number
  | string
  | AwsDocument[]
  | { [key: string]: AwsDocument };

/** The S3 Vectors vector, with the fields of all of its calls. */
export type Vector = {
  indexArn: string;
  key: string;
  data?: { float32?: Array<number> };
  metadata?: Record<string, AwsDocument>;
};
