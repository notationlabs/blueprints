import { expect, test } from "vitest";
import { apiArn, apigw } from "../helpers.ts";
import { apiFactory } from "./helpers.ts";

const { createApi } = apiFactory();

test("ApiId, ApiEndpoint and CreatedDate of an HTTP API and of a WebSocket API stay the same when UpdateApi, DeleteCorsConfiguration, TagResource and UntagResource change the API", async () => {
  for (const ProtocolType of ["HTTP", "WEBSOCKET"] as const) {
    const webSocket = ProtocolType === "WEBSOCKET";
    const created = await createApi("immutable", {
      ProtocolType,
      ...(webSocket && {
        RouteSelectionExpression: "$request.body.action",
      }),
    });
    const ApiId = created.ApiId!;
    const same = {
      ApiId,
      ApiEndpoint: created.ApiEndpoint,
      CreatedDate: created.CreatedDate,
    };
    const expectSame = async () =>
      expect(await apigw.getApi({ ApiId })).toMatchObject(same);
    expect(created.ApiEndpoint).toContain(ApiId);
    // CreatedDate has whole seconds.
    await new Promise((resolve) => setTimeout(resolve, 1100));

    const changes = {
      Name: "bp-immutable-renamed",
      Description: "changed",
      Version: "2",
      DisableExecuteApiEndpoint: true,
      IpAddressType: "dualstack",
    } as const;
    expect(await apigw.updateApi({ ApiId, ...changes })).toMatchObject({
      ...changes,
      ...same,
    });
    await expectSame();
    if (webSocket) {
      const RouteSelectionExpression = "$request.body.other";
      expect(
        await apigw.updateApi({ ApiId, RouteSelectionExpression }),
      ).toMatchObject({ RouteSelectionExpression, ...same });
    } else {
      const CorsConfiguration = { AllowOrigins: ["https://example.com"] };
      expect(await apigw.updateApi({ ApiId, CorsConfiguration })).toMatchObject(
        { CorsConfiguration, ...same },
      );
      await apigw.deleteCorsConfiguration({ ApiId });
    }
    await expectSame();

    const ResourceArn = apiArn(ApiId);
    await apigw.tagResource({ ResourceArn, Tags: { a: "1" } });
    await expectSame();
    await apigw.untagResource({ ResourceArn, TagKeys: ["a"] });
    await expectSame();
  }
});
