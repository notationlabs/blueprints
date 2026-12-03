import type { Call } from "../../../schema/index.d.ts";
import { serviceIdOf } from "../files/services.ts";
import { isRestCall, operationKey } from "../queries/calls.ts";
import { requestOf, responseOf, valueTypes } from "../writers/client-types.ts";
import type { Check, Subject } from "./subject.ts";

type Listing = { subject: Subject; call: Call };

// The input and output types of a listed call. Each value type is written as
// its literals rather than its alias name, so that the types of two blueprints
// compare by structure. The types are an error when they can't be written.
const types = ({ subject, call }: Listing) => {
  const values = new Map(
    [...valueTypes(subject.blueprint)].map(([path, { source }]) => [
      path,
      { name: source, source },
    ]),
  );
  try {
    return {
      input: requestOf(subject.blueprint, call, values).type,
      output: responseOf(subject.blueprint, call, values),
    };
  } catch (error) {
    return { error: (error as Error).message };
  }
};

// Two blueprints of a service can list the same REST call. Every blueprint
// that lists a call gives it the same function name, input and output, and
// two calls don't share a function name. The subject gets the errors of the
// groups that it is in.
export const functionsAgree: Check = (subject, all) => {
  const service = serviceIdOf(subject.blueprint.id);
  const listings = all
    .filter((s) => serviceIdOf(s.blueprint.id) === service)
    .flatMap((s) =>
      s.blueprint.calls
        .filter(isRestCall)
        .map((call): Listing => ({ subject: s, call })),
    );
  const hasSubject = (group: Listing[]) =>
    group.some((l) => l.subject === subject);
  const errors: string[] = [];

  const byCall = Map.groupBy(listings, ({ call }) => operationKey(call.name));
  for (const group of byCall.values()) {
    if (!hasSubject(group)) continue;
    const name = group[0]!.call.name;
    const ids = group.map((l) => l.subject.blueprint.id).join(", ");
    const functions = new Set(group.map((l) => l.call.function));
    if (functions.size > 1) {
      errors.push(
        `call ${name} has different function names in ${ids}: ${[...functions].join(", ")}`,
      );
    }
    if (group.length < 2) continue;
    // A blueprint whose types can't be written fails to generate its client,
    // and its types can't be compared with the others.
    const written = group.map(types);
    if (written.some((t) => "error" in t)) continue;
    for (const part of ["input", "output"] as const) {
      if (new Set(written.map((t) => t[part])).size > 1) {
        errors.push(
          `call ${name} has different ${part}s in ${ids}. A call shared by two blueprints must have the same ${part} in each.`,
        );
      }
    }
  }

  const named = listings.filter((l) => l.call.function !== undefined);
  const byFunction = Map.groupBy(named, ({ call }) => call.function!);
  for (const [fn, group] of byFunction) {
    if (!hasSubject(group)) continue;
    const calls = [...new Set(group.map((l) => operationKey(l.call.name)))];
    if (calls.length > 1) {
      const names = calls.map(
        (key) =>
          group.find((l) => operationKey(l.call.name) === key)!.call.name,
      );
      errors.push(
        `calls ${names.join(" and ")} have the same function name ${fn}`,
      );
    }
  }
  return errors;
};

// The placeholders in a REST call's path are the names that its `sends` gives
// in the path. The function of a call that leaves one out throws on each call.
export const pathParamsAreSent: Check = ({ blueprint }) =>
  blueprint.calls.filter(isRestCall).flatMap((call) => {
    const placeholders = new Set(
      [...call.name.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]!),
    );
    const sent = new Set(
      call.sends.filter((s) => s.in === "path").map((s) => s.path),
    );
    return [
      ...[...placeholders]
        .filter((name) => !sent.has(name))
        .map((name) => `call ${call.name} doesn't send its path name ${name}`),
      ...[...sent]
        .filter((name) => !placeholders.has(name))
        .map(
          (name) =>
            `call ${call.name} sends ${name} in the path, and its path has no {${name}}`,
        ),
    ];
  });
