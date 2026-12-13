// Generated from connection-function.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "ConnectionFunctionConfig.Runtime": [
    "cloudfront-js-1.0",
    "cloudfront-js-2.0",
  ],
} as const;

/** The values of `ConnectionFunctionConfig.Runtime`. */
export type ConnectionFunctionConfigRuntime =
  (typeof values)["ConnectionFunctionConfig.Runtime"][number];

/** The CloudFront connection function, with the fields of all of its calls. */
export type ConnectionFunction = {
  Id: string;
  Name?: string;
  Arn?: string;
  ConnectionFunctionConfig?: {
    Comment?: string;
    Runtime?: ConnectionFunctionConfigRuntime;
    KeyValueStoreAssociations?: {
      Quantity?: number;
      Items?: Array<{ KeyValueStoreARN?: string }>;
    };
  };
  ConnectionFunctionCode?: Uint8Array;
  Tags?: { Items?: Array<{ Key?: string; Value?: string }> };
  Status?: string;
  CreatedTime?: Date;
  LastModifiedTime?: Date;
  ETag?: string;
};
