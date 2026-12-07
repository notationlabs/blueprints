/**
 * The options of a Blueprints client of any provider, which each provider's
 * client options extend.
 */
export interface ClientOptions {
  /**
   * How long one request may take, in milliseconds. A call's own
   * `requestTimeout` overrides it.
   */
  requestTimeout?: number;
}
