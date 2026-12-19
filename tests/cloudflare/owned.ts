/**
 * Returns the records, and throws when `isOwn` refuses one of their names. The
 * zone has records of others, and a filter that the API ignores returns them
 * too, so a test checks the names itself before it changes or deletes a record.
 */
export function owned<R extends { name?: string | null }>(
  records: readonly R[],
  isOwn: (name: string) => boolean,
): readonly R[] {
  const foreign = records.filter(({ name }) => !name || !isOwn(name));
  if (foreign.length)
    throw new Error(
      `the list has ${foreign.length} records that aren't expected here`,
    );
  return records;
}
