import { expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import { apiArn, apigw, apis } from "../helpers.ts";

const createApi = apis();

test("CreateApi, GetApi, UpdateApi, GetApis and GetTags of a WebSocket API that was given DisableSchemaValidation answer without it", async () => {
  const sent = { DisableSchemaValidation: true };
  const created = await createApi("api-never-returned", {
    ProtocolType: "WEBSOCKET",
    RouteSelectionExpression: "$request.body.action",
    ...sent,
  });
  const { ApiId } = created;
  const listed = await apigw.getApis({ MaxResults: "500" });
  expect(listed.Items.some((api) => api.ApiId === ApiId)).toBe(true);
  expectLeftOut(
    {
      CreateApi: created,
      GetApi: await apigw.getApi({ ApiId }),
      UpdateApi: await apigw.updateApi({ ApiId, ...sent }),
      GetApis: listed,
      GetTags: await apigw.getTags({ ResourceArn: apiArn(ApiId) }),
    },
    sent,
  );
});
