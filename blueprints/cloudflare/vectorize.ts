// Generated from the blueprints of cloudflare/vectorize by `pok generate`. Do not edit.

import type { ErrorEntry } from "@notation/blueprints-core";
import { CloudflareClient, method } from "./client.ts";
import type * as index from "./vectorize/index.ts";
import type * as metadataIndex from "./vectorize/metadata-index.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  createIndex: [
    {
      kind: "invalid input",
      code: "3001",
      status: 400,
      message: 'vectorize.index.invalid_name - Index name ""',
    },
    {
      kind: "invalid input",
      code: "3001",
      status: 400,
      message: 'vectorize.index.invalid_name - Index name "{name}"',
    },
    {
      kind: "invalid input",
      code: "3001",
      status: 400,
      message: 'vectorize.index.invalid_name - Index name "{name}" too long',
    },
    {
      kind: "invalid input",
      code: "3003",
      status: 400,
      message: "vectorize.index.invalid_config - Config must be provided",
    },
    {
      kind: "invalid input",
      code: "3003",
      status: 400,
      message:
        "vectorize.index.invalid_config - Dimensions must be a positive integer",
    },
    {
      kind: "invalid input",
      code: "3003",
      status: 400,
      message:
        "vectorize.index.invalid_config - Dimensions must be in range: [32, 1536]",
    },
    {
      kind: "invalid input",
      code: "3003",
      status: 400,
      message:
        "vectorize.index.invalid_config - For an optimal trained index, vector dimensions {dimensions} is not supported",
    },
    {
      kind: "invalid input",
      code: "3003",
      status: 400,
      message: 'vectorize.index.invalid_config - Unknown metric ""',
    },
    {
      kind: "invalid input",
      code: "3003",
      status: 400,
      message: 'vectorize.index.invalid_config - Unknown metric "{metric}"',
    },
    {
      kind: "invalid input",
      code: "3003",
      status: 400,
      message: 'vectorize.index.invalid_config - Unknown preset "{preset}"',
    },
    {
      kind: "invalid input",
      code: "3001",
      status: 400,
      message: 'vectorize.index.invalid_name - Index name "{name}"{detail}',
    },
    {
      kind: "already exists",
      code: "3002",
      status: 409,
      message: 'vectorize.index.duplicate_name - Index name "{name}"',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "3003",
      status: 400,
      message: "vectorize.index.invalid_config - {reason}",
    },
  ],
  getIndex: [
    {
      kind: "not found",
      code: "3000",
      status: 404,
      message: 'vectorize.index.not_found - Index name "{index_name}"',
    },
    {
      kind: "not found",
      code: "3005",
      status: 410,
      message: 'vectorize.index.deleted - Index name "{index_name}"',
    },
  ],
  listIndexes: [],
  getIndexInfo: [
    {
      kind: "not found",
      code: "3000",
      status: 404,
      message: 'vectorize.index.not_found - Index name "{index_name}"',
    },
    {
      kind: "not found",
      code: "3005",
      status: 410,
      message: 'vectorize.index.deleted - Index name "{index_name}"',
    },
  ],
  deleteIndex: [
    {
      kind: "not found",
      code: "3000",
      status: 404,
      message: 'vectorize.index.not_found - Index name "{index_name}"',
    },
    {
      kind: "not found",
      code: "3005",
      status: 410,
      message: 'vectorize.index.deleted - Index name "{index_name}"',
    },
  ],
  createMetadataIndex: [
    {
      kind: "invalid input",
      code: "40026",
      status: 400,
      message:
        "Failed to deserialize the JSON body into the target type: missing field `propertyName` at line 1 column {column}",
    },
    {
      kind: "invalid input",
      code: "40026",
      status: 400,
      message:
        "Failed to parse the request body as JSON: propertyName: {reason} at line 1 column {column}",
    },
    {
      kind: "invalid input",
      code: "40024",
      status: 400,
      message: "invalid metadata index name; cannot start with a $",
    },
    {
      kind: "invalid input",
      code: "40024",
      status: 400,
      message:
        'invalid metadata index name; cannot contain " (the double-quote character)',
    },
    {
      kind: "invalid input",
      code: "40024",
      status: 400,
      message: "invalid metadata index name; cannot begin nor end with a dot",
    },
    {
      kind: "invalid input",
      code: "40024",
      status: 400,
      message:
        "invalid metadata index name; cannot contain more than one dot; metadata can be indexed with one level of nesting at most",
    },
    {
      kind: "invalid input",
      code: "40026",
      status: 400,
      message:
        "Failed to deserialize the JSON body into the target type: missing field `indexType` at line 1 column {column}",
    },
    {
      kind: "invalid input",
      code: "40026",
      status: 400,
      message:
        "Failed to parse the request body as JSON: indexType: {reason} at line 1 column {column}",
    },
    {
      kind: "invalid input",
      code: "40026",
      status: 400,
      message:
        "Failed to deserialize the JSON body into the target type: indexType: unknown variant `integer`, expected one of `String`, `string`, `Number`, `num`, `number`, `Bool`, `Boolean`, `bool`, `boolean` at line 1 column {column}",
    },
    {
      kind: "invalid input",
      code: "40002",
      status: 400,
      message:
        "invalid metadata index name; length in bytes must be > 0 and <= 512",
    },
    {
      kind: "quota",
      code: "40003",
      status: 400,
      message: "max number of metadata indexes reached",
    },
    {
      kind: "already exists",
      code: "40004",
      status: 400,
      message: "metadata index already exists for this name",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40024",
      status: 400,
      message: "invalid metadata index name; {reason}",
    },
    {
      kind: "invalid input",
      code: "40026",
      status: 400,
      message: "Failed to {reason}",
    },
    {
      kind: "not found",
      code: "3000",
      status: 404,
      message: 'vectorize.index.not_found - Index name "{index_name}"',
    },
    {
      kind: "not found",
      code: "3005",
      status: 410,
      message: 'vectorize.index.deleted - Index name "{index_name}"',
    },
  ],
  listMetadataIndexes: [
    {
      kind: "not found",
      code: "3000",
      status: 404,
      message: 'vectorize.index.not_found - Index name "{index_name}"',
    },
    {
      kind: "not found",
      code: "3005",
      status: 410,
      message: 'vectorize.index.deleted - Index name "{index_name}"',
    },
  ],
  deleteMetadataIndex: [
    {
      kind: "invalid input",
      code: "40026",
      status: 400,
      message:
        "Failed to deserialize the JSON body into the target type: missing field `propertyName` at line 1 column {column}",
    },
    {
      kind: "invalid input",
      code: "40026",
      status: 400,
      message:
        "Failed to parse the request body as JSON: propertyName: {reason} at line 1 column {column}",
    },
    {
      kind: "invalid input",
      code: "40002",
      status: 400,
      message:
        "invalid metadata index name; length in bytes must be > 0 and <= 512",
    },
    {
      kind: "not found",
      code: "40005",
      status: 400,
      message: "metadata index with name={propertyName} does not exist",
    },
    {
      kind: "invalid input",
      code: "40026",
      status: 400,
      message: "Failed to {reason}",
    },
    {
      kind: "not found",
      code: "3000",
      status: 404,
      message: 'vectorize.index.not_found - Index name "{index_name}"',
    },
    {
      kind: "not found",
      code: "3005",
      status: 410,
      message: 'vectorize.index.deleted - Index name "{index_name}"',
    },
  ],
  insertVectors: [
    {
      kind: "invalid input",
      code: "40023",
      status: 400,
      message:
        "failed to parse insert vectors request in ndjson format: line Some({line}) was not expected format",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "40040",
      status: 404,
      message: "The index was not found",
    },
    { kind: "not found", code: "40027", status: 410, message: "index deleted" },
    {
      kind: "invalid input",
      code: "40008",
      status: 400,
      message: "id too long; max is 64 bytes, got {bytes} bytes",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40012",
      status: 400,
      message:
        'invalid vector for id="{id}", expected {expected} dimensions, and got {actual} dimensions;',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40013",
      status: 400,
      message:
        'namespace too long for vector id="{id}"; max is 64 bytes, got {bytes} bytes',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40014",
      status: 400,
      message:
        "vector id is required when adding a vector; vector index={index} is lacking an id",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40016",
      status: 400,
      message:
        'oversized metadata for vector id="{id}"; the compact JSON representation of the metadata must not exceed 10240 bytes, got {bytes} bytes',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40018",
      status: 400,
      message:
        'invalid metadata for vector id="{id}"; object keys cannot be empty, start with $, contain . or ", and must be under the max length of 512 bytes',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40020",
      status: 400,
      message: "too many vectors in request; max is 5000, got {count}",
    },
    {
      kind: "invalid input",
      code: "40023",
      status: 400,
      message:
        "failed to parse {operation} vectors request in ndjson format: line Some({line}) was not expected format",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40048",
      status: 400,
      message: "Invalid Query Parameter",
      callMayHaveApplied: false,
    },
  ],
  upsertVectors: [
    {
      kind: "invalid input",
      code: "40023",
      status: 400,
      message:
        "failed to parse upsert vectors request in ndjson format: line Some({line}) was not expected format",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "40040",
      status: 404,
      message: "The index was not found",
    },
    { kind: "not found", code: "40027", status: 410, message: "index deleted" },
    {
      kind: "invalid input",
      code: "40008",
      status: 400,
      message: "id too long; max is 64 bytes, got {bytes} bytes",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40012",
      status: 400,
      message:
        'invalid vector for id="{id}", expected {expected} dimensions, and got {actual} dimensions;',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40013",
      status: 400,
      message:
        'namespace too long for vector id="{id}"; max is 64 bytes, got {bytes} bytes',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40014",
      status: 400,
      message:
        "vector id is required when adding a vector; vector index={index} is lacking an id",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40016",
      status: 400,
      message:
        'oversized metadata for vector id="{id}"; the compact JSON representation of the metadata must not exceed 10240 bytes, got {bytes} bytes',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40018",
      status: 400,
      message:
        'invalid metadata for vector id="{id}"; object keys cannot be empty, start with $, contain . or ", and must be under the max length of 512 bytes',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40020",
      status: 400,
      message: "too many vectors in request; max is 5000, got {count}",
    },
    {
      kind: "invalid input",
      code: "40023",
      status: 400,
      message:
        "failed to parse {operation} vectors request in ndjson format: line Some({line}) was not expected format",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40048",
      status: 400,
      message: "Invalid Query Parameter",
      callMayHaveApplied: false,
    },
  ],
  getVectorsByIds: [
    {
      kind: "not found",
      code: "40040",
      status: 404,
      message: "The index was not found",
    },
    { kind: "not found", code: "40027", status: 410, message: "index deleted" },
    {
      kind: "invalid input",
      code: "40007",
      status: 400,
      message: "too many ids in payload; max id count is {max}, got {count}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40008",
      status: 400,
      message: "id too long; max is 64 bytes, got {bytes} bytes",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40026",
      status: 400,
      message: "Failed to {reason}",
    },
  ],
  listVectors: [
    {
      kind: "not found",
      code: "3000",
      status: 404,
      message: 'vectorize.index.not_found - Index name "{index_name}"',
    },
    {
      kind: "not found",
      code: "3005",
      status: 410,
      message: 'vectorize.index.deleted - Index name "{index_name}"',
    },
    {
      kind: "invalid input",
      code: "40050",
      status: 400,
      message: "List vectors cursor is invalid",
    },
    {
      kind: "invalid input",
      code: "40051",
      status: 400,
      message: "List vectors count parameter is too large; max is 1000",
    },
    {
      kind: "invalid input",
      status: 400,
      message: "Failed to deserialize query string: {reason}",
    },
  ],
  queryVectors: [
    {
      kind: "not found",
      code: "40040",
      status: 404,
      message: "The index was not found",
    },
    { kind: "not found", code: "40027", status: 410, message: "index deleted" },
    {
      kind: "invalid input",
      code: "40001",
      status: 400,
      message:
        "invalid metadata filters: the compact JSON representation of the filter must not exceed 2048 bytes",
    },
    {
      kind: "invalid input",
      code: "40006",
      status: 400,
      message:
        "invalid query vector, expected {expected} dimensions, and got {actual} dimensions",
    },
    {
      kind: "invalid input",
      code: "40011",
      status: 400,
      message: "max top K is 100, got {topK}",
    },
    {
      kind: "invalid input",
      code: "40025",
      status: 400,
      message:
        "with returnValues=true or returnMetadata=all, max top K is 50, but got {topK}; for a top K up to 100, retry with returnValues=false and returnMetadata=indexed",
    },
    {
      kind: "invalid input",
      code: "40026",
      status: 400,
      message: "Failed to {reason}",
    },
    {
      kind: "invalid input",
      code: "40028",
      status: 400,
      message: "Neither vector nor vectorId was specified",
    },
    {
      kind: "invalid input",
      code: "40030",
      status: 400,
      message: "Empty metadata filter supplied",
    },
    {
      kind: "invalid input",
      code: "40033",
      status: 400,
      message:
        "Invalid metadata filter: booleans are not allowed with $lt, $lte, $gt, and $gte clauses",
    },
  ],
  deleteVectorsByIds: [
    {
      kind: "not found",
      code: "40040",
      status: 404,
      message: "The index was not found",
    },
    { kind: "not found", code: "40027", status: 410, message: "index deleted" },
    {
      kind: "invalid input",
      code: "40007",
      status: 400,
      message: "too many ids in payload; max id count is {max}, got {count}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40008",
      status: 400,
      message: "id too long; max is 64 bytes, got {bytes} bytes",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "40026",
      status: 400,
      message: "Failed to {reason}",
    },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createIndex`. */
export type CreateIndexInput = {
  account_id: string;
  name: string;
  description?: string;
  config:
    | {
        dimensions?: number;
        metric?: index.IndexConfigMetric;
        preset: index.IndexConfigPreset;
      }
    | {
        dimensions: number;
        metric: index.IndexConfigMetric;
        preset?: index.IndexConfigPreset;
      };
};

/** What the method `createIndex` returns. */
export type CreateIndexOutput = {
  name: string;
  description: string;
  config: {
    dimensions: number;
    metric: index.IndexConfigMetric;
    preset?: index.IndexConfigPreset;
  };
  created_on: string;
  modified_on: string;
};

/** The input of the method `getIndex`. */
export type GetIndexInput = { account_id: string; index_name: string };

/** What the method `getIndex` returns. */
export type GetIndexOutput = {
  name: string;
  description: string;
  config: {
    dimensions: number;
    metric: index.IndexConfigMetric;
    preset?: index.IndexConfigPreset;
  };
  created_on: string;
  modified_on: string;
};

/** The input of the method `listIndexes`. */
export type ListIndexesInput = { account_id: string };

/** What the method `listIndexes` returns. */
export type ListIndexesOutput = Array<{
  name: string;
  description: string;
  config: {
    dimensions: number;
    metric: index.IndexConfigMetric;
    preset?: index.IndexConfigPreset;
  };
  created_on: string;
  modified_on: string;
}>;

/** The input of the method `getIndexInfo`. */
export type GetIndexInfoInput = { account_id: string; index_name: string };

/** What the method `getIndexInfo` returns. */
export type GetIndexInfoOutput = {
  dimensions: number;
  vectorCount: number;
  processedUpToMutation?: string;
  processedUpToDatetime?: string;
};

/** The input of the method `deleteIndex`. */
export type DeleteIndexInput = { account_id: string; index_name: string };

/** What the method `deleteIndex` returns. */
export type DeleteIndexOutput = Record<string, unknown> | null;

/** The input of the method `createMetadataIndex`. */
export type CreateMetadataIndexInput = {
  account_id: string;
  index_name: string;
  propertyName: string;
  indexType: metadataIndex.MetadataIndexIndexType;
};

/** What the method `createMetadataIndex` returns. */
export type CreateMetadataIndexOutput = { mutationId: string };

/** The input of the method `listMetadataIndexes`. */
export type ListMetadataIndexesInput = {
  account_id: string;
  index_name: string;
};

/** What the method `listMetadataIndexes` returns. */
export type ListMetadataIndexesOutput = {
  metadataIndexes: Array<{
    propertyName: string;
    indexType: metadataIndex.MetadataIndexIndexType;
  }>;
};

/** The input of the method `deleteMetadataIndex`. */
export type DeleteMetadataIndexInput = {
  account_id: string;
  index_name: string;
  propertyName: string;
};

/** What the method `deleteMetadataIndex` returns. */
export type DeleteMetadataIndexOutput = { mutationId: string };

/** The input of the method `insertVectors`. */
export type InsertVectorsInput = {
  account_id: string;
  index_name: string;
  "unparsable-behavior"?: "error" | "discard";
  body: Array<{
    id: string;
    values: Array<number>;
    namespace?: string;
    metadata?: Record<string, unknown>;
  }>;
};

/** What the method `insertVectors` returns. */
export type InsertVectorsOutput = { mutationId: string | null };

/** The input of the method `upsertVectors`. */
export type UpsertVectorsInput = {
  account_id: string;
  index_name: string;
  "unparsable-behavior"?: "error" | "discard";
  body: Array<{
    id: string;
    values: Array<number>;
    namespace?: string;
    metadata?: Record<string, unknown>;
  }>;
};

/** What the method `upsertVectors` returns. */
export type UpsertVectorsOutput = { mutationId: string | null };

/** The input of the method `getVectorsByIds`. */
export type GetVectorsByIdsInput = {
  account_id: string;
  index_name: string;
  ids: Array<string>;
};

/** What the method `getVectorsByIds` returns. */
export type GetVectorsByIdsOutput = Array<{
  id: string;
  values: Array<number>;
  namespace: string | null;
  metadata: Record<string, unknown> | null;
}>;

/** The input of the method `listVectors`. */
export type ListVectorsInput = {
  account_id: string;
  index_name: string;
  count?: number;
  cursor?: string;
};

/** What the method `listVectors` returns. */
export type ListVectorsOutput = {
  count: number;
  totalCount: number;
  isTruncated: boolean;
  nextCursor?: string;
  cursorExpirationTimestamp?: string;
  vectors: Array<{ id: string }>;
};

/** The input of the method `queryVectors`. */
export type QueryVectorsInput =
  | {
      account_id: string;
      index_name: string;
      vector: Array<number>;
      vectorId?: string;
      namespace?: string;
      filter?: Record<string, unknown>;
      topK?: number;
      returnValues?: boolean;
      returnMetadata?: "none" | "indexed" | "all";
    }
  | {
      account_id: string;
      index_name: string;
      vector?: Array<number>;
      vectorId: string;
      namespace?: string;
      filter?: Record<string, unknown>;
      topK?: number;
      returnValues?: boolean;
      returnMetadata?: "none" | "indexed" | "all";
    };

/** What the method `queryVectors` returns. */
export type QueryVectorsOutput = {
  count: number;
  matches: Array<{
    id: string;
    values?: Array<number>;
    namespace?: string;
    metadata?: Record<string, unknown>;
    score: number;
  }>;
};

/** The input of the method `deleteVectorsByIds`. */
export type DeleteVectorsByIdsInput = {
  account_id: string;
  index_name: string;
  ids: Array<string>;
};

/** What the method `deleteVectorsByIds` returns. */
export type DeleteVectorsByIdsOutput = { mutationId: string | null };

/**
 * A client of Cloudflare Vectorize. Each method makes one call, as `call` from the
 * package's `transport` module does, and returns the `result` of
 * Cloudflare's answer. A failed call throws its own
 * `CloudflareError`, of the class of the kind of the call's blueprint
 * error that it matched, such as `CloudflareNotFoundError`, or a
 * `CloudflareNetworkError` when no answer arrived. The error has the
 * blueprint error, which `matchError` reads, and the details of the call,
 * which `errorMetadata` reads. A call that its signal stops throws a
 * `CloudflareCancelledError`, and one whose token function throws throws
 * that function's error as it is.
 */
export class Vectorize extends CloudflareClient {
  /** `POST /accounts/{account_id}/vectorize/v2/indexes` */
  readonly createIndex = method<
    CreateIndexInput,
    CreateIndexOutput,
    Errors<"createIndex">
  >(
    this,
    "POST /accounts/{account_id}/vectorize/v2/indexes",
    errors.createIndex,
    (input) => ({
      path: { account_id: input.account_id },
      body: {
        name: input.name,
        description: input.description,
        config: input.config,
      },
    }),
  );

  /** `GET /accounts/{account_id}/vectorize/v2/indexes/{index_name}` */
  readonly getIndex = method<GetIndexInput, GetIndexOutput, Errors<"getIndex">>(
    this,
    "GET /accounts/{account_id}/vectorize/v2/indexes/{index_name}",
    errors.getIndex,
    (input) => ({
      path: { account_id: input.account_id, index_name: input.index_name },
    }),
  );

  /** `GET /accounts/{account_id}/vectorize/v2/indexes` */
  readonly listIndexes = method<
    ListIndexesInput,
    ListIndexesOutput,
    Errors<"listIndexes">
  >(
    this,
    "GET /accounts/{account_id}/vectorize/v2/indexes",
    errors.listIndexes,
    (input) => ({ path: { account_id: input.account_id } }),
  );

  /** `GET /accounts/{account_id}/vectorize/v2/indexes/{index_name}/info` */
  readonly getIndexInfo = method<
    GetIndexInfoInput,
    GetIndexInfoOutput,
    Errors<"getIndexInfo">
  >(
    this,
    "GET /accounts/{account_id}/vectorize/v2/indexes/{index_name}/info",
    errors.getIndexInfo,
    (input) => ({
      path: { account_id: input.account_id, index_name: input.index_name },
    }),
  );

  /** `DELETE /accounts/{account_id}/vectorize/v2/indexes/{index_name}` */
  readonly deleteIndex = method<
    DeleteIndexInput,
    DeleteIndexOutput,
    Errors<"deleteIndex">
  >(
    this,
    "DELETE /accounts/{account_id}/vectorize/v2/indexes/{index_name}",
    errors.deleteIndex,
    (input) => ({
      path: { account_id: input.account_id, index_name: input.index_name },
    }),
  );

  /** `POST /accounts/{account_id}/vectorize/v2/indexes/{index_name}/metadata_index/create` */
  readonly createMetadataIndex = method<
    CreateMetadataIndexInput,
    CreateMetadataIndexOutput,
    Errors<"createMetadataIndex">
  >(
    this,
    "POST /accounts/{account_id}/vectorize/v2/indexes/{index_name}/metadata_index/create",
    errors.createMetadataIndex,
    (input) => ({
      path: { account_id: input.account_id, index_name: input.index_name },
      body: { propertyName: input.propertyName, indexType: input.indexType },
    }),
  );

  /** `GET /accounts/{account_id}/vectorize/v2/indexes/{index_name}/metadata_index/list` */
  readonly listMetadataIndexes = method<
    ListMetadataIndexesInput,
    ListMetadataIndexesOutput,
    Errors<"listMetadataIndexes">
  >(
    this,
    "GET /accounts/{account_id}/vectorize/v2/indexes/{index_name}/metadata_index/list",
    errors.listMetadataIndexes,
    (input) => ({
      path: { account_id: input.account_id, index_name: input.index_name },
    }),
  );

  /** `POST /accounts/{account_id}/vectorize/v2/indexes/{index_name}/metadata_index/delete` */
  readonly deleteMetadataIndex = method<
    DeleteMetadataIndexInput,
    DeleteMetadataIndexOutput,
    Errors<"deleteMetadataIndex">
  >(
    this,
    "POST /accounts/{account_id}/vectorize/v2/indexes/{index_name}/metadata_index/delete",
    errors.deleteMetadataIndex,
    (input) => ({
      path: { account_id: input.account_id, index_name: input.index_name },
      body: { propertyName: input.propertyName },
    }),
  );

  /** `POST /accounts/{account_id}/vectorize/v2/indexes/{index_name}/insert` */
  readonly insertVectors = method<
    InsertVectorsInput,
    InsertVectorsOutput,
    Errors<"insertVectors">
  >(
    this,
    "POST /accounts/{account_id}/vectorize/v2/indexes/{index_name}/insert",
    errors.insertVectors,
    (input) => ({
      path: { account_id: input.account_id, index_name: input.index_name },
      query: { "unparsable-behavior": input["unparsable-behavior"] },
      header: { "Content-Type": "application/x-ndjson" },
      body: input.body,
    }),
  );

  /** `POST /accounts/{account_id}/vectorize/v2/indexes/{index_name}/upsert` */
  readonly upsertVectors = method<
    UpsertVectorsInput,
    UpsertVectorsOutput,
    Errors<"upsertVectors">
  >(
    this,
    "POST /accounts/{account_id}/vectorize/v2/indexes/{index_name}/upsert",
    errors.upsertVectors,
    (input) => ({
      path: { account_id: input.account_id, index_name: input.index_name },
      query: { "unparsable-behavior": input["unparsable-behavior"] },
      header: { "Content-Type": "application/x-ndjson" },
      body: input.body,
    }),
  );

  /** `POST /accounts/{account_id}/vectorize/v2/indexes/{index_name}/get_by_ids` */
  readonly getVectorsByIds = method<
    GetVectorsByIdsInput,
    GetVectorsByIdsOutput,
    Errors<"getVectorsByIds">
  >(
    this,
    "POST /accounts/{account_id}/vectorize/v2/indexes/{index_name}/get_by_ids",
    errors.getVectorsByIds,
    (input) => ({
      path: { account_id: input.account_id, index_name: input.index_name },
      body: { ids: input.ids },
    }),
  );

  /** `GET /accounts/{account_id}/vectorize/v2/indexes/{index_name}/list` */
  readonly listVectors = method<
    ListVectorsInput,
    ListVectorsOutput,
    Errors<"listVectors">
  >(
    this,
    "GET /accounts/{account_id}/vectorize/v2/indexes/{index_name}/list",
    errors.listVectors,
    (input) => ({
      path: { account_id: input.account_id, index_name: input.index_name },
      query: { count: input.count, cursor: input.cursor },
    }),
  );

  /** `POST /accounts/{account_id}/vectorize/v2/indexes/{index_name}/query` */
  readonly queryVectors = method<
    QueryVectorsInput,
    QueryVectorsOutput,
    Errors<"queryVectors">
  >(
    this,
    "POST /accounts/{account_id}/vectorize/v2/indexes/{index_name}/query",
    errors.queryVectors,
    (input) => ({
      path: { account_id: input.account_id, index_name: input.index_name },
      body: {
        vector: input.vector,
        vectorId: input.vectorId,
        namespace: input.namespace,
        filter: input.filter,
        topK: input.topK,
        returnValues: input.returnValues,
        returnMetadata: input.returnMetadata,
      },
    }),
  );

  /** `POST /accounts/{account_id}/vectorize/v2/indexes/{index_name}/delete_by_ids` */
  readonly deleteVectorsByIds = method<
    DeleteVectorsByIdsInput,
    DeleteVectorsByIdsOutput,
    Errors<"deleteVectorsByIds">
  >(
    this,
    "POST /accounts/{account_id}/vectorize/v2/indexes/{index_name}/delete_by_ids",
    errors.deleteVectorsByIds,
    (input) => ({
      path: { account_id: input.account_id, index_name: input.index_name },
      body: { ids: input.ids },
    }),
  );
}
