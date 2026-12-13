import type { Blueprint, CallRef } from "../../../schema/index.d.ts";
import { asArray } from "../../utils/array.ts";
import { serviceIdOf } from "../files/services.ts";

/** A call with the `id` of the blueprint that lists it. */
export type CallAt = { blueprintId: string; call: string };

/**
 * The call that `ref` names in a field of the blueprint `from`. A name alone
 * is a call of `from`.
 */
export const callAt = (from: string, ref: CallRef): CallAt =>
  typeof ref === "string" ? { blueprintId: from, call: ref } : ref;

/** The calls that a field's `updatedBy` or `returnedBy`, or a rejected input's `calls`, names. */
export const callsAt = (from: string, refs: CallRef[] | undefined): CallAt[] =>
  (refs ?? []).map((ref) => callAt(from, ref));

/** The names of the calls in `refs` that the blueprint itself lists. */
export const ownCalls = (refs: CallRef[] | undefined) =>
  (refs ?? []).filter((ref): ref is string => typeof ref === "string");

/** Whether `calls` includes the call `name` of the blueprint `blueprintId`. */
export const includesCall = (
  calls: CallAt[],
  blueprintId: string,
  name: string,
) => calls.some((c) => c.blueprintId === blueprintId && c.call === name);

/**
 * The problem with a reference from a field of `from` to a call of another
 * blueprint, or `undefined` when the reference holds. Such a call is made on
 * the resource of `from`, so the call must send a name whose `template` has a
 * form of `from`, such as the stage ARN that API Gateway's TagResource takes.
 * `all` is every blueprint.
 */
export function callRefProblem(
  from: Blueprint,
  ref: CallAt,
  all: Blueprint[],
): string | undefined {
  const named = `${ref.call} of ${ref.blueprintId}`;
  if (ref.blueprintId === from.id) {
    return `names ${named}, its own blueprint. Name a call of its own blueprint by its name alone.`;
  }
  if (serviceIdOf(ref.blueprintId) !== serviceIdOf(from.id)) {
    return `names ${named}, a blueprint of another service. A field can name a call of another blueprint of its own service only.`;
  }
  const owner = all.find((b) => b.id === ref.blueprintId);
  if (!owner) return `names ${named}, which is no blueprint of the service`;
  const call = owner.calls.find((c) => c.name === ref.call);
  if (!call) return `names ${named}, which is no call of that blueprint`;
  const takesFrom = call.sends.some(
    (send) =>
      "template" in send &&
      asArray(send.template).some((form) => form.blueprintId === from.id),
  );
  if (takesFrom) return undefined;
  return `names ${named}, which sends no name with a template form whose blueprintId is ${from.id}. A field can name a call of another blueprint only when the call is made on its own resource.`;
}
