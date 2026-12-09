import { setTimeout as sleep } from "node:timers/promises";
import type { CreateApiInput } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { apigw, apis, failure } from "../helpers.ts";

/**
 * Makes the call that `call` starts, again while API Gateway answers
 * TooManyRequestsException. API Gateway throttles CreateApi harder than the
 * SDK's retries wait out when other test files create APIs at the same time.
 */
export async function unthrottled<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code !== "TooManyRequestsException" || attempt >= 20) throw error;
      await sleep(2000 + Math.random() * 2000);
    }
  }
}

/**
 * The API's entry in GetApis, which pages through every API of the account.
 * Throws when no page lists the API.
 */
export async function listed(ApiId: string) {
  let NextToken: string | undefined;
  do {
    const page = await apigw.getApis({ NextToken });
    const item = page.Items?.find((i) => i.ApiId === ApiId);
    if (item) return item;
    NextToken = page.NextToken;
  } while (NextToken);
  throw new Error(`GetApis doesn't list ${ApiId}`);
}

/**
 * Registers an afterAll that deletes the file's APIs, and returns a function
 * that creates an HTTP API with the input's values, retrying while CreateApi
 * is throttled, and a function that makes a CreateApi that must fail and
 * returns its error. An API that the second one creates by mistake is deleted
 * too.
 */
export function apiFactory() {
  const create = apis();
  const createApi = (label: string, input: Partial<CreateApiInput> = {}) =>
    unthrottled(() => create(label, input));
  const refusedCreate = (input: Partial<CreateApiInput>) =>
    failure(
      unthrottled(async () => {
        const answer = await apigw.createApi(input as CreateApiInput);
        create.track(answer.ApiId!);
        return answer;
      }),
    );
  return { createApi, refusedCreate };
}
