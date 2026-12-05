import type { Call } from "../../../schema/index.d.ts";
import { serviceIdOf } from "../files/services.ts";
import {
  hasGeneratedFunction,
  isRestCall,
  operationKey,
} from "../queries/calls.ts";
import {
  requestOf,
  responseOf,
  sdkRequestOf,
  valueTypes,
} from "../writers/client-types.ts";
import type { Check, Subject } from "./subject.ts";

type Listing = { subject: Subject; call: Call };

const attempt = (write: () => string) => {
  try {
    return write();
  } catch {
    return undefined;
  }
};

// A request's places, by member name, in sorted order.
const sortedPlaces = (places: Map<string, string[]>) =>
  [...places]
    .map(([name, inPlaces]) => `${name} in ${[...inPlaces].sort().join(", ")}`)
    .sort()
    .join("; ");

// The input and output of a listed call, written so that those of two
// blueprints compare by structure: each value type is written as its literals
// rather than its alias name, and the literals and the members of each object
// are in sorted order. The input also has the places in the request that each
// member is sent to. An input or output is undefined when it can't be
// written.
const types = ({ subject, call }: Listing) => {
  const values = new Map(
    [...valueTypes(subject.blueprint)].map(([path, { literals }]) => {
      const source = [...new Set(literals)].sort().join(" | ");
      return [path, { name: source, source, literals }];
    }),
  );
  const { blueprint } = subject;
  return {
    input: attempt(() => {
      if (!isRestCall(call)) return sdkRequestOf(blueprint, call, values, true);
      const { type, places } = requestOf(blueprint, call, values, true);
      return `${type} (${sortedPlaces(places)})`;
    }),
    output: attempt(() => responseOf(blueprint, call, values, true)),
  };
};

// Two blueprints of a service can list the same call. Every blueprint that
// lists a call gives it the same input and output, and, for a REST call, the
// same function name, and two calls don't share a function name. A REST call
// has a generated function in every blueprint that lists it, or in none. The
// service's client has one method for the call, with the types of the first
// blueprint, so the method fits each blueprint. The subject gets the errors of
// the groups that it is in.
export const functionsAgree: Check = (subject, all) => {
  const service = serviceIdOf(subject.blueprint.id);
  const listings = all
    .filter((s) => serviceIdOf(s.blueprint.id) === service)
    .flatMap((s) =>
      s.blueprint.calls.map((call): Listing => ({ subject: s, call })),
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
    const [generated, byHand] = [
      group.filter((l) => hasGeneratedFunction(l.call)),
      group.filter((l) => !hasGeneratedFunction(l.call)),
    ].map((g) => g.map((l) => l.subject.blueprint.id).join(", "));
    if (generated && byHand) {
      errors.push(
        `call ${name} sends a multipart body in ${byHand} and not in ${generated}. A call shared by two blueprints must send its body the same way in each.`,
      );
      continue;
    }
    // A blueprint whose types can't be written fails to generate its client,
    // and its types can't be compared with the others. The input of a call
    // with a multipart body can't be written.
    const written = group.map(types);
    for (const part of ["input", "output"] as const) {
      const all = written.map((t) => t[part]);
      if (all.includes(undefined)) continue;
      if (new Set(all).size > 1) {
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
    const calls = [
      ...Map.groupBy(group, (l) => operationKey(l.call.name)).values(),
    ].map((same) => same[0]!.call.name);
    if (calls.length > 1) {
      errors.push(
        `calls ${calls.join(" and ")} have the same function name ${fn}`,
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

// `omittedWhen` says when an answer leaves out a path of a call's response. A
// path in the call's request has no answer to be left out of.
export const omittedWhenIsInReturns: Check = ({ blueprint }) =>
  blueprint.calls.flatMap((call) =>
    call.sends
      .filter((send) => "omittedWhen" in send)
      .map(
        (send) =>
          `call ${call.name} sends ${send.path} with omittedWhen, which only a path in returns has`,
      ),
  );
