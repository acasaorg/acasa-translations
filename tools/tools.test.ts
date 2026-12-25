import { expect, test } from "bun:test";

import { fingerprint, parseCatalog, parseObject } from "./catalog.ts";
import { check } from "./check.ts";
import { goMessages } from "./go.ts";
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
  const oneCharacter = ["\u015E", "\u015F", "\u0162", "\u0163"];
  const twoCharacters = ["S\u0327", "s\u0327", "T\u0327", "t\u0327"];
  for (const cedilla of [...oneCharacter, ...twoCharacters]) {
    const text = `{n, plural, one {# fi${cedilla}ier} few {# fi${cedilla}iere} other {# de fi${cedilla}iere}}`;
    expect(check(ro(text), en).errors.join()).toContain("comma below");
  }
});

test("accepts Romanian letters with a comma below", () => {
  const text =
    "{n, plural, one {# fișier și țară} few {# fișiere și țări} other {# de fișiere și țări}}";
  // NFD writes the comma as a character of its own.
  expect(text.normalize("NFD")).toContain("s\u0326");
  for (const form of [text, text.normalize("NFD")]) {
    expect(check(ro(form), en).errors).toEqual([]);
  }
});

test("refuses a note without a text", () => {
  const orphan = parseCatalog(
    "en",
    '{"@@locale":"en","@orphan":{"description":"There is no text"}}',
  );
  expect(check(orphan, en).errors.join()).toContain("has a note but no text");
});

test("refuses a name that is not camelCase", () => {
  const bad = parseCatalog(
    "en",
    '{"@@locale":"en","bad-name":"Hi","@bad-name":{"description":"Bad name"}}',
  );
  expect(check(bad, bad).errors.join()).toContain("camelCase");
});

test("refuses an English note whose placeholders differ from the text", () => {
  const bad = parseCatalog(
    "en",
    '{"@@locale":"en","hi":"Hi {name}","@hi":{"description":"Bad placeholders","placeholders":{}}}',
  );
  expect(check(bad, bad).errors.join()).toContain("placeholders");
});

test("refuses a translation that does not exist in English", () => {
  const ghost = parseCatalog(
    "ro",
    JSON.stringify({
      "@@locale": "ro",
      ghost: "Boo",
      "@ghost": { "x-author": "ai", "x-source": fingerprint("Boo") },
    }),
  );
  expect(check(ghost, en).errors.join()).toContain("does not exist in English");
});

test("refuses a translation without x-author", () => {
  const noAuthor = parseCatalog(
    "ro",
    JSON.stringify({
      "@@locale": "ro",
      files: good,
      "@files": { "x-source": fingerprint(files) },
    }),
  );
  expect(check(noAuthor, en).errors.join()).toContain("x-author");
});

test("refuses a catalog whose @@locale is wrong", () => {
  expect(() => parseCatalog("ro", '{"@@locale":"en"}')).toThrow("@@locale");
});

test("mark puts the note after its text", () => {
  const out = mark('{"@@locale":"ro","bye":"Pa","z":"Z"}', "bye", "Bye", "person");
  expect(Object.keys(parseObject(out))).toEqual(["@@locale", "bye", "@bye", "z"]);
  expect(out).toContain(fingerprint("Bye"));
});

test("the web gets English for a missing text", () => {
  expect(webMessages(ro(good), en)).toEqual({ files: good, bye: "Bye" });
});

test("go output compiles ICU plurals and falls back to English for missing texts", () => {
  expect(goMessages(ro(good), en)).toEqual({
    files: [
      {
        t: "plural",
        n: "n",
        opts: {
          one: [{ t: "pound" }, { t: "text", v: " fișier" }],
          few: [{ t: "pound" }, { t: "text", v: " fișiere" }],
          other: [{ t: "pound" }, { t: "text", v: " de fișiere" }],
        },
      },
    ],
    bye: [{ t: "text", v: "Bye" }],
  });
});
