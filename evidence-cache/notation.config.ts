import * as cloudflare from "@notation/cloudflare/services";
import { defineConfig } from "@notation/core/config";
import { secrets } from "@notation/std/stateless";

export default defineConfig({
  app: "blueprints-evidence",
  entry: "infra/main.ts",
  state: cloudflare.stateStore({
    name: "blueprints-evidence-state",
    url: "https://blueprints-evidence-state.notation.workers.dev",
    token: new secrets.Dotenv("state-token", {
      config: { path: ".env", key: "NOTATION_STATE_TOKEN" },
    }),
  }),
  defaultStage: "prod",
});
