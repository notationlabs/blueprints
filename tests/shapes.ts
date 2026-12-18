/** Stands for a provider value that doesn't fit its shape. */
export const UNRECORDED = "(not recorded)";

/**
 * Says which facts of a provider's answer an observation keeps. No shape keeps
 * text that the provider wrote. Text becomes a literal or label from the
 * observation's code, or {@link UNRECORDED}, so a credential or a log line
 * can't reach a saved observation.
 */
export type Shape<T> = {
  /** Keeps what the shape allows of a provider's value. */
  record(value: unknown): T;
  /** Whether `record` could have returned the value. */
  accepts(value: unknown): boolean;
};

const shapes = new WeakSet<object>();

/** Whether a function of this module made the shape. */
export const isShape = (shape: object) => shapes.has(shape);

function shape<T>(
  record: (value: unknown) => T | undefined,
  accepts: (value: unknown) => boolean,
): Shape<T> {
  const made: Shape<T> = Object.freeze({
    record: (value: unknown) => record(value) ?? (UNRECORDED as T),
    accepts: (value: unknown) => value === UNRECORDED || accepts(value),
  });
  shapes.add(made);
  return made;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const flag = () => {
  const accepts = (value: unknown) => typeof value === "boolean";
  return shape(
    (value) => (accepts(value) ? (value as boolean) : undefined),
    accepts,
  );
};

export const number = () =>
  shape(
    (value) => (Number.isFinite(value) ? (value as number) : undefined),
    Number.isFinite,
  );

/** A time that starts with its date, kept as ISO 8601 in UTC. */
export const time = () => {
  const record = (value: unknown) =>
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}/.test(value) &&
    !isNaN(Date.parse(value))
      ? new Date(value).toISOString()
      : undefined;
  return shape(record, (value) => record(value) === value);
};

/** One of the texts that the observation lists. */
export const oneOf = <const T extends string>(...texts: T[]) => {
  const accepts = (value: unknown) => texts.includes(value as T);
  return shape((value) => (accepts(value) ? (value as T) : undefined), accepts);
};

/** The name of the first pattern that matches a text, without the text. */
export const label = <K extends string>(patterns: Record<K, RegExp>) => {
  const entries = Object.entries(patterns) as [K, RegExp][];
  return shape(
    (value) =>
      typeof value === "string"
        ? entries.find(([, pattern]) => value.search(pattern) !== -1)?.[0]
        : undefined,
    (value) => entries.some(([name]) => name === value),
  );
};

export const list = <T>(item: Shape<T>) =>
  shape(
    (value) => (Array.isArray(value) ? value.map(item.record) : undefined),
    (value) => Array.isArray(value) && value.every(item.accepts),
  );

/** The listed fields of an object. The names of the others are dropped too. */
export const fields = <T extends Record<string, unknown>>(of: {
  [K in keyof T]: Shape<T[K]>;
}) => {
  const entries = Object.entries(of) as [string, Shape<unknown>][];
  return shape(
    (value) =>
      isRecord(value)
        ? (Object.fromEntries(
            entries.map(([name, field]) => [name, field.record(value[name])]),
          ) as T)
        : undefined,
    (value) =>
      isRecord(value) &&
      Object.keys(value).length === entries.length &&
      entries.every(
        ([name, field]) =>
          Object.hasOwn(value, name) && field.accepts(value[name]),
      ),
  );
};
