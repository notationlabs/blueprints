import { Zones } from "../../../blueprints/cloudflare/zones.ts";

export { accountId, failure } from "../helpers.ts";

// The test zone is shared, so the tests of this service only read it.
export const zones = new Zones();
export const zone_id = process.env.CLOUDFLARE_TEST_ZONE_ID!;
export const zoneName = process.env.CLOUDFLARE_TEST_ZONE_NAME!;
export const unknown = "0".repeat(32);
