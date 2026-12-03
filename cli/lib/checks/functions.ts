import type { Call } from "../../../schema/index.d.ts";
import { serviceIdOf } from "../files/services.ts";
import { isRestCall, operationKey } from "../queries/calls.ts";
import { requestOf, valueTypes } from "../writers/client-types.ts";
import type { Check, Subject } from "./subject.ts";

type Listing = { subject: Subject; call: Call };

// Each value type is written as its literals rather than its alias name, so
// that the inputs of two blueprints compare by structure. The input is an
// error when it can't be written.
const input = ({ subject, call }: Listing) => {
  const values = new Map(
    [...valueTypes(subject.blueprint)].map(([path, { source }]) => [
      path,
      { name: source, source },
    ]),
  );
  try {
    return { type: requestOf(subject.blueprint, call, values).type };
  } catch (error) {
    return { error: (error as Error).message };
  }
};

// Two blueprints of a service can list the same REST call. Every blueprint
// that lists a call gives it the same function name and the same input, and
// two calls don't share a function name. The subject gets the errors of the
// calls that it lists.
export const functionsAgree: Check = (subject, all) => {
  const service = serviceIdOf(subject.blueprint.id);
  const groups = Map.groupBy(
    all
      .filter((s) => serviceIdOf(s.blueprint.id) === service)
      .flatMap((s) =>
        s.blueprint.calls
          .filter(isRestCall)
          .map((call): Listing => ({ subject: s, call })),
      ),
    ({ call }) => operationKey(call.name),
  );
  const listsCall = (listings: Listing[]) =>
    listings.some((l) => l.subject === subject);
  const errors: string[] = [];
  const owners = new Map<string, Listing[]>();
  for (const listings of groups.values()) {
    const name = listings[0]!.call.name;
    const ids = listings.map((l) => l.subject.blueprint.id).join(", ");
    const functions = new Set(listings.map((l) => l.call.function));
    if (listsCall(listings) && functions.size > 1) {
      errors.push(
        `call ${name} has different function names in ${ids}: ${[...functions].join(", ")}`,
      );
    }
    if (listsCall(listings) && listings.length > 1) {
      const inputs = listings.map(input);
      const types = new Set(inputs.flatMap((i) => i.type ?? []));
      // `clientTypesCanBeWritten` reports an input that can't be written, on
      // its own blueprint. The other inputs can't be compared with it.
      if (inputs.every((i) => i.type !== undefined) && types.size > 1) {
        errors.push(
          `call ${name} has different inputs in ${ids}. A call shared by two blueprints must have the same input in each.`,
        );
      }
    }
    for (const fn of functions) {
      const owner = owners.get(fn!);
      if (!owner) owners.set(fn!, listings);
      else if (listsCall(owner) || listsCall(listings)) {
        errors.push(
          `calls ${owner[0]!.call.name} and ${name} have the same function name ${fn}`,
        );
      }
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
