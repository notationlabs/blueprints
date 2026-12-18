import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  cleanUp,
  everyone,
  invalid,
  makeApplication,
  refusal,
} from "../helpers.ts";

afterAll(cleanUp);

async function fixture(label: string) {
  const app = await makeApplication(label);
  const at = { account_id, app_id: app.id };
  const input = { ...at, decision: "allow" as const, include: everyone };
  return {
    create: (name: string, precedence?: number) =>
      access.createApplicationPolicy({ ...input, name, precedence }),
    put: (policy_id: string, name: string, precedence?: number) =>
      access.updateApplicationPolicy({ ...input, policy_id, name, precedence }),
    order: async () =>
      (await access.listApplicationPolicies(at)).result
        .map((p) => `${p.name}${p.precedence}`)
        .join(" "),
  };
}

test("a POST takes any free positive precedence, 0 means the next one, and one that is taken or negative is refused", async () => {
  const { create, put, order } = await fixture("precedence");
  const { id } = await create("a", 5);
  await create("b");
  await create("c", 0);
  await create("d", 2);
  const before = await order();
  expect(before).toBe("d2 a5 b6 c7");
  expect(await refusal(create("e", 6))).toEqual(
    invalid("policy precedences must be unique"),
  );
  const negative = invalid("policy precedence is negative");
  expect(await refusal(create("e", -1))).toEqual(negative);
  expect(await refusal(put(id, "a", -1))).toEqual(negative);
  expect(await order()).toBe(before);
});

test("a PUT with a precedence moves the policy to that place, and the policies between the old and the new place move one step towards the old one", async () => {
  const { create, put, order } = await fixture("move");
  const { id } = await create("a", 5);
  await create("b", 6);
  await create("c", 7);
  for (const [precedence, result] of [
    [5, "a5 b6 c7"],
    [6, "b5 a6 c7"],
    [7, "b5 c6 a7"],
    [1, "a1 b6 c7"],
    [undefined, "b5 c6 a8"],
    [2, "a2 b6 c7"],
    [0, "b5 c6 a8"],
  ] as const) {
    await put(id, "a", precedence);
    expect(await order()).toBe(result);
  }
});
