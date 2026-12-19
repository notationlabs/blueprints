import { expect, test } from "vitest";
import { dns, failure, zone_id } from "../helpers.ts";

// A scan would add records to review to a zone that others use, so none is
// started here.

test("the list of scanned records gives the records that wait for a review, and their number", async () => {
  const { result, result_info } = await dns.listScannedRecords({ zone_id });
  expect(result_info.total_count).toBeGreaterThanOrEqual(result.length);
  expect(result_info.count).toBe(result.length);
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
