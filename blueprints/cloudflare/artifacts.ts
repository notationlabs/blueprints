// Generated from the blueprints of cloudflare/artifacts by `pok generate`. Do not edit.

import type { ErrorEntry } from "@notation/blueprints-core";
import {
  CloudflareClient,
  answerMethod,
  method,
  pagedMethod,
} from "./client.ts";
import type * as namespace from "./artifacts/namespace.ts";
import type * as repository from "./artifacts/repository.ts";
import type * as token from "./artifacts/token.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  createNamespace: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "already exists",
      code: "10201",
      status: 409,
      message: "Namespace already exists",
      callMayHaveApplied: false,
    },
    { kind: "retry", status: 429 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "retry", code: "10401" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  listNamespaces: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "retry", code: "10401" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  getNamespace: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "Namespace not found",
    },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "retry", code: "10401" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  deleteNamespace: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "Namespace not found",
    },
    {
      kind: "refused",
      code: "10202",
      status: 409,
      message: "Namespace is not empty",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "retry", code: "10401" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  createRepository: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "invalid input",
      code: "10101",
      status: 400,
      message: "Invalid repo name{reason}",
    },
    {
      kind: "already exists",
      code: "10201",
      status: 409,
      message: "repo already exists: {name}",
      callMayHaveApplied: false,
    },
    { kind: "retry", status: 429 },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "quota", code: "10308" },
    { kind: "quota", code: "10309" },
    { kind: "retry", code: "10401" },
    { kind: "quota", code: "10402" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  listRepositories: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "quota", code: "10308" },
    { kind: "quota", code: "10309" },
    { kind: "retry", code: "10401" },
    { kind: "quota", code: "10402" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  getRepository: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "{resource} not found",
    },
    { kind: "refused", status: 403 },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "quota", code: "10308" },
    { kind: "quota", code: "10309" },
    { kind: "retry", code: "10401" },
    { kind: "quota", code: "10402" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  deleteRepository: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "{resource} not found",
    },
    { kind: "refused", status: 403 },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "quota", code: "10308" },
    { kind: "quota", code: "10309" },
    { kind: "retry", code: "10401" },
    { kind: "quota", code: "10402" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  forkRepository: [
    { kind: "invalid input", code: "10100", message: "{problem}" },
    {
      kind: "invalid input",
      code: "10101",
      status: 400,
      message: "Invalid repo name{reason}",
    },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "{resource} not found",
    },
    {
      kind: "already exists",
      code: "10201",
      status: 409,
      message: "repo already exists: {name}",
      callMayHaveApplied: false,
    },
    { kind: "unknown", code: "10300" },
    { kind: "retry", status: 429 },
    { kind: "retry", status: 503 },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "quota", code: "10308" },
    { kind: "quota", code: "10309" },
    { kind: "retry", code: "10401" },
    { kind: "quota", code: "10402" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  importRepository: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "invalid input",
      code: "10101",
      status: 400,
      message: "Invalid repo name{reason}",
    },
    {
      kind: "invalid input",
      code: "10104",
      status: 400,
      message:
        "url must be an HTTPS git remote URL (e.g. https://github.com/owner/repo)",
    },
    {
      kind: "invalid input",
      code: "10105",
      status: 404,
      message: 'Branch not found: "{branch}".',
    },
    {
      kind: "invalid input",
      code: "10106",
      status: 422,
      message:
        'Repository "{url}" requires authentication (HTTP {status}). Only public repositories can be imported.',
    },
    {
      kind: "already exists",
      code: "10201",
      status: 409,
      message: "repo already exists: {name}",
      callMayHaveApplied: false,
    },
    { kind: "unknown", code: "10301" },
    { kind: "refused", status: 403 },
    { kind: "quota", status: 413 },
    { kind: "retry", status: 429 },
    { kind: "retry", status: 503 },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "quota", code: "10308" },
    { kind: "quota", code: "10309" },
    { kind: "retry", code: "10401" },
    { kind: "quota", code: "10402" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  shallowForkRepository: [
    { kind: "invalid input", code: "10100", message: "{problem}" },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "{resource} not found",
    },
    {
      kind: "refused",
      code: "10201",
      status: 409,
      message: "A shallow fork target must be an empty repository.",
      callMayHaveApplied: false,
    },
    { kind: "refused", status: 403 },
    { kind: "quota", status: 413 },
    { kind: "retry", status: 503 },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "quota", code: "10308" },
    { kind: "quota", code: "10309" },
    { kind: "retry", code: "10401" },
    { kind: "quota", code: "10402" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  listRefs: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "{resource} not found",
    },
    { kind: "refused", status: 403 },
    { kind: "retry", status: 503 },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "quota", code: "10308" },
    { kind: "quota", code: "10309" },
    { kind: "retry", code: "10401" },
    { kind: "quota", code: "10402" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  listCommits: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "{resource} not found",
    },
    { kind: "refused", status: 403 },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "quota", code: "10308" },
    { kind: "quota", code: "10309" },
    { kind: "retry", code: "10401" },
    { kind: "quota", code: "10402" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  getCommit: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "{resource} not found",
    },
    { kind: "refused", status: 403 },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "quota", code: "10308" },
    { kind: "quota", code: "10309" },
    { kind: "retry", code: "10401" },
    { kind: "quota", code: "10402" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  listTree: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "{resource} not found",
    },
    { kind: "refused", status: 403 },
    { kind: "retry", status: 503 },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "quota", code: "10308" },
    { kind: "quota", code: "10309" },
    { kind: "retry", code: "10401" },
    { kind: "quota", code: "10402" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  getTree: [
    { kind: "invalid input", code: "10100", message: "{problem}" },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "{resource} not found",
    },
    { kind: "refused", status: 403 },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "quota", code: "10308" },
    { kind: "quota", code: "10309" },
    { kind: "retry", code: "10401" },
    { kind: "quota", code: "10402" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  getBlob: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "{resource} not found",
    },
    { kind: "refused", status: 403 },
    { kind: "quota", status: 413 },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "quota", code: "10308" },
    { kind: "quota", code: "10309" },
    { kind: "retry", code: "10401" },
    { kind: "quota", code: "10402" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  getFile: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "{resource} not found",
    },
    { kind: "refused", status: 403 },
    { kind: "quota", status: 413 },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "quota", code: "10308" },
    { kind: "quota", code: "10309" },
    { kind: "retry", code: "10401" },
    { kind: "quota", code: "10402" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  getRawFile: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "{resource} not found",
    },
    { kind: "refused", status: 403 },
    { kind: "quota", status: 413 },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", code: "10305", status: 409 },
    { kind: "retry", code: "10306", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "quota", code: "10308" },
    { kind: "quota", code: "10309" },
    { kind: "retry", code: "10401" },
    { kind: "quota", code: "10402" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  createToken: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "invalid input",
      code: "10103",
      status: 400,
      message: "ttl must be between 60 and 31536000 seconds",
    },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "{resource} not found",
    },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    { kind: "retry", status: 429 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "retry", code: "10401" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  listTokens: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "{resource} not found",
    },
    {
      kind: "retry",
      code: "10302",
      status: 409,
      message:
        'Repository "{name}" is currently being imported and is not yet available.',
    },
    {
      kind: "retry",
      code: "10303",
      status: 409,
      message:
        'Repository "{name}" is currently being forked and is not yet available.',
    },
    { kind: "retry", code: "10304", status: 409 },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "retry", code: "10401" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
  deleteToken: [
    { kind: "invalid input", code: "10100", status: 400, message: "{reason}" },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "{resource} not found",
    },
    {
      kind: "permission",
      code: "10000",
      status: 401,
      message: "Authentication error",
    },
    { kind: "permission", code: "10004" },
    { kind: "quota", code: "10307" },
    { kind: "retry", code: "10401" },
    { kind: "retry", code: "10403" },
    {
      kind: "unknown",
      code: "10400",
      status: 500,
      message: "An internal error occurred.",
    },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createNamespace`. */
export type CreateNamespaceInput = {
  account_id: string;
  namespace: string;
  jurisdiction?: namespace.NamespaceJurisdiction;
};

/** What the method `createNamespace` returns. */
export type CreateNamespaceOutput = {
  namespace: string;
  jurisdiction: namespace.NamespaceJurisdiction;
  repo_count: number;
  created_at: string;
  updated_at: string;
};

/** The input of the method `listNamespaces`. */
export type ListNamespacesInput = {
  account_id: string;
  limit?: number;
  cursor?: string;
};

/** What the method `listNamespaces` returns. */
export type ListNamespacesOutput = {
  result: Array<{
    namespace: string;
    jurisdiction: namespace.NamespaceJurisdiction;
    repo_count: number;
    created_at: string;
    updated_at: string;
  }>;
  result_info: {
    page?: number;
    per_page: number;
    total_pages?: number;
    count: number;
    total_count?: number;
    cursor?: string;
  };
};

/** The input of the method `getNamespace`. */
export type GetNamespaceInput = { account_id: string; namespace: string };

/** What the method `getNamespace` returns. */
export type GetNamespaceOutput = {
  namespace: string;
  jurisdiction: namespace.NamespaceJurisdiction;
  repo_count: number;
  created_at: string;
  updated_at: string;
};

/** The input of the method `deleteNamespace`. */
export type DeleteNamespaceInput = { account_id: string; namespace: string };

/** What the method `deleteNamespace` returns. */
export type DeleteNamespaceOutput = unknown;

/** The input of the method `createRepository`. */
export type CreateRepositoryInput = {
  account_id: string;
  namespace: string;
  name: string;
  description?: string;
  default_branch?: string;
  read_only?: boolean;
};

/** What the method `createRepository` returns. */
export type CreateRepositoryOutput = {
  id: string;
  name: string;
  description: string | null;
  default_branch: string;
  remote: string;
  token: string;
};

/** The input of the method `listRepositories`. */
export type ListRepositoriesInput = {
  account_id: string;
  namespace: string;
  limit?: number;
  cursor?: string;
  search?: string;
  sort?: "created_at" | "updated_at" | "last_push_at" | "name";
  direction?: "asc" | "desc";
};

/** What the method `listRepositories` returns. */
export type ListRepositoriesOutput = {
  result: Array<{
    id: string;
    name: string;
    description: string | null;
    default_branch: string;
    remote: string;
    read_only: boolean;
    source: string | null;
    created_at: string;
    updated_at: string;
    last_push_at: string | null;
    status: repository.RepositoryStatus;
  }>;
  result_info: {
    page?: number;
    per_page: number;
    total_pages?: number;
    count: number;
    total_count?: number;
    cursor?: string;
  };
};

/** The input of the method `getRepository`. */
export type GetRepositoryInput = {
  account_id: string;
  namespace: string;
  name: string;
};

/** What the method `getRepository` returns. */
export type GetRepositoryOutput = {
  id: string;
  name: string;
  description: string | null;
  default_branch: string;
  remote: string;
  read_only: boolean;
  source: string | null;
  created_at: string;
  updated_at: string;
  last_push_at: string | null;
};

/** The input of the method `deleteRepository`. */
export type DeleteRepositoryInput = {
  account_id: string;
  namespace: string;
  name: string;
};

/** What the method `deleteRepository` returns. */
export type DeleteRepositoryOutput = { id: string };

/** The input of the method `forkRepository`. */
export type ForkRepositoryInput = {
  account_id: string;
  namespace: string;
  source_name: string;
  name: string;
  description?: string;
  read_only?: boolean;
  default_branch_only?: boolean;
};

/** What the method `forkRepository` returns. */
export type ForkRepositoryOutput = {
  id: string;
  name: string;
  description: string | null;
  default_branch: string;
  remote: string;
  token: string;
  objects: number;
};

/** The input of the method `importRepository`. */
export type ImportRepositoryInput = {
  account_id: string;
  namespace: string;
  name: string;
  url: string;
  branch?: string;
  depth?: number;
  read_only?: boolean;
};

/** What the method `importRepository` returns. */
export type ImportRepositoryOutput = {
  id: string;
  name: string;
  description: string | null;
  default_branch: string;
  remote: string;
  token: string;
};

/** The input of the method `shallowForkRepository`. */
export type ShallowForkRepositoryInput = {
  account_id: string;
  namespace: string;
  name: string;
  source: { namespace: string; name: string };
  commit: string;
  message?: string;
};

/** What the method `shallowForkRepository` returns. */
export type ShallowForkRepositoryOutput = {
  head: string;
  tree: string;
  source_commit: string;
  objects: number;
};

/** The input of the method `listRefs`. */
export type ListRefsInput = {
  account_id: string;
  namespace: string;
  name: string;
  prefix?: string;
  limit?: number;
  cursor?: string;
};

/** What the method `listRefs` returns. */
export type ListRefsOutput = {
  result: {
    head: { target: string; hash: string | null };
    refs: Array<{
      name: string;
      short_name: string;
      kind: "branch" | "tag" | "other";
      hash: string;
      peeled_hash?: string;
    }>;
  };
  result_info: { per_page: number; count: number; cursor?: string };
};

/** The input of the method `listCommits`. */
export type ListCommitsInput = {
  account_id: string;
  namespace: string;
  name: string;
  ref?: string;
  limit?: number;
  offset?: number;
};

/** What the method `listCommits` returns. */
export type ListCommitsOutput = Array<{
  hash: string;
  treeHash: string;
  message: string;
  author: { name: string; email: string };
  committer: { name: string; email: string };
  parents: Array<string>;
  authoredAt: number;
  committedAt: number;
}>;

/** The input of the method `getCommit`. */
export type GetCommitInput = {
  account_id: string;
  namespace: string;
  name: string;
  hash: string;
};

/** What the method `getCommit` returns. */
export type GetCommitOutput = {
  hash: string;
  treeHash: string;
  message: string;
  author: { name: string; email: string };
  committer: { name: string; email: string };
  parents: Array<string>;
  authoredAt: number;
  committedAt: number;
};

/** The input of the method `listTree`. */
export type ListTreeInput = {
  account_id: string;
  namespace: string;
  name: string;
  ref?: string;
  path?: string;
  recursive?: boolean;
  max_depth?: number;
  limit?: number;
  cursor?: string;
};

/** What the method `listTree` returns. */
export type ListTreeOutput = {
  result: {
    tree_hash: string;
    path: string;
    truncated: boolean;
    incomplete?: boolean;
    entries: Array<{
      name: string;
      path: string;
      mode: string;
      hash: string;
      type: "tree" | "blob" | "symlink" | "gitlink" | "exec";
      size?: number;
    }>;
  };
  result_info: { per_page: number; count: number; cursor?: string };
};

/** The input of the method `getTree`. */
export type GetTreeInput = {
  account_id: string;
  namespace: string;
  name: string;
  hash: string;
};

/** What the method `getTree` returns. */
export type GetTreeOutput = Array<{
  name: string;
  mode: string;
  hash: string;
  type: "tree" | "blob" | "symlink" | "gitlink" | "exec";
  size?: number;
}>;

/** The input of the method `getBlob`. */
export type GetBlobInput = {
  account_id: string;
  namespace: string;
  name: string;
  hash: string;
};

/** What the method `getBlob` returns. */
export type GetBlobOutput = {
  body: Uint8Array;
  "content-type": string;
  "cache-control": string;
};

/** The input of the method `getFile`. */
export type GetFileInput = {
  account_id: string;
  namespace: string;
  name: string;
  ref: string;
  path: string;
};

/** What the method `getFile` returns. */
export type GetFileOutput = {
  body: Uint8Array;
  "content-type": string;
  "cache-control": string;
};

/** The input of the method `getRawFile`. */
export type GetRawFileInput = {
  account_id: string;
  namespace: string;
  name: string;
  ref: string;
  path: string;
};

/** What the method `getRawFile` returns. */
export type GetRawFileOutput = {
  body: Uint8Array;
  "content-type": string;
  "content-security-policy": string;
  "cache-control": string;
};

/** The input of the method `createToken`. */
export type CreateTokenInput = {
  account_id: string;
  namespace: string;
  repo: string;
  scope?: token.TokenScope;
  ttl?: number;
};

/** What the method `createToken` returns. */
export type CreateTokenOutput = {
  id: string;
  plaintext: string;
  scope: token.TokenScope;
  expires_at: string;
};

/** The input of the method `listTokens`. */
export type ListTokensInput = {
  account_id: string;
  namespace: string;
  name: string;
  state?: "active" | "expired" | "revoked" | "all";
  page?: number;
  per_page?: number;
};

/** What the method `listTokens` returns. */
export type ListTokensOutput = {
  result: Array<{
    id: string;
    scope: token.TokenScope;
    state: token.TokenState;
    created_at: string;
    expires_at: string;
  }>;
  result_info: {
    page: number;
    per_page: number;
    total_pages: number;
    count: number;
    total_count: number;
  };
};

/** The input of the method `deleteToken`. */
export type DeleteTokenInput = {
  account_id: string;
  namespace: string;
  id: string;
};

/** What the method `deleteToken` returns. */
export type DeleteTokenOutput = { id: string };

/**
 * A client of Cloudflare Artifacts. Each method makes one call, as `call` from the
 * package's `transport` module does, and returns the `result` of
 * Cloudflare's answer, or `{ result, result_info }` when the answer has
 * the cursor of a list's pages, or `{ body, ...headers }` when the
 * answer is bytes, such as a stored value. A failed call throws its own
 * `CloudflareError`, of the class of the kind of the call's blueprint
 * error that it matched, such as `CloudflareNotFoundError`, or a
 * `CloudflareNetworkError` when no answer arrived. The error has the
 * blueprint error, which `matchError` reads, and the details of the call,
 * which `errorMetadata` reads. A call that its signal stops throws a
 * `CloudflareCancelledError`, and one whose token function throws throws
 * that function's error as it is.
 */
export class Artifacts extends CloudflareClient {
  /** `POST /accounts/{account_id}/artifacts/namespaces` */
  readonly createNamespace = method<
    CreateNamespaceInput,
    CreateNamespaceOutput,
    Errors<"createNamespace">
  >(
    this,
    "POST /accounts/{account_id}/artifacts/namespaces",
    errors.createNamespace,
    (input) => ({
      path: { account_id: input.account_id },
      body: { namespace: input.namespace, jurisdiction: input.jurisdiction },
    }),
  );

  /** `GET /accounts/{account_id}/artifacts/namespaces` */
  readonly listNamespaces = pagedMethod<
    ListNamespacesInput,
    ListNamespacesOutput,
    Errors<"listNamespaces">
  >(
    this,
    "GET /accounts/{account_id}/artifacts/namespaces",
    errors.listNamespaces,
    (input) => ({
      path: { account_id: input.account_id },
      query: { limit: input.limit, cursor: input.cursor },
    }),
  );

  /** `GET /accounts/{account_id}/artifacts/namespaces/{namespace}` */
  readonly getNamespace = method<
    GetNamespaceInput,
    GetNamespaceOutput,
    Errors<"getNamespace">
  >(
    this,
    "GET /accounts/{account_id}/artifacts/namespaces/{namespace}",
    errors.getNamespace,
    (input) => ({
      path: { account_id: input.account_id, namespace: input.namespace },
    }),
  );

  /** `DELETE /accounts/{account_id}/artifacts/namespaces/{namespace}` */
  readonly deleteNamespace = method<
    DeleteNamespaceInput,
    DeleteNamespaceOutput,
    Errors<"deleteNamespace">
  >(
    this,
    "DELETE /accounts/{account_id}/artifacts/namespaces/{namespace}",
    errors.deleteNamespace,
    (input) => ({
      path: { account_id: input.account_id, namespace: input.namespace },
    }),
  );

  /** `POST /accounts/{account_id}/artifacts/namespaces/{namespace}/repos` */
  readonly createRepository = method<
    CreateRepositoryInput,
    CreateRepositoryOutput,
    Errors<"createRepository">
  >(
    this,
    "POST /accounts/{account_id}/artifacts/namespaces/{namespace}/repos",
    errors.createRepository,
    (input) => ({
      path: { account_id: input.account_id, namespace: input.namespace },
      body: {
        name: input.name,
        description: input.description,
        default_branch: input.default_branch,
        read_only: input.read_only,
      },
    }),
  );

  /** `GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos` */
  readonly listRepositories = pagedMethod<
    ListRepositoriesInput,
    ListRepositoriesOutput,
    Errors<"listRepositories">
  >(
    this,
    "GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos",
    errors.listRepositories,
    (input) => ({
      path: { account_id: input.account_id, namespace: input.namespace },
      query: {
        limit: input.limit,
        cursor: input.cursor,
        search: input.search,
        sort: input.sort,
        direction: input.direction,
      },
    }),
  );

  /** `GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}` */
  readonly getRepository = method<
    GetRepositoryInput,
    GetRepositoryOutput,
    Errors<"getRepository">
  >(
    this,
    "GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}",
    errors.getRepository,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace: input.namespace,
        name: input.name,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}` */
  readonly deleteRepository = method<
    DeleteRepositoryInput,
    DeleteRepositoryOutput,
    Errors<"deleteRepository">
  >(
    this,
    "DELETE /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}",
    errors.deleteRepository,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace: input.namespace,
        name: input.name,
      },
    }),
  );

  /** `POST /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{source_name}/fork` */
  readonly forkRepository = method<
    ForkRepositoryInput,
    ForkRepositoryOutput,
    Errors<"forkRepository">
  >(
    this,
    "POST /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{source_name}/fork",
    errors.forkRepository,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace: input.namespace,
        source_name: input.source_name,
      },
      body: {
        name: input.name,
        description: input.description,
        read_only: input.read_only,
        default_branch_only: input.default_branch_only,
      },
    }),
  );

  /** `POST /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/import` */
  readonly importRepository = method<
    ImportRepositoryInput,
    ImportRepositoryOutput,
    Errors<"importRepository">
  >(
    this,
    "POST /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/import",
    errors.importRepository,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace: input.namespace,
        name: input.name,
      },
      body: {
        url: input.url,
        branch: input.branch,
        depth: input.depth,
        read_only: input.read_only,
      },
    }),
  );

  /** `POST /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/shallow-fork` */
  readonly shallowForkRepository = method<
    ShallowForkRepositoryInput,
    ShallowForkRepositoryOutput,
    Errors<"shallowForkRepository">
  >(
    this,
    "POST /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/shallow-fork",
    errors.shallowForkRepository,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace: input.namespace,
        name: input.name,
      },
      body: {
        source: input.source,
        commit: input.commit,
        message: input.message,
      },
    }),
  );

  /** `GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/refs` */
  readonly listRefs = pagedMethod<
    ListRefsInput,
    ListRefsOutput,
    Errors<"listRefs">
  >(
    this,
    "GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/refs",
    errors.listRefs,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace: input.namespace,
        name: input.name,
      },
      query: { prefix: input.prefix, limit: input.limit, cursor: input.cursor },
    }),
  );

  /** `GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/log` */
  readonly listCommits = method<
    ListCommitsInput,
    ListCommitsOutput,
    Errors<"listCommits">
  >(
    this,
    "GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/log",
    errors.listCommits,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace: input.namespace,
        name: input.name,
      },
      query: { ref: input.ref, limit: input.limit, offset: input.offset },
    }),
  );

  /** `GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/commit/{hash}` */
  readonly getCommit = method<
    GetCommitInput,
    GetCommitOutput,
    Errors<"getCommit">
  >(
    this,
    "GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/commit/{hash}",
    errors.getCommit,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace: input.namespace,
        name: input.name,
        hash: input.hash,
      },
    }),
  );

  /** `GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/tree` */
  readonly listTree = pagedMethod<
    ListTreeInput,
    ListTreeOutput,
    Errors<"listTree">
  >(
    this,
    "GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/tree",
    errors.listTree,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace: input.namespace,
        name: input.name,
      },
      query: {
        ref: input.ref,
        path: input.path,
        recursive: input.recursive,
        max_depth: input.max_depth,
        limit: input.limit,
        cursor: input.cursor,
      },
    }),
  );

  /** `GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/tree/{hash}` */
  readonly getTree = method<GetTreeInput, GetTreeOutput, Errors<"getTree">>(
    this,
    "GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/tree/{hash}",
    errors.getTree,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace: input.namespace,
        name: input.name,
        hash: input.hash,
      },
    }),
  );

  /** `GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/blob/{hash}` */
  readonly getBlob = answerMethod<
    GetBlobInput,
    GetBlobOutput,
    Errors<"getBlob">
  >(
    this,
    "GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/blob/{hash}",
    errors.getBlob,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace: input.namespace,
        name: input.name,
        hash: input.hash,
      },
    }),
    { headers: { "content-type": "string", "cache-control": "string" } },
  );

  /** `GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/file` */
  readonly getFile = answerMethod<
    GetFileInput,
    GetFileOutput,
    Errors<"getFile">
  >(
    this,
    "GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/file",
    errors.getFile,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace: input.namespace,
        name: input.name,
      },
      query: { ref: input.ref, path: input.path },
    }),
    { headers: { "content-type": "string", "cache-control": "string" } },
  );

  /** `GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/raw/{ref}/{path}` */
  readonly getRawFile = answerMethod<
    GetRawFileInput,
    GetRawFileOutput,
    Errors<"getRawFile">
  >(
    this,
    "GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/raw/{ref}/{path}",
    errors.getRawFile,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace: input.namespace,
        name: input.name,
        ref: input.ref,
        path: input.path,
      },
    }),
    {
      headers: {
        "content-type": "string",
        "content-security-policy": "string",
        "cache-control": "string",
      },
    },
  );

  /** `POST /accounts/{account_id}/artifacts/namespaces/{namespace}/tokens` */
  readonly createToken = method<
    CreateTokenInput,
    CreateTokenOutput,
    Errors<"createToken">
  >(
    this,
    "POST /accounts/{account_id}/artifacts/namespaces/{namespace}/tokens",
    errors.createToken,
    (input) => ({
      path: { account_id: input.account_id, namespace: input.namespace },
      body: { repo: input.repo, scope: input.scope, ttl: input.ttl },
    }),
  );

  /** `GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/tokens` */
  readonly listTokens = pagedMethod<
    ListTokensInput,
    ListTokensOutput,
    Errors<"listTokens">
  >(
    this,
    "GET /accounts/{account_id}/artifacts/namespaces/{namespace}/repos/{name}/tokens",
    errors.listTokens,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace: input.namespace,
        name: input.name,
      },
      query: { state: input.state, page: input.page, per_page: input.per_page },
    }),
  );

  /** `DELETE /accounts/{account_id}/artifacts/namespaces/{namespace}/tokens/{id}` */
  readonly deleteToken = method<
    DeleteTokenInput,
    DeleteTokenOutput,
    Errors<"deleteToken">
  >(
    this,
    "DELETE /accounts/{account_id}/artifacts/namespaces/{namespace}/tokens/{id}",
    errors.deleteToken,
    (input) => ({
      path: {
        account_id: input.account_id,
        namespace: input.namespace,
        id: input.id,
      },
    }),
  );
}
