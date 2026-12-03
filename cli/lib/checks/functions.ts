import { serviceIdOf } from "../files/services.ts";
import { isRestCall, operationKey } from "../queries/calls.ts";
import { requestOf, valueTypes } from "../writers/client-types.ts";
import type { Check, Subject } from "./subject.ts";

// The calls of the other blueprints of the subject's service, and of the
// subject itself.
function serviceCalls(subject: Subject, all: Subject[]) {
  const service = serviceIdOf(subject.blueprint.id);
  return all
    .filter((s) => serviceIdOf(s.blueprint.id) === service)
    .flatMap((s) => s.blueprint.calls.map((call) => ({ subject: s, call })));
}

export const functionsAreRest: Check = ({ blueprint }) =>
  blueprint.calls
    .filter((call) => call.function && !isRestCall(call))
    .map(
      (call) =>
        `call ${call.name} has a function, and only a REST call has one: ${call.function}`,
    );

// The generated client already has these names.
const TAKEN = new Set(["call", "errors"]);

export const functionNamesAreFree: Check = ({ blueprint }) =>
  blueprint.calls
    .filter((call) => call.function && TAKEN.has(call.function))
    .map(
      (call) =>
        `call ${call.name} has a function name that the client already uses: ${call.function}`,
    );

// A function name belongs to exactly one call in a service.
export const functionNamesAreUnique: Check = (subject, all) => {
  const others = serviceCalls(subject, all);
  return subject.blueprint.calls.flatMap((call) => {
    if (!call.function) return [];
    const clashes = others.filter(
      (other) =>
        other.call.function === call.function &&
        operationKey(other.call.name) !== operationKey(call.name),
    );
    return clashes.map(
      (other) =>
        `call ${call.name} has the function name ${call.function}, which ${other.subject.blueprint.id} gives to ${other.call.name}`,
    );
  });
};

// A call has the same function name in every blueprint that lists it, and
// the same input.
export const sharedCallsAgree: Check = (subject, all) => {
  const others = serviceCalls(subject, all).filter(
    (other) => other.subject !== subject,
  );
  const input = (s: Subject, name: string) => {
    const call = s.blueprint.calls.find((c) => c.name === name)!;
    try {
      return requestOf(s.blueprint, call, valueTypes(s.blueprint)).type;
    } catch (error) {
      return `(${(error as Error).message})`;
    }
  };
  return subject.blueprint.calls.flatMap((call) =>
    others
      .filter(
        (other) => operationKey(other.call.name) === operationKey(call.name),
      )
      .flatMap((other) => {
        const id = other.subject.blueprint.id;
        const errors: string[] = [];
        if (other.call.function !== call.function) {
          errors.push(
            `call ${call.name} has the function name ${call.function}, and ${id} gives it ${other.call.function}`,
          );
        }
        if (
          isRestCall(call) &&
          input(subject, call.name) !== input(other.subject, other.call.name)
        ) {
          errors.push(
            `call ${call.name} has a different input in ${id}. A call shared by two blueprints must have the same input in both.`,
          );
        }
        return errors;
      }),
  );
};
