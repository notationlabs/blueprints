import { expect, test } from "vitest";
import { iam, permissionsPolicy, withoutMetadata } from "../helpers.ts";
import { roles } from "./helpers.ts";

const createRole = roles();

test("ListRolePolicies of a role with no inline policies gives PolicyNames [] and IsTruncated false, without a Marker", async () => {
  const role = await createRole("rp-list-empty");
  expect(
    withoutMetadata(await iam.listRolePolicies({ RoleName: role })),
  ).toEqual({ PolicyNames: [], IsTruncated: false });
});

test("ListRolePolicies lists policy names in alphabetical order, ignoring letter case, and not in the order they were put", async () => {
  const role = await createRole("rp-list-order");
  for (const PolicyName of ["b", "C", "a", "D"]) {
    await iam.putRolePolicy({
      RoleName: role,
      PolicyName,
      PolicyDocument: permissionsPolicy(),
    });
  }
  expect((await iam.listRolePolicies({ RoleName: role })).PolicyNames).toEqual([
    "a",
    "b",
    "C",
    "D",
  ]);
});

test("ListRolePolicies with MaxItems 1 pages through 3 policies, with IsTruncated true and a Marker on each page but the last, which has no Marker", async () => {
  const role = await createRole("rp-list-pages");
  for (const PolicyName of ["p1", "p2", "p3"]) {
    await iam.putRolePolicy({
      RoleName: role,
      PolicyName,
      PolicyDocument: permissionsPolicy(),
    });
  }

  const first = withoutMetadata(
    await iam.listRolePolicies({ RoleName: role, MaxItems: 1 }),
  );
  expect(first).toEqual({
    PolicyNames: ["p1"],
    IsTruncated: true,
    Marker: expect.any(String),
  });
  const second = withoutMetadata(
    await iam.listRolePolicies({
      RoleName: role,
      MaxItems: 1,
      Marker: first.Marker,
    }),
  );
  expect(second).toEqual({
    PolicyNames: ["p2"],
    IsTruncated: true,
    Marker: expect.any(String),
  });
  const last = withoutMetadata(
    await iam.listRolePolicies({
      RoleName: role,
      MaxItems: 1,
      Marker: second.Marker,
    }),
  );
  expect(last).toEqual({ PolicyNames: ["p3"], IsTruncated: false });
  expect("Marker" in last).toBe(false);
});
