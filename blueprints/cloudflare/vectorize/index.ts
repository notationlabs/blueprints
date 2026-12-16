// Generated from index.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "config.metric": ["cosine", "euclidean", "dot-product"],
  "config.preset": [
    "@cf/baai/bge-small-en-v1.5",
    "@cf/baai/bge-base-en-v1.5",
    "@cf/baai/bge-large-en-v1.5",
    "openai/text-embedding-ada-002",
    "cohere/embed-multilingual-v2.0",
  ],
} as const;

/** The values of `config.metric`. */
export type IndexConfigMetric = (typeof values)["config.metric"][number];

/** The values of `config.preset`. */
export type IndexConfigPreset = (typeof values)["config.preset"][number];

/** The Vectorize index, with the fields of all of its calls. */
export type Index = {
  account_id: string;
  name: string;
  description?: string;
  config?: {
    dimensions?: number;
    metric?: IndexConfigMetric;
    preset?: IndexConfigPreset;
  };
  created_on?: string;
  modified_on?: string;
  vectorCount?: number;
  processedUpToMutation?: string;
  processedUpToDatetime?: string;
};
