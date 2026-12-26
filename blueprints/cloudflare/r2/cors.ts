// Generated from cors.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  jurisdiction: ["default", "eu", "us", "fedramp", "fedramp-high"],
  "rules[].allowed.methods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
} as const;

/** The values of `jurisdiction`. */
export type CorsPolicyJurisdiction = (typeof values.jurisdiction)[number];

/** The values of `rules[].allowed.methods`. */
export type CorsPolicyRulesAllowedMethods =
  (typeof values)["rules[].allowed.methods"][number];

/** The R2 CORS policy, with the fields of all of its calls. */
export type CorsPolicy = {
  account_id: string;
  bucket_name: string;
  jurisdiction: CorsPolicyJurisdiction;
  rules?: Array<{
    id?: string;
    allowed?: {
      methods?: Array<CorsPolicyRulesAllowedMethods>;
      origins?: Array<string>;
      headers?: Array<string>;
    };
    exposeHeaders?: Array<string>;
    maxAgeSeconds?: number;
  }>;
};
