import { clientNames, clientTypes } from "../writers/clients.ts";
import type { Check } from "./subject.ts";

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

// prettier-ignore
const RESERVED = new Set([
  "abstract", "any", "arguments", "as", "async", "await", "boolean", "break",
  "case", "catch", "class", "const", "constructor", "continue", "debugger",
  "declare", "default", "delete", "do", "else", "enum", "eval", "export",
  "extends", "false", "finally", "for", "from", "function", "get", "if",
  "implements", "import", "in", "infer", "instanceof", "interface", "is",
  "keyof", "let", "module", "namespace", "never", "new", "null", "number",
  "object", "of", "package", "private", "protected", "public", "readonly",
  "require", "return", "satisfies", "set", "static", "string", "super",
  "switch", "symbol", "this", "throw", "true", "try", "type", "typeof",
  "undefined", "unique", "unknown", "var", "void", "while", "with", "yield",
]);

// The globals that the generated code itself uses. A client that declares one
// of them doesn't compile.
const USED = new Set(["Array", "Record"]);

// Globals that a consumer's code is likely to use. A generated name that is
// one of them would hide the global in a module that imports it. The resource's
// type has the provider's name for the resource, so it isn't held to this.
// prettier-ignore
const GLOBALS = new Set([
  "AbortController", "AbortSignal", "Array", "ArrayBuffer", "Awaited", "Blob",
  "Boolean", "Buffer", "Cache", "Crypto", "CryptoKey", "DataView", "Date",
  "Document", "Element", "Error", "Event", "EventTarget", "Exclude", "Extract",
  "File", "FormData", "Function", "Headers", "History", "Image", "Intl",
  "Iterator", "JSON", "Location", "Map", "Math", "Navigator", "Node",
  "NonNullable", "Number", "Object", "Omit", "Parameters", "Partial",
  "Performance", "Pick", "Promise", "Proxy", "RangeError", "ReadableStream",
  "Readonly", "Record", "Reflect", "RegExp", "Request", "RequestInit",
  "Required", "Response", "ResponseInit", "ReturnType", "Set", "Storage",
  "String", "Symbol", "Text", "TextDecoder", "TextEncoder", "TypeError", "URL",
  "URLSearchParams", "Uint8Array", "WeakMap", "WeakSet", "WebSocket", "Window",
  "Worker", "WritableStream", "atob", "btoa", "clearInterval", "clearTimeout",
  "console", "crypto", "decodeURIComponent", "encodeURIComponent", "fetch",
  "globalThis", "isNaN", "parseFloat", "parseInt", "process",
  "queueMicrotask", "setInterval", "setTimeout", "structuredClone",
]);

// Each name in a blueprint's client is a TypeScript identifier and isn't a
// reserved word, and no two things in the client have the same name. The
// generated names don't hide a common global.
export const clientNamesAreSound: Check = ({ blueprint }) => {
  const names = clientNames(blueprint);
  const errors = names.flatMap(({ name, what, kind }) => {
    if (!IDENTIFIER.test(name)) {
      return [
        `${what} has the name "${name}", which isn't a TypeScript identifier`,
      ];
    }
    if (RESERVED.has(name)) {
      return [`${what} has the name ${name}, which is a reserved word`];
    }
    if (USED.has(name)) {
      return [
        `${what} has the name ${name}, which the client uses for the global type`,
      ];
    }
    if (GLOBALS.has(name) && kind === "generated") {
      return [
        `${what} has the name ${name}, which would hide the global ${name} in the code that imports it`,
      ];
    }
    return [];
  });
  for (const [name, same] of Map.groupBy(names, (n) => n.name)) {
    if (same.length > 1) {
      errors.push(
        `${same.map((n) => n.what).join(", ")} have the same name ${name} in the client`,
      );
    }
  }
  return errors;
};

// The generator can write the types of the blueprint's client.
export const clientTypesCanBeWritten: Check = ({ blueprint }) => {
  try {
    clientTypes(blueprint);
    return [];
  } catch (error) {
    return [`can't write the client's types: ${(error as Error).message}`];
  }
};
