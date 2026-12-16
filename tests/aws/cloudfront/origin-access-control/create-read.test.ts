import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  config,
  destroy,
  entries,
  failure,
  oacs,
  retrying,
  withoutMetadata,
} from "./helpers.ts";

const oac = oacs();

// Finds an origin access control in ListOriginAccessControls.
async function listed(Id: string) {
  let Marker: string | undefined;
  do {
    const { OriginAccessControlList } = await retrying(() =>
      cloudfront.listOriginAccessControls({ Marker }),
    );
    const item = OriginAccessControlList?.Items?.find((i) => i.Id === Id);
    if (item) return item;
    Marker = OriginAccessControlList?.NextMarker;
  } while (Marker);
  return undefined;
}

test("CreateOriginAccessControl answers the Id, ETag and Location and the config that it was sent, and GetOriginAccessControl, GetOriginAccessControlConfig and ListOriginAccessControls return the config at once, leaving out the Description that the create didn't send", async () => {
  const sent = config();
  const created = withoutMetadata(await oac(sent));
  const Id = created.OriginAccessControl!.Id;
  expect(created).toEqual({
    OriginAccessControl: { Id, OriginAccessControlConfig: sent },
    ETag: expect.any(String),
    Location: `https://cloudfront.amazonaws.com/2020-05-31/origin-access-control/${Id}`,
  });
  expect(
    withoutMetadata(
      await retrying(() => cloudfront.getOriginAccessControl({ Id })),
    ),
  ).toEqual({
    OriginAccessControl: { Id, OriginAccessControlConfig: sent },
    ETag: created.ETag,
  });
  expect(
    withoutMetadata(
      await retrying(() => cloudfront.getOriginAccessControlConfig({ Id })),
    ),
  ).toEqual({ OriginAccessControlConfig: sent, ETag: created.ETag });
  expect(await listed(Id)).toEqual({ Id, ...sent });
});

test("in 3 rounds, the reads return an origin access control at once after CreateOriginAccessControl and don't at once after DeleteOriginAccessControl, and its name can be created again at once", async () => {
  const Name = name("oac-reuse");
  for (let round = 0; round < 3; round++) {
    const created = await retrying(() =>
      cloudfront.createOriginAccessControl({
        OriginAccessControlConfig: config({ Name }),
      }),
    );
    const Id = created.OriginAccessControl!.Id;
    oac.track(Id);
    const read = await retrying(() =>
      cloudfront.getOriginAccessControl({ Id }),
    );
    expect(read.OriginAccessControl!.OriginAccessControlConfig!.Name).toBe(
      Name,
    );
    expect((await listed(Id))?.Name).toBe(Name);
    await retrying(() =>
      cloudfront.deleteOriginAccessControl({ Id, IfMatch: read.ETag }),
    );
    expectError(
      await failure(() => cloudfront.getOriginAccessControl({ Id })),
      AwsNotFoundError,
      entries.notFound,
    );
    expectError(
      await failure(() => cloudfront.getOriginAccessControlConfig({ Id })),
      AwsNotFoundError,
      entries.notFound,
    );
    expect(await listed(Id)).toBeUndefined();
  }
});
