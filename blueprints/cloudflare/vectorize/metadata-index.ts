// Generated from metadata-index.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  indexType: [
    "string",
    "number",
    "boolean",
    "String",
    "Number",
    "Bool",
    "Boolean",
    "num",
    "bool",
  ],
} as const;

/** The values of `indexType`. */
export type MetadataIndexIndexType = (typeof values.indexType)[number];

/** The Vectorize metadata index, with the fields of all of its calls. */
export type MetadataIndex = {
  account_id: string;
  index_name: string;
  propertyName: string;
  indexType?: MetadataIndexIndexType;
};
