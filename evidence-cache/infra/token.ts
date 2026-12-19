import { OnePasswordSecret } from "@notation/1password/resources";

/**
 * The token that `pok test` sends. It is in the item "Blueprints Infra" of the
 * vault secrets-notation-testing.
 */
export const cacheToken = new OnePasswordSecret("evidence-token", {
  config: {
    reference:
      "op://kuvn4ressn7kqqfi3we6y633b4/ycwloanqcqhga2k67e5yldpyhm/add more/BLUEPRINTS_CACHE_TOKEN",
    track: "scrypt",
  },
});
