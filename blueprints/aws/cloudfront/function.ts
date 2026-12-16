// Generated from function.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "FunctionConfig.Runtime": ["cloudfront-js-1.0", "cloudfront-js-2.0"],
} as const;

/** The values of `FunctionConfig.Runtime`. */
export type FunctionConfigRuntime =
  (typeof values)["FunctionConfig.Runtime"][number];

/** The CloudFront function, with the fields of all of its calls. */
export type Function = {
  Name: string;
  Arn?: string;
  FunctionConfig?: {
    Comment?: string;
    Runtime?: FunctionConfigRuntime;
    KeyValueStoreAssociations?: {
      Quantity?: number;
      Items?: Array<{ KeyValueStoreARN?: string }>;
    };
  };
  FunctionCode?: Uint8Array;
  Tags?: { Items?: Array<{ Key?: string; Value?: string }> };
  Status?: string;
  CreatedTime?: Date;
  LastModifiedTime?: Date;
  ETag?: string;
};
