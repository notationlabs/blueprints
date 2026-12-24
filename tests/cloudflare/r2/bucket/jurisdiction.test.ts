import { afterAll, expect, test } from "vitest";
import {
  bucketCall,
  bucketName,
  inJurisdiction,
  removeBuckets,
  track,
} from "../helpers.ts";
import {
  allow,
  cleanUp,
  list,
  post,
  read,
  refusal,
  setClass,
} from "./support.ts";

// The creates of this name should fail. If one succeeds, this removes the
// bucket. 10003 says that the account can't use FedRAMP.
const refused = bucketName("fed");
afterAll(() =>
  cleanUp(
    () => allow(bucketCall("DELETE", refused), "10006"),
    () =>
      allow(
        bucketCall("DELETE", refused, "", {
          header: inJurisdiction("fedramp"),
        }),
        "10003",
        "10006",
      ),
    removeBuckets,
  ),
);

const missing = {
  status: 404,
  code: "10006",
  message: "The specified bucket does not exist.",
};

test("a bucket in eu or us is found only with that jurisdiction's header", async () => {
  for (const jurisdiction of ["eu", "us"] as const) {
    const name = track(bucketName(jurisdiction), jurisdiction);
    const { result } = await post({ name }, jurisdiction);
    expect(result.jurisdiction).toBe(jurisdiction);
    expect(await read(name, jurisdiction)).toEqual(result);
    expect(await refusal(bucketCall("GET", name))).toEqual(missing);
    expect(await refusal(bucketCall("DELETE", name))).toEqual(missing);
    expect(await refusal(setClass(name, "Standard"))).toEqual(missing);
    expect((await list({ name_contains: name })).result.buckets).toEqual([]);
    const listed = (await list({ name_contains: name }, jurisdiction)).result
      .buckets;
    expect(listed.map((bucket) => bucket.name)).toEqual([name]);
  }
});

test("the same name can exist in the default and eu jurisdictions as two buckets", async () => {
  const name = track(bucketName("both"), "eu");
  track(name);
  await post({ name }, "eu");
  await post({ name });
  expect((await read(name)).jurisdiction).toBe("default");
  expect((await read(name, "eu")).jurisdiction).toBe("eu");
  expect((await read(name, "default" as never)).jurisdiction).toBe("default");
  await bucketCall("DELETE", name);
  expect((await read(name, "eu")).jurisdiction).toBe("eu");
});

test("the fedramp jurisdiction is refused with 403 10003 on an account without it, and an unknown jurisdiction with 400", async () => {
  const name = refused;
  expect(await refusal(post({ name }, "fedramp"))).toEqual({
    status: 403,
    code: "10003",
    message: "Access Denied",
  });
  for (const jurisdiction of ["fedramp-high", "apac"]) {
    const answer = await refusal(post({ name }, jurisdiction));
    expect(answer.status).toBe(400);
    expect(answer.message).toBe("BadRequest: invalid jurisdiction");
  }
  expect(
    await refusal(bucketCall("GET", name, "", { header: inJurisdiction() })),
  ).toEqual(missing);
});
