import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, failure, withoutMetadata } from "../helpers.ts";
import { apiFactory } from "./helpers.ts";

const { createApi, refusedCreate } = apiFactory();

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

test("UpdateApi's CorsConfiguration changes only the members it gives: a list replaces the list, an empty list removes the member, and an empty object changes nothing", async () => {
  const { ApiId } = await createApi("cors", {
    CorsConfiguration: {
      AllowOrigins: ["https://a.example", "https://b.example"],
      AllowMethods: ["GET"],
      AllowHeaders: ["x-a"],
      ExposeHeaders: ["x-b"],
      MaxAge: 300,
    },
  });
  const replaced = await apigw.updateApi({
    ApiId: ApiId!,
    CorsConfiguration: { AllowOrigins: ["https://c.example"], MaxAge: 10 },
  });
  expect(replaced.CorsConfiguration).toEqual({
    AllowOrigins: ["https://c.example"],
    AllowMethods: ["GET"],
    AllowHeaders: ["x-a"],
    ExposeHeaders: ["x-b"],
    MaxAge: 10,
  });
  const same = await apigw.updateApi({ ApiId: ApiId!, CorsConfiguration: {} });
  expect(same.CorsConfiguration).toEqual(replaced.CorsConfiguration);
  const emptied = await apigw.updateApi({
    ApiId: ApiId!,
    CorsConfiguration: {
      AllowMethods: [],
      AllowHeaders: [],
      ExposeHeaders: [],
    },
  });
  expect(emptied.CorsConfiguration).toEqual({
    AllowOrigins: ["https://c.example"],
    MaxAge: 10,
  });
  const noOrigins = await apigw.updateApi({
    ApiId: ApiId!,
    CorsConfiguration: { AllowOrigins: [] },
  });
  expect(noOrigins.CorsConfiguration).toEqual({ MaxAge: 10 });
  expect((await apigw.getApi({ ApiId: ApiId! })).CorsConfiguration).toEqual(
    noOrigins.CorsConfiguration,
  );
});

test("UpdateApi can't remove MaxAge or AllowCredentials: -1, 0 and false are stored; after DeleteCorsConfiguration, UpdateApi makes a configuration without them, and in the other order no configuration is left", async () => {
  const { ApiId } = await createApi("cors-scalars", {
    CorsConfiguration: {
      AllowOrigins: ["https://a.example"],
      AllowCredentials: true,
      MaxAge: 300,
    },
  });
  const id = ApiId!;
  for (const [MaxAge, AllowCredentials] of [
    [-1, false],
    [0, false],
  ] as const) {
    const updated = await apigw.updateApi({
      ApiId: id,
      CorsConfiguration: { MaxAge, AllowCredentials },
    });
    expect(updated.CorsConfiguration).toEqual({
      AllowOrigins: ["https://a.example"],
      AllowCredentials,
      MaxAge,
    });
  }
  const kept = { AllowOrigins: ["https://a.example"] };
  await apigw.deleteCorsConfiguration({ ApiId: id });
  const remade = await apigw.updateApi({ ApiId: id, CorsConfiguration: kept });
  expect(remade.CorsConfiguration).toEqual(kept);
  await apigw.updateApi({
    ApiId: id,
    CorsConfiguration: { ...kept, MaxAge: 5 },
  });
  await apigw.deleteCorsConfiguration({ ApiId: id });
  const read = withoutMetadata(await apigw.getApi({ ApiId: id }));
  expect(read).not.toHaveProperty("CorsConfiguration");
});

test("DeleteCorsConfiguration removes the whole CORS configuration at once, and succeeds again on an API that has none", async () => {
  const { ApiId } = await createApi("cors-delete", {
    CorsConfiguration: {
      AllowOrigins: ["https://a.example"],
      AllowCredentials: true,
      AllowHeaders: ["x-a"],
      ExposeHeaders: ["x-b"],
    },
  });
  await apigw.deleteCorsConfiguration({ ApiId: ApiId! });
  const read = withoutMetadata(await apigw.getApi({ ApiId: ApiId! }));
  expect(read).not.toHaveProperty("CorsConfiguration");
  await apigw.deleteCorsConfiguration({ ApiId: ApiId! });
});

test("AllowCredentials true with the origin * is BadRequestException \"allow-credentials is not supported if 'allow-origin' is *\", on CreateApi and UpdateApi", async () => {
  const CorsConfiguration = { AllowOrigins: ["*"], AllowCredentials: true };
  expectError(
    await refusedCreate({
      Name: "bp-cors-credentials",
      ProtocolType: "HTTP",
      CorsConfiguration,
    }),
    AwsInvalidInputError,
    invalid("allow-credentials is not supported if 'allow-origin' is *"),
  );
  const { ApiId } = await createApi("cors-credentials");
  expectError(
    await failure(
      apigw.updateApi({
        ApiId: ApiId!,
        CorsConfiguration,
      }),
    ),
    AwsInvalidInputError,
    invalid("allow-credentials is not supported if 'allow-origin' is *"),
  );
  expect(
    (await apigw.getApi({ ApiId: ApiId! })).CorsConfiguration,
  ).toBeUndefined();
});

test("a method that isn't an HTTP method in AllowMethods is BadRequestException 'Method {method} is not supported', on CreateApi and UpdateApi", async () => {
  expectError(
    await refusedCreate({
      Name: "bp-cors-method",
      ProtocolType: "HTTP",
      CorsConfiguration: { AllowMethods: ["FOO BAR"] },
    }),
    AwsInvalidInputError,
    invalid("Method {method} is not supported"),
  );
  const { ApiId } = await createApi("cors-method");
  expectError(
    await failure(
      apigw.updateApi({
        ApiId: ApiId!,
        CorsConfiguration: { AllowMethods: ["FOO BAR"] },
      }),
    ),
    AwsInvalidInputError,
    invalid("Method {method} is not supported"),
  );
});

test("MaxAge below -1 and above 86400 is accepted and stored, though the API model gives the range -1 to 86400", async () => {
  const { ApiId } = await createApi("cors-max-age");
  for (const MaxAge of [-2, 86401]) {
    const updated = await apigw.updateApi({
      ApiId: ApiId!,
      CorsConfiguration: { MaxAge },
    });
    expect(updated.CorsConfiguration?.MaxAge).toBe(MaxAge);
  }
});
