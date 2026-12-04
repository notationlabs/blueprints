import type { Call } from "../../../schema/index.d.ts";

/** A REST call's name is its method and path, such as `GET /accounts/{account_id}`. */
export function isRestCall(call: Call) {
  return /^[A-Z]+ \//.test(call.name);
}

// An OpenAPI path parameter's name has no meaning, and two documents can give
// the same parameter different names.
export const operationKey = (operation: string) =>
  operation.replace(/\{[^}]*\}/g, "{}");

// A generated function takes the request in parts, and a multipart body is not
// one of them. Such a call's function is written by hand.
export function hasGeneratedFunction(call: Call) {
  return isRestCall(call) && !call.sends.some((s) => s.in === "part");
}
