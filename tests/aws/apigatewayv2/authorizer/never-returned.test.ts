import { expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import { apigw, apis } from "../helpers.ts";
import { jwtInput } from "./helpers.ts";

const createApi = apis();

test("CreateAuthorizer, GetAuthorizer, UpdateAuthorizer and GetAuthorizers answer without the ApiId", async () => {
  const { ApiId } = await createApi("auth-never-returned");
  const created = await apigw.createAuthorizer(jwtInput(ApiId, "jwt"));
  const key = { ApiId, AuthorizerId: created.AuthorizerId };
  const listed = await apigw.getAuthorizers({ ApiId });
  expect(listed.Items).toHaveLength(1);
  expectLeftOut(
    {
      CreateAuthorizer: created,
      GetAuthorizer: await apigw.getAuthorizer(key),
      UpdateAuthorizer: await apigw.updateAuthorizer({ ...key, Name: "new" }),
      GetAuthorizers: listed,
    },
    { ApiId },
  );
});
