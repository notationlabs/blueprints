import { randomUUID } from "node:crypto";
import { Workflows } from "../../../blueprints/cloudflare/workflows.ts";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../helpers.ts";
import { accountId, failure } from "../helpers.ts";

export { expectError, failure };
export { settle } from "../helpers.ts";
export const account = { account_id: accountId };
export const workflows = new Workflows({ requestTimeout: 20_000 });
export const uniqueName = () => "bp-wf-" + randomUUID();
// Gate launches and writes that can schedule or trigger an execution.
export const billable = { tags: ["cost"] };

export async function invalid(
  request: Promise<unknown>,
  code = "10002",
  message = "workflows.api.error.body",
) {
  expectError(await failure(request), CloudflareInvalidInputError, {
    code,
    status: 400,
    message,
  });
}

export async function missing(
  request: Promise<unknown>,
  code = "10200",
  resource = "workflow",
) {
  expectError(await failure(request), CloudflareNotFoundError, {
    status: 404,
    code,
    message: "workflows.api.error." + resource + ".not_found",
  });
}
