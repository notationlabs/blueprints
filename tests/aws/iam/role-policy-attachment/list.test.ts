import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/iam/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, iam, withoutMetadata } from "../helpers.ts";
import {
  cloudWatchReadOnly,
  lambdaBasic,
  readOnly,
  resources,
} from "./helpers.ts";

const { createRole } = resources();

test("a role with no attached policies lists AttachedPolicies [] and IsTruncated false, without a Marker", async () => {
  const role = await createRole("rpa-list-empty");

  const list = await iam.listAttachedRolePolicies({ RoleName: role.name });
  expect(withoutMetadata(list)).toEqual({
    AttachedPolicies: [],
    IsTruncated: false,
  });
});

test("MaxItems 1 pages through 3 attachments one at a time with IsTruncated true and a Marker, and the last page has IsTruncated false and no Marker; the pages together give each attachment exactly once", async () => {
  const role = await createRole("rpa-list-pages");
  for (const PolicyArn of [readOnly, lambdaBasic, cloudWatchReadOnly]) {
    await iam.attachRolePolicy({ RoleName: role.name, PolicyArn });
  }

  const pages = [];
  let Marker: string | undefined;
  do {
    const page = withoutMetadata(
      await iam.listAttachedRolePolicies({
        RoleName: role.name,
        MaxItems: 1,
        Marker,
      }),
    );
    pages.push(page);
    Marker = page.Marker;
  } while (Marker !== undefined);

  expect(pages).toHaveLength(3);
  for (const page of pages.slice(0, 2)) {
    expect(page.AttachedPolicies).toHaveLength(1);
    expect(page.IsTruncated).toBe(true);
    expect(page.Marker).toEqual(expect.any(String));
  }
  expect(pages[2].AttachedPolicies).toHaveLength(1);
  expect(pages[2].IsTruncated).toBe(false);
  expect("Marker" in pages[2]).toBe(false);
  // The order is neither the order of attachment nor sorted by name, ARN or
  // policy ID, and it depends on MaxItems, so the pages and one unpaged
  // list can give the same policies in different orders.
  const byArn = (a: { PolicyArn: string }, b: { PolicyArn: string }) =>
    a.PolicyArn.localeCompare(b.PolicyArn);
  const paged = pages.flatMap((page) => page.AttachedPolicies).sort(byArn);
  const { AttachedPolicies: unpaged } = await iam.listAttachedRolePolicies({
    RoleName: role.name,
  });
  expect(paged).toEqual([...unpaged].sort(byArn));
  expect(paged.map((policy) => policy.PolicyArn)).toEqual(
    [readOnly, lambdaBasic, cloudWatchReadOnly].sort(),
  );
});

test("PathPrefix /service-role/ lists only the attached policies whose path begins with it", async () => {
  const role = await createRole("rpa-list-prefix");
  await iam.attachRolePolicy({ RoleName: role.name, PolicyArn: readOnly });
  await iam.attachRolePolicy({ RoleName: role.name, PolicyArn: lambdaBasic });

  const list = await iam.listAttachedRolePolicies({
    RoleName: role.name,
    PathPrefix: "/service-role/",
  });
  expect(withoutMetadata(list)).toEqual({
    AttachedPolicies: [
      { PolicyName: "AWSLambdaBasicExecutionRole", PolicyArn: lambdaBasic },
    ],
    IsTruncated: false,
  });

  const none = await iam.listAttachedRolePolicies({
    RoleName: role.name,
    PathPrefix: "/bp-none/",
  });
  expect(none.AttachedPolicies).toEqual([]);
});

test("a PathPrefix that doesn't begin with / is ValidationError 400 'The specified value for pathPrefix is invalid. ...'", async () => {
  const role = await createRole("rpa-list-bad-prefix");

  expectError(
    await failure(
      iam.listAttachedRolePolicies({
        RoleName: role.name,
        PathPrefix: "service-role/",
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "ValidationError",
      status: 400,
      message:
        "The specified value for pathPrefix is invalid. It must begin with the / character and contain only alphanumeric characters and/or / characters.",
    },
  );
});
