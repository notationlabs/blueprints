import { expect, test } from "vitest";
import { dns, failure, zone_id } from "../helpers.ts";

// A scan would add records to review to a zone that others use, so none is
// started here.

test("the list of scanned records is empty in a zone that was not scanned", async () => {
  const { result, result_info } = await dns.listScannedRecords({ zone_id });
  expect(result).toEqual([]);
  expect(result_info).toMatchObject({ count: 0, total_count: 0 });
});

test("a review without a record, or of an unknown one, is refused", async () => {
  for (const body of [{}, { accepts: [], rejects: [] }])
    expect(
      await failure(dns.reviewScannedRecords({ zone_id, ...body } as never)),
    ).toMatchObject({
      status: 400,
      code: "9207",
      matched: { kind: "invalid input" },
    });
  expect(
    await failure(
      dns.reviewScannedRecords({ zone_id, rejects: [{ id: "0".repeat(32) }] }),
    ),
  ).toMatchObject({
    status: 404,
    code: "81044",
    matched: { kind: "not found" },
  });
});
