import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, failure, withoutMetadata } from "../helpers.ts";
import { apiFactory } from "./helpers.ts";

const { createApi } = apiFactory();

test("UpdateApi changes Name, Description, Version, DisableExecuteApiEndpoint and IpAddressType, answers the API as GetApi reads it at once, and keeps what the request leaves out", async () => {
  const { ApiId } = await createApi("update", {
    Description: "before",
    Version: "1",
  });
  const changed = withoutMetadata(
    await apigw.updateApi({
      ApiId: ApiId!,
      Name: "bp-renamed",
      Version: "2",
      DisableExecuteApiEndpoint: true,
      IpAddressType: "dualstack",
    }),
  );
  expect(changed).toMatchObject({
    Name: "bp-renamed",
    Description: "before",
    Version: "2",
    DisableExecuteApiEndpoint: true,
    IpAddressType: "dualstack",
  });
  expect(withoutMetadata(await apigw.getApi({ ApiId: ApiId! }))).toEqual(
    changed,
  );
  const unchanged = withoutMetadata(await apigw.updateApi({ ApiId: ApiId! }));
  expect(unchanged).toEqual(changed);
  const back = await apigw.updateApi({
    ApiId: ApiId!,
    DisableExecuteApiEndpoint: false,
    IpAddressType: "ipv4",
  });
  expect(back).toMatchObject({
    DisableExecuteApiEndpoint: false,
    IpAddressType: "ipv4",
  });
});

test("UpdateApi with an empty Description or Version removes it", async () => {
  const { ApiId } = await createApi("unset", {
    Description: "d",
    Version: "1",
  });
  const updated = withoutMetadata(
    await apigw.updateApi({ ApiId: ApiId!, Description: "", Version: "" }),
  );
  expect(updated).not.toHaveProperty("Description");
  expect(updated).not.toHaveProperty("Version");
  const read = withoutMetadata(await apigw.getApi({ ApiId: ApiId! }));
  expect(read).not.toHaveProperty("Description");
  expect(read).not.toHaveProperty("Version");
});

test("an IpAddressType that isn't ipv4 or dualstack is ignored: CreateApi gives ipv4, and UpdateApi keeps the API's", async () => {
  const created = await createApi("ipv6", { IpAddressType: "ipv6" as never });
  expect(created.IpAddressType).toBe("ipv4");
  await apigw.updateApi({ ApiId: created.ApiId!, IpAddressType: "dualstack" });
  const updated = await apigw.updateApi({
    ApiId: created.ApiId!,
    IpAddressType: "ipv6" as never,
  });
  expect(updated.IpAddressType).toBe("dualstack");
});

test("UpdateApi with an empty Name is BadRequestException 'Invalid API name specified'", async () => {
  const { ApiId } = await createApi("empty-name");
  expectError(
    await failure(apigw.updateApi({ ApiId: ApiId!, Name: "" })),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid API name specified",
    },
  );
});
