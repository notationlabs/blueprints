import { setTimeout as sleep } from "node:timers/promises";
import { expect } from "vitest";
import type { GetStageOutput } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { apigw } from "../helpers.ts";

/** The answer to a call that names a stage that the API doesn't have. */
export const stageNotFound = {
  kind: "not found",
  code: "NotFoundException",
  status: 404,
  message: "Invalid stage identifier specified",
};

/** The answer to a call that names an API that doesn't exist. */
export const apiNotFound = {
  kind: "not found",
  code: "NotFoundException",
  status: 404,
  message: "Invalid API identifier specified {AccountId}:{ApiId}",
};

/** The answer to a request with a value that API Gateway refuses. */
export const badRequest = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

/**
 * Creates an HTTP proxy integration to example.com and a route with the key
 * `RouteKey` that targets it, so that the API can be deployed.
 */
export async function addRoute(ApiId: string, RouteKey: string) {
  const { IntegrationId } = await apigw.createIntegration({
    ApiId,
    IntegrationType: "HTTP_PROXY",
    IntegrationMethod: "GET",
    IntegrationUri: "https://example.com",
    PayloadFormatVersion: "1.0",
  });
  return apigw.createRoute({
    ApiId,
    RouteKey,
    Target: `integrations/${IntegrationId}`,
  });
}

/**
 * Reads the stage until `done` holds for it, for up to a minute, and returns
 * the last read.
 */
export async function waitForStage(
  ApiId: string,
  StageName: string,
  done: (stage: GetStageOutput) => boolean,
): Promise<GetStageOutput> {
  const started = Date.now();
  for (;;) {
    const stage = await apigw.getStage({ ApiId, StageName });
    if (done(stage)) return stage;
    expect(Date.now() - started).toBeLessThan(60_000);
    await sleep(1000);
  }
}
