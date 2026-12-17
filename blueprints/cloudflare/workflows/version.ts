// Generated from version.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  language: ["javascript", "python"],
  "graph.workflow.functions[].type": ["function_def"],
  "graph.workflow.payload.type": ["object", "unknown"],
  "graph.workflow.nodes[].type": [
    "step_sleep",
    "step_do",
    "step_wait_for_event",
    "step_sleep_until",
    "step_runner",
    "step_dynamic",
    "loop",
    "parallel",
    "try",
    "block",
    "if",
    "switch",
    "start",
    "function_call",
    "function_def",
    "break",
  ],
  "graph.workflow.nodes[].config.retries.backoff": [
    "constant",
    "linear",
    "exponential",
  ],
  "graph.workflow.nodes[].options.cache.mode": ["off", "manual", "auto"],
  "graph.workflow.nodes[].kind": [
    "all",
    "any",
    "all_settled",
    "race",
    "break",
    "return",
  ],
  "graph.workflow.nodes[].try_block.type": ["block"],
  "graph.workflow.nodes[].catch_block.type": ["block"],
  "graph.workflow.nodes[].finally_block.type": ["block"],
  "graph.workflow.nodes[].functions[].type": ["function_def"],
  "graph.workflow.nodes[].payload.type": ["object", "unknown"],
} as const;

/** The values of `language`. */
export type VersionLanguage = (typeof values.language)[number];

/** The values of `graph.workflow.functions[].type`. */
export type VersionGraphWorkflowFunctionsType =
  (typeof values)["graph.workflow.functions[].type"][number];

/** The values of `graph.workflow.payload.type`. */
export type VersionGraphWorkflowPayloadType =
  (typeof values)["graph.workflow.payload.type"][number];

/** The values of `graph.workflow.nodes[].type`. */
export type VersionGraphWorkflowNodesType =
  (typeof values)["graph.workflow.nodes[].type"][number];

/** The values of `graph.workflow.nodes[].config.retries.backoff`. */
export type VersionGraphWorkflowNodesConfigRetriesBackoff =
  (typeof values)["graph.workflow.nodes[].config.retries.backoff"][number];

/** The values of `graph.workflow.nodes[].options.cache.mode`. */
export type VersionGraphWorkflowNodesOptionsCacheMode =
  (typeof values)["graph.workflow.nodes[].options.cache.mode"][number];

/** The values of `graph.workflow.nodes[].kind`. */
export type VersionGraphWorkflowNodesKind =
  (typeof values)["graph.workflow.nodes[].kind"][number];

/** The values of `graph.workflow.nodes[].try_block.type`. */
export type VersionGraphWorkflowNodesTryBlockType =
  (typeof values)["graph.workflow.nodes[].try_block.type"][number];

/** The values of `graph.workflow.nodes[].catch_block.type`. */
export type VersionGraphWorkflowNodesCatchBlockType =
  (typeof values)["graph.workflow.nodes[].catch_block.type"][number];

/** The values of `graph.workflow.nodes[].finally_block.type`. */
export type VersionGraphWorkflowNodesFinallyBlockType =
  (typeof values)["graph.workflow.nodes[].finally_block.type"][number];

/** The values of `graph.workflow.nodes[].functions[].type`. */
export type VersionGraphWorkflowNodesFunctionsType =
  (typeof values)["graph.workflow.nodes[].functions[].type"][number];

/** The values of `graph.workflow.nodes[].payload.type`. */
export type VersionGraphWorkflowNodesPayloadType =
  (typeof values)["graph.workflow.nodes[].payload.type"][number];

/** The Workflow version, with the fields of all of its calls. */
export type Version = {
  account_id: string;
  workflow_name: string;
  id: string;
  workflow_id?: string;
  class_name?: string;
  created_on?: string;
  modified_on?: string;
  language?: VersionLanguage;
  has_dag?: boolean;
  limits?: { steps?: number };
  concurrency?: { limit?: number };
  default_retention?: { success_retention?: number; error_retention?: number };
  dag?: unknown;
  graph?: {
    version?: number;
    workflow?: {
      class_name?: string;
      functions?: Record<
        string,
        {
          type?: VersionGraphWorkflowFunctionsType;
          name?: string;
          nodes?: Array<unknown>;
        }
      >;
      payload?: {
        type?: VersionGraphWorkflowPayloadType;
        fields?: Record<string, unknown>;
      };
      nodes?: Array<{
        type?: VersionGraphWorkflowNodesType;
        name?: string;
        starts?: number;
        resolves?: number;
        duration?: unknown;
        timestamp?: string;
        config?: {
          retries?: {
            backoff?: VersionGraphWorkflowNodesConfigRetriesBackoff;
            delay?: unknown;
            limit?: number;
          };
          timeout?: unknown;
        };
        options?: {
          event_type?: string;
          timeout?: unknown;
          allow_failure?: boolean;
          command?: string;
          image?: string;
          instance_size?: string;
          outputs?: Array<string>;
          cache?: {
            mode?: VersionGraphWorkflowNodesOptionsCacheMode;
            key?: string;
          };
        };
        entrypoint?: string;
        isolation_key?: string;
        kind?: VersionGraphWorkflowNodesKind;
        nodes?: Array<unknown>;
        try_block?: {
          type?: VersionGraphWorkflowNodesTryBlockType;
          nodes?: Array<unknown>;
        };
        catch_block?: {
          type?: VersionGraphWorkflowNodesCatchBlockType;
          nodes?: Array<unknown>;
        };
        finally_block?: {
          type?: VersionGraphWorkflowNodesFinallyBlockType;
          nodes?: Array<unknown>;
        };
        branches?: Array<{ condition?: string; nodes?: Array<unknown> }>;
        discriminant?: string;
        class_name?: string;
        functions?: Record<
          string,
          {
            type?: VersionGraphWorkflowNodesFunctionsType;
            name?: string;
            nodes?: Array<unknown>;
          }
        >;
        payload?: {
          type?: VersionGraphWorkflowNodesPayloadType;
          fields?: Record<string, unknown>;
        };
      }>;
    };
  };
};
