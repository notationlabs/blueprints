import { sources } from "@notation/std/resources";

/** The token that `pok test` sends, from the `.env` file of the repo. */
export const cacheToken = new sources.Dotenv("cache-token", {
  config: {
    path: "../.env",
    key: "BLUEPRINTS_EVIDENCE_TOKEN",
    track: "scrypt",
  },
});
