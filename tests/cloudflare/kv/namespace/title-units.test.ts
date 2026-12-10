import { afterAll, expect, test } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createNamespace,
  expectError,
  failure,
  kv,
  listedWithTitle,
  removeNamespaces,
  title,
} from "./helpers";

afterAll(removeNamespaces);

const tooLong = {
  kind: "invalid input",
  code: "10010",
  status: 400,
  message: "title is too long, maximum length is 512",
};

const graphemes = new Intl.Segmenter();

// The length of `text` in each unit that the limit could count.
const measure = (text: string) => ({
  bytes: Buffer.byteLength(text),
  codeUnits: text.length,
  codePoints: [...text].length,
  graphemes: [...graphemes.segment(text)].length,
});

// A fresh title of `length` code points: as many `fill` as fit after the
// start, then `a` up to the length.
const ofCodePoints = (label: string, fill: string, length: number) => {
  const start = title(label);
  const each = [...fill].length;
  const count = Math.floor((length - start.length) / each);
  const name = start + fill.repeat(count);
  return name + "a".repeat(length - [...name].length);
};

// For each kind of character, a title of 512 code points is taken and one
// of 513 is refused, whatever its length in bytes, UTF-16 code units or
// graphemes.
const cases = [
  // A BMP character of 3 bytes: 1 code point, 1 code unit.
  { label: "euro", fill: "€" },
  // A non-BMP emoji: 1 code point, 2 code units, 4 bytes.
  { label: "emoji", fill: "😀" },
  // A family emoji: 1 grapheme of 5 code points, 3 emoji joined by 2 ZWJ.
  { label: "family", fill: "👨‍👩‍👧" },
];

test("the title limit counts Unicode code points: 512 are taken and 513 refused, for €, a non-BMP emoji and a family emoji of 5 code points, whatever the length in bytes, UTF-16 code units or graphemes", async () => {
  for (const { label, fill } of cases) {
    const fits = ofCodePoints(label, fill, 512);
    const over = ofCodePoints(label, fill, 513);
    expect(measure(fits).codePoints).toBe(512);
    expect(measure(over).codePoints).toBe(513);

    const created = await createNamespace({ title: fits });
    expect(created.title).toBe(fits);
    const read = await kv.getNamespace({
      account_id: accountId,
      namespace_id: created.id,
    });
    expect(read.title).toBe(fits);

    expectError(
      await failure(
        kv.createNamespace({ account_id: accountId, title: over }),
      ),
      CloudflareInvalidInputError,
      tooLong,
    );
    expect(await listedWithTitle(over)).toEqual([]);
  }
});

test("a title of 115 graphemes, 100 of them family emoji, is 515 code points and is refused with 400 10010 title is too long", async () => {
  // `bp-fam-` and 8 hex digits: 15 code points.
  const name = title("fam") + "👨‍👩‍👧".repeat(100);
  expect(measure(name)).toMatchObject({ codePoints: 515, graphemes: 115 });
  expectError(
    await failure(kv.createNamespace({ account_id: accountId, title: name })),
    CloudflareInvalidInputError,
    tooLong,
  );
});

test("a rename counts the title in code points too: 512 emoji code points are taken and 513 refused", async () => {
  const namespace = await createNamespace({ title: title("rename") });
  const at = { account_id: accountId, namespace_id: namespace.id };
  const fits = ofCodePoints("rename", "😀", 512);
  await kv.updateNamespace({ ...at, title: fits });
  expect((await kv.getNamespace(at)).title).toBe(fits);
  const over = ofCodePoints("rename", "😀", 513);
  expectError(
    await failure(kv.updateNamespace({ ...at, title: over })),
    CloudflareInvalidInputError,
    tooLong,
  );
  expect((await kv.getNamespace(at)).title).toBe(fits);
});
