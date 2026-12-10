import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure } from "../helpers.ts";
import { badRequest } from "./helpers.ts";

const create = apis();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await create("stage-name")).ApiId!;
});

test("StageName takes letters, digits, '_' and '-', of up to 128 characters, and the name $default", async () => {
  for (const StageName of ["a_B-9", "a".repeat(128), "$default"]) {
    const answer = await apigw.createStage({ ApiId, StageName });
    expect(answer.StageName).toBe(StageName);
  }
});

test("StageName with '$' other than $default, '.' or a space is BadRequestException 400 'Stage name only allows a-zA-Z0-9_'", async () => {
  for (const StageName of ["$prod", "a.b", "a b"]) {
    expectError(
      await failure(apigw.createStage({ ApiId, StageName })),
      AwsInvalidInputError,
      badRequest("Stage name only allows a-zA-Z0-9_"),
    );
  }
});

test("StageName of 129 characters is BadRequestException 400 'Stage name must be under 1024 characters'", async () => {
  expectError(
    await failure(apigw.createStage({ ApiId, StageName: "b".repeat(129) })),
    AwsInvalidInputError,
    badRequest("Stage name must be under 1024 characters"),
  );
});
