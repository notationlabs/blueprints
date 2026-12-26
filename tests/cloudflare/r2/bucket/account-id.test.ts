import { afterAll, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import {
  accountId,
  bucketCall,
  bucketName,
  removeBuckets,
  track,
} from "../helpers.ts";
import { list, post, setClass } from "./support.ts";

afterAll(removeBuckets);

test("no bucket answer has the account_id or the location hint", async () => {
  const name = track(bucketName("leftout"));
  const byName = track(bucketName("leftout"));
  const answers = {
    post: await post({ name, locationHint: "weur" }),
    put: await bucketCall("PUT", byName),
    get: await bucketCall("GET", name),
    patch: await setClass(name, "Standard"),
    list: await list({ name_contains: name }),
    delete: await bucketCall("DELETE", byName),
  };
  expectLeftOut(answers, { account_id: accountId, locationHint: "weur" });
});
