import type { Call, Mapping } from "../../../schema/index.d.ts";
import { asArray } from "../../utils/array.ts";
import { serviceIdOf } from "../files/services.ts";
import {
  callProblems,
  callsOfStep,
  isRestCall,
  memberProblems,
  operationKey,
} from "../queries/calls.ts";
import { nestedFields } from "../queries/fields.ts";
import { isInside } from "../queries/paths.ts";
import { formsOf, templateProblems } from "../queries/templates.ts";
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

  const named = listings.filter((l) => l.call.clientFunction !== undefined);
  const byFunction = Map.groupBy(named, ({ call }) => call.clientFunction!);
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

// `omittedFromResponseWhen` says when an answer leaves out a path of a call's
// response. A path in the call's request has no answer to be left out of.
export const omittedFromResponseWhenIsInReturns: Check = ({ blueprint }) =>
  blueprint.calls.flatMap((call) =>
    call.sends
      .filter((send) => "omittedFromResponseWhen" in send)
      .map(
        (send) =>
          `call ${call.name} sends ${send.path} with omittedFromResponseWhen, which only a path in returns has`,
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

// A request alternative can require the container only for that branch.
export const containerAgreesWithMembers: Check = ({ blueprint }) => {
  const fields = new Map(
    nestedFields(blueprint.fields).map(({ path, field }) => [path, field]),
  );
  return blueprint.calls.flatMap((call) =>
    call.sends
      .filter(
        (send) =>
          !("field" in send) &&
          !send.required &&
          !call.requiresAtLeastOneOf?.includes(send.path) &&
          !call.inputChoices?.some((choice) =>
            choice.oneOf.some((group) => group.includes(send.path)),
          ),
      )
      .flatMap((container) =>
        call.sends
          .filter(
            (send): send is Mapping =>
              "field" in send &&
              isInside(send.path, container.path) &&
              // An entry can require a member in a list that can be left out.
              !send.path.slice(container.path.length).includes("[]") &&
              asArray(fields.get(send.field)?.requiredBy).some(
                (r) => r.call === call.name,
              ),
          )
          .map(
            (send) =>
              `call ${call.name} sends ${container.path} without required, but its member ${send.path} maps ${send.field}, whose requiredBy names the call. Give ${container.path} required: true.`,
          ),
      ),
  );
};

// Reports call-level payload and mapping errors via `callProblems`. The client
// generator enforces the same rules and throws on the first violation.
export const callNamesFit: Check = ({ blueprint }) =>
  blueprint.calls.flatMap((call) =>
    callProblems(blueprint, call).map(
      (problem) => `call ${call.name} ${problem}`,
    ),
  );

// A template on a name in a call's sends builds the name's value from fields
// of a blueprint of the service, as `templateProblems` says. Each function of
// a service builds one form, which the client generator also refuses.
export const templatesFit: Check = (subject, all) => {
  const service = all
    .filter(
      (s) => serviceIdOf(s.blueprint.id) === serviceIdOf(subject.blueprint.id),
    )
    .map((s) => s.blueprint);
  const problems = subject.blueprint.calls.flatMap((call) =>
    templateProblems(subject.blueprint, call, service).map(
      (problem) => `call ${call.name} ${problem}`,
    ),
  );
  const forms = formsOf(service);
  for (const form of forms.filter((f) => f.owner === subject.blueprint)) {
    const first = forms.find(
      (f) => f.builderFunction === form.builderFunction,
    )!;
    if (first === form) continue;
    if (first.value !== form.value || first.of !== form.of) {
      problems.push(
        `call ${form.call.name} sends ${form.path} with the template ${form.builderFunction}, which differs from the one that ${first.call.name} sends in ${first.owner.id}. A function builds one form.`,
      );
    }
  }
  return problems;
};

// A name that maps a list field has the whole list as its value, so its path
// can step into a list only where the field is inside that list, or into the
// list of resources that a call carries: the list of a list call's answer,
// such as `result.domains[]`, a list that another answer starts with, such as
// `result[]`, or the request's whole body, such as `$[]`. A path such as
// `Configuration.Layers[].Arn` for the list<string> field `Layers` steps into
// the field's own list, which types each `Arn` as the whole list.
export const listFieldsAreMappedWhole: Check = ({ blueprint, fields }) => {
  const byPath = new Map(fields.map(({ path, field }) => [path, field]));
  const listCalls = new Set(
    blueprint.operations
      .filter((operation) => operation.name === "list")
      .flatMap((operation) => operation.steps.flatMap(callsOfStep)),
  );
  return blueprint.calls.flatMap((call) =>
    (["sends", "returns"] as const).flatMap((side) =>
      call[side].flatMap((name) => {
        if (!("field" in name)) return [];
        if (!byPath.get(name.field)?.type.startsWith("list<")) return [];
        // A `[]` that ends the path sends each entry as the field, as
        // `requestOptional` in the client generator says.
        const steps = name.path.match(/\[\d*\](?!$)/g) ?? [];
        const carried =
          side === "returns"
            ? listCalls.has(call.name) || /^[^.]*\[/.test(name.path)
            : name.path.startsWith("$[");
        const own = name.field.match(/\[\]/g) ?? [];
        if (steps.length - (carried ? 1 : 0) <= own.length) return [];
        return [
          `call ${call.name} ${side} ${name.path}, which maps the list field ${name.field} and steps into a list that the field isn't inside. A name that maps a list field has the whole list. Give the field the type list<object> with the entries' members as its fields, or map a field inside the list.`,
        ];
      }),
    ),
  );
};
