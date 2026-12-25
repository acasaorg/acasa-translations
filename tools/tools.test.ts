import { expect, test } from "bun:test";

import { fingerprint, parseCatalog, parseObject } from "./catalog.ts";
import { check } from "./check.ts";
import { mark } from "./mark.ts";
import { webMessages } from "./web.ts";

const files = "{n, plural, one {# file} other {# files}}";
const en = parseCatalog(
  "en",
  JSON.stringify({
    "@@locale": "en",
    files,
    "@files": { description: "Number of files", placeholders: { n: {} } },
    bye: "Bye",
    "@bye": { description: "Said when leaving" },
  }),
);
const ro = (text: string, source = fingerprint(files)) =>
  parseCatalog(
    "ro",
    JSON.stringify({
      "@@locale": "ro",
      files: text,
      "@files": { "x-author": "ai", "x-source": source },
    }),
  );
const good = "{n, plural, one {# fișier} few {# fișiere} other {# de fișiere}}";

test("accepts a good catalog and reports what is missing", () => {
  expect(check(en, en).errors).toEqual([]);
  expect(check(ro(good), en)).toEqual({ errors: [], missing: ["bye"], outdated: [] });
});

test("reports a translation of an older English text", () => {
  expect(check(ro(good, "old"), en).outdated).toEqual(["files"]);
});

test.each([
  ["{n, plural, one {# fișier} other {# de fișiere}}", "few"],
  ["{x, plural, one {#} few {#} other {#}}", "other variables"],
  ["{n, plural, one {#}", "not valid ICU"],
])("refuses %s", (text, problem) => {
  expect(check(ro(text), en).errors.join()).toContain(problem);
});

test("refuses an English text without a description", () => {
  const bare = parseCatalog("en", '{"@@locale":"en","hi":"Hi"}');
  expect(check(bare, bare).errors.join()).toContain("description");
});

test("refuses Romanian letters with a cedilla", () => {
  for (const cedilla of ["\u015E", "\u015F", "\u0162", "\u0163"]) {
    const text = `{n, plural, one {# fi${cedilla}ier} few {# fi${cedilla}iere} other {# de fi${cedilla}iere}}`;
    expect(check(ro(text), en).errors.join()).toContain("comma below");
  }
});

test("accepts Romanian letters with a comma below", () => {
  const text =
    "{n, plural, one {# fișier și țară} few {# fișiere și țări} other {# de fișiere și țări}}";
  expect(check(ro(text), en).errors).toEqual([]);
});

test("mark puts the note after its text", () => {
  const out = mark('{"@@locale":"ro","bye":"Pa","z":"Z"}', "bye", "Bye", "person");
  expect(Object.keys(parseObject(out))).toEqual(["@@locale", "bye", "@bye", "z"]);
  expect(out).toContain(fingerprint("Bye"));
});

test("the web gets English for a missing text", () => {
  expect(webMessages(ro(good), en)).toEqual({ files: good, bye: "Bye" });
});
