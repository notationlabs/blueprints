import { sources } from "@notation/1password/stateless";
import * as cloudflare from "@notation/cloudflare/services";
import { defineConfig } from "@notation/core/config";

export default defineConfig({
  app: "blueprints-test-cache",
  entry: "infra/main.ts",
  state: cloudflare.stateStore({
    name: "blueprints-test-cache-state",
    url: "https://blueprints-test-cache-state.notation.workers.dev",
    // In the item "Blueprints Infra" of the vault secrets-notation-testing.
    token: new sources.Field("state-token", {
      config: {
        reference:
          "op://kuvn4ressn7kqqfi3we6y633b4/ycwloanqcqhga2k67e5yldpyhm/add more/BLUEPRINTS_CACHE_STATE_TOKEN",
      },
    }).credentials.value,
  }),
  defaultStage: "prod",
});
