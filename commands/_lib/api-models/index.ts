import { z } from "zod";
import * as openapi from "./openapi.ts";
import * as smithy from "./smithy.ts";

export const ApiModel = z.union([smithy.Model, openapi.Model]);
export type ApiModel = z.infer<typeof ApiModel>;

/** The names of the operations in a provider's API model. */
export function listOperations(model: ApiModel): Promise<string[]> {
  return "smithy" in model
    ? smithy.operations(model)
    : openapi.operations(model);
}
