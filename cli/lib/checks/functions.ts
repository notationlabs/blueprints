import type { Call } from "../../../schema/index.d.ts";
import { serviceIdOf } from "../files/services.ts";
import { isRestCall, memberProblems, operationKey } from "../queries/calls.ts";
import type { Check, Subject } from "./subject.ts";

type Listing = { subject: Subject; call: Call };

// A call is listed by one blueprint of its service, because the client
// generator refuses a call that two blueprints list until a method can take
// the errors of each. Two calls of a service don't share a function name. The
// subject gets the errors of the groups that it is in.
export const callsHaveOneBlueprint: Check = (subject, all) => {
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
    if (group.length < 2 || !hasSubject(group)) continue;
    const ids = [...new Set(group.map((l) => l.subject.blueprint.id))];
    errors.push(
      `call ${group[0]!.call.name} is listed more than once, in ${ids.join(", ")}. A call can have only one blueprint in its service.`,
    );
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

// `required` says that a call refuses a request without a name. A path in the
// call's response is not in a request.
export const requiredIsInSends: Check = ({ blueprint }) =>
  blueprint.calls.flatMap((call) =>
    call.returns
      .filter((ret) => "required" in ret)
      .map(
        (ret) =>
          `call ${call.name} returns ${ret.path} with required, which only a path in sends has`,
      ),
  );

// The members of unmapped names fit them, as `memberProblems` says. The
// client generator throws for the same problems.
export const unmappedMembersFit: Check = ({ blueprint }) =>
  blueprint.calls.flatMap((call) =>
    (["sends", "returns"] as const).flatMap((side) =>
      memberProblems(side, call[side]).map(
        (problem) => `call ${call.name} ${problem}`,
      ),
    ),
  );
