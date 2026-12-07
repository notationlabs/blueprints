// Generated from blueprints/aws/client.ts by `pok generate`. Do not edit.

// The parts of the generated AWS clients that are the same in every service.
// A generated client extends AwsClient, passing it an SDK client of its
// service that it builds from its options, and makes each of its methods with
// the `method` of `serviceMethod`.
//
// Each AWS service is its own package, such as `@notation/blueprints-aws-cloudwatch-logs`
// in `blueprints/aws/cloudwatch-logs`, and `pok generate` copies this module into each
// one as `client.ts`. Nothing here names the SDK's types, so that the
// packages' declarations don't depend on the SDK's.

import type { BlueprintError } from "@notation/blueprints-core";
import { clientMethod } from "@notation/blueprints-core/internal";

/** The credentials of an AWS identity. */
export interface Credentials {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
  /** When the credentials stop working. The SDK asks for new ones before. */
  expiration?: Date;
}

/**
 * The options of an AWS client. On Node, the SDK reads a region and
 * credentials that the options don't give from the environment and the shared
 * config files. Workers and browsers have neither, so a client there must be
 * given `region` and `credentials`.
 */
export interface ClientOptions {
  /**
   * The region, such as `us-east-1`. On Node, `AWS_REGION` from the
   * environment, or the profile's region in the shared config files, by
   * default.
   */
  region?: string;
  /**
   * The profile of the shared config and credentials files that the region and
   * credentials are read from. On Node, `AWS_PROFILE` from the environment, or
   * `default`, by default. Only Node has the files.
   */
  profile?: string;
  /**
   * The credentials, or a function that gives them. On Node, the SDK's default
   * chain, which reads the environment, the shared config files, SSO, and the
   * container's or instance's role, by default.
   */
  credentials?: Credentials | (() => Promise<Credentials>);
  /** The service's URL. The region's endpoint by default. */
  endpoint?: string;
}

/** The options of one call, as the AWS SDK takes them. */
export interface CallOptions {
  abortSignal?: AbortSignal;
  /** How long the request may take, in milliseconds. */
  requestTimeout?: number;
}

/** An SDK client of a service, which sends the service's commands. */
export interface SdkClient {
  send(command: never, options?: CallOptions): Promise<unknown>;
}

// Reads a client's SDK client. Set by AwsClient's static block, so that the
// SDK client stays private and the generated client has no member that isn't
// a method.
let sdkOf: (client: AwsClient) => SdkClient;

/** A client of an AWS service, which the service's client extends. */
export class AwsClient {
  readonly #sdk: SdkClient;

  constructor(sdk: SdkClient) {
    this.#sdk = sdk;
  }

  static {
    sdkOf = (client) => client.#sdk;
  }
}

/**
 * The function that makes the methods of the client of `service`, such as
 * `cloudwatch-logs`. A method sends the command that `command` makes from its input with
 * the client's SDK client, and throws what the SDK throws, tagged with the
 * call's blueprint error and details.
 */
export const serviceMethod =
  (service: string) =>
  <Input, Output, Errors extends BlueprintError>(
    client: AwsClient,
    name: string,
    errors: readonly Errors[],
    command: (input: Input) => unknown,
  ) =>
    clientMethod(
      `aws/${service} ${name}`,
      errors,
      () => ({
        provider: "AWS",
        service,
        call: name,
        command: `${name}Command`,
      }),
      (input: Input, options?: CallOptions) =>
        sdkOf(client).send(command(input) as never, options) as Promise<Output>,
    );
