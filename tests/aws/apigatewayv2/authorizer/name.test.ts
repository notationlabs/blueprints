import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure } from "../helpers.ts";
import { jwtInput, unthrottled } from "./helpers.ts";

const create = apis();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await unthrottled(() => create("auth-name"))).ApiId!;
});

const badRequest = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

test("a name that another authorizer of the API has is refused by CreateAuthorizer, with the same input too, and by UpdateAuthorizer; a name that differs only in case is another name", async () => {
  const first = await apigw.createAuthorizer(jwtInput(ApiId, "taken"));
  const taken = badRequest(
    "Authorizer name must be unique. Authorizer {Name} already exists in this RestApi.",
  );
  const again = await failure(apigw.createAuthorizer(jwtInput(ApiId, "taken")));
  expectError(again, AwsInvalidInputError, taken);
  expect(again.message).toContain("Authorizer taken already exists");
  const upper = await apigw.createAuthorizer(jwtInput(ApiId, "TAKEN"));
  expect(upper.AuthorizerId).not.toBe(first.AuthorizerId);
  expectError(
    await failure(
      apigw.updateAuthorizer({
        ApiId,
        AuthorizerId: upper.AuthorizerId!,
        Name: "taken",
      }),
    ),
    AwsInvalidInputError,
    taken,
  );
  const { Items } = await apigw.getAuthorizers({ ApiId });
  expect(Items!.map((a) => a.Name).sort()).toEqual(["TAKEN", "taken"]);
});

test("a name of 1024 characters of [a-zA-Z0-9._-] is accepted; one of 1025, an empty one and one with a space or a slash are refused", async () => {
  const long = await apigw.createAuthorizer(
    jwtInput(ApiId, "a._-Z9".repeat(170) + "abcd"),
  );
  expect(long.Name).toHaveLength(1024);
  expectError(
    await failure(apigw.createAuthorizer(jwtInput(ApiId, "n".repeat(1025)))),
    AwsInvalidInputError,
    badRequest(
      "Invalid request input. CreateAuthorizer input is missing authorizer name.",
    ),
  );
  expectError(
    await failure(apigw.createAuthorizer(jwtInput(ApiId, ""))),
    AwsInvalidInputError,
    badRequest("Name cannot be an empty string"),
  );
  for (const name of ["a b", "a/b"]) {
    expectError(
      await failure(apigw.createAuthorizer(jwtInput(ApiId, name))),
      AwsInvalidInputError,
      badRequest(
        "Authorizer name must be <= 1024 characters in length and must match the character set: [a-zA-Z0-9._-]+",
      ),
    );
  }
});
