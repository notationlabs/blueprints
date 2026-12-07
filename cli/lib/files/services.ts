import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { ApiModel } from "../providers/index.ts";

const SERVICES_DIR = "services";

export const Service = z.strictObject({
  /** The provider's API model, which the list of operations is read from. */
  model: ApiModel,
  /** Operations that no blueprint will have in its `calls`. */
  excluded: z
    .array(
      z.strictObject({
        reason: z.string(),
        operations: z.array(z.string()).min(1),
      }),
    )
    .default([]),
});
export type Service = z.infer<typeof Service>;
export type Exclusion = Service["excluded"][number];

export function servicePath(id: string) {
  return path.join(SERVICES_DIR, `${id}.json`);
}

/** A blueprint's service is the first two parts of its id, such as `aws/cloudwatch-logs`. */
export function serviceIdOf(blueprintId: string) {
  return blueprintId.split("/").slice(0, 2).join("/");
}

/** The ids of the service files, such as `aws/cloudwatch-logs` for `services/aws/cloudwatch-logs.json`. */
export function listServiceIds(): string[] {
  if (!fs.existsSync(SERVICES_DIR)) return [];
  return fs.readdirSync(SERVICES_DIR).flatMap((provider) => {
    const dir = path.join(SERVICES_DIR, provider);
    if (!fs.statSync(dir).isDirectory()) return [];
    return fs
      .readdirSync(dir)
      .filter((file) => file.endsWith(".json"))
      .map((file) => `${provider}/${path.basename(file, ".json")}`);
  });
}

/** The service file, or undefined when it does not exist. */
export function readService(id: string): Service | undefined {
  const filePath = servicePath(id);
  if (!fs.existsSync(filePath)) return undefined;
  return Service.parse(JSON.parse(fs.readFileSync(filePath, "utf8")));
}
