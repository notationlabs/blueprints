import type { Check } from "./subject.ts";

// `findErrorEntry` matches an entry by its code, message or status, so an
// entry with none of them matches no error.
export const errorsAreMatchable: Check = ({ blueprint }) =>
  blueprint.errors.flatMap((e, i) =>
    e.code === undefined && e.message === undefined && e.status === undefined
      ? [
          `errors[${i}] (${e.kind}) has none of code, message and status, so no error matches it`,
        ]
      : [],
  );
