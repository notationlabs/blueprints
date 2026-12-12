import { expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import { apis } from "../helpers.ts";
import { apigw, httpProxy } from "./helpers.ts";

const createApi = apis();

test("CreateIntegration, GetIntegration, UpdateIntegration and GetIntegrations answer without the ApiId", async () => {
  const { ApiId } = await createApi("int-never-returned");
  const created = await httpProxy(ApiId);
  const key = { ApiId, IntegrationId: created.IntegrationId };
  const listed = await apigw.getIntegrations({ ApiId });
  expect(listed.Items).toHaveLength(1);
  expectLeftOut(
    {
      CreateIntegration: created,
      GetIntegration: await apigw.getIntegration(key),
      UpdateIntegration: await apigw.updateIntegration({
        ...key,
        Description: "new",
      }),
      GetIntegrations: listed,
    },
    { ApiId },
  );
});
