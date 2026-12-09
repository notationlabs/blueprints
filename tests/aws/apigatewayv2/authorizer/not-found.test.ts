import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, destroyApi, failure } from "../helpers.ts";
import { missingApiId } from "../guard.ts";
import { jwtInput, unthrottled } from "./helpers.ts";

const create = apis();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await unthrottled(() => create("auth-not-found"))).ApiId!;
});

// An ID in the format of an authorizer's that no authorizer has.
const missingAuthorizerId = "zzzzzz";

const invalidAuthorizer = {
  kind: "not found",
  code: "NotFoundException",
  status: 404,
  message: "Invalid Authorizer identifier specified",
};

const invalidApi = {
  kind: "not found",
  code: "NotFoundException",
  status: 404,
  message: "Invalid API identifier specified {AccountId}:{ApiId}",
};

test("GetAuthorizer, UpdateAuthorizer and DeleteAuthorizer of an authorizer that the API doesn't have are NotFoundException 404 'Invalid Authorizer identifier specified'", async () => {
  const key = { ApiId, AuthorizerId: missingAuthorizerId };
  for (const call of [
    apigw.getAuthorizer(key),
    apigw.updateAuthorizer({ ...key, Name: "x" }),
    apigw.deleteAuthorizer(key),
  ]) {
    expectError(await failure(call), AwsNotFoundError, invalidAuthorizer);
  }
});

test("on an API that doesn't exist, GetAuthorizer is 'Invalid Authorizer identifier specified', UpdateAuthorizer and DeleteAuthorizer 'Invalid API identifier specified', GetAuthorizers answers no items, and CreateAuthorizer is ConflictException 409 'Unable to complete operation due to concurrent modification'", async () => {
  const key = { ApiId: missingApiId, AuthorizerId: missingAuthorizerId };
  expectError(
    await failure(apigw.getAuthorizer(key)),
    AwsNotFoundError,
    invalidAuthorizer,
  );
  for (const call of [
    apigw.updateAuthorizer({ ...key, Name: "x" }),
    apigw.deleteAuthorizer(key),
  ]) {
    const error = await failure(call);
    expectError(error, AwsNotFoundError, invalidApi);
    expect(error.message).toMatch(new RegExp(`^.*:${missingApiId}$`));
  }
  const { Items } = await apigw.getAuthorizers({ ApiId: missingApiId });
  expect(Items).toEqual([]);
  // The same answer three times: it isn't a modification that ends.
  for (let attempt = 0; attempt < 3; attempt++) {
    expectError(
      await failure(
        apigw.createAuthorizer(jwtInput(missingApiId, "on-missing-api")),
      ),
      AwsInvalidInputError,
      {
        kind: "invalid input",
        code: "ConflictException",
        status: 409,
        message:
          "Unable to complete operation due to concurrent modification. Please try again later.",
      },
    );
  }
});

test("DeleteAuthorizer deletes the authorizer at once: GetAuthorizer is then NotFoundException and GetAuthorizers leaves it out", async () => {
  const { AuthorizerId } = await apigw.createAuthorizer(
    jwtInput(ApiId, "deleted"),
  );
  await apigw.deleteAuthorizer({ ApiId, AuthorizerId: AuthorizerId! });
  expectError(
    await failure(apigw.getAuthorizer({ ApiId, AuthorizerId: AuthorizerId! })),
    AwsNotFoundError,
    invalidAuthorizer,
  );
  const { Items } = await apigw.getAuthorizers({ ApiId });
  expect(Items!.map((a) => a.AuthorizerId)).not.toContain(AuthorizerId);
});

test("deleting the API deletes its authorizers: GetAuthorizer is then NotFoundException and GetAuthorizers answers no items", async () => {
  const { ApiId: doomed } = await unthrottled(() => create("auth-api-deleted"));
  const { AuthorizerId } = await apigw.createAuthorizer(
    jwtInput(doomed!, "with-api"),
  );
  await destroyApi(doomed!);
  expectError(
    await failure(
      apigw.getAuthorizer({ ApiId: doomed!, AuthorizerId: AuthorizerId! }),
    ),
    AwsNotFoundError,
    invalidAuthorizer,
  );
  const { Items } = await apigw.getAuthorizers({ ApiId: doomed! });
  expect(Items).toEqual([]);
});
