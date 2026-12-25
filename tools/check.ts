// Checks every catalog. Mistakes fail the check. Missing and outdated
// translations are only reported, because they never block a release.
import { type Catalog, fingerprint, loadCatalogs, shapeOf, SOURCE, sourceOf } from "./catalog.ts";

export interface Report {
  errors: string[];
  missing: string[];
  outdated: string[];
}

export function check(catalog: Catalog, source: Catalog): Report {
  const { locale, texts, notes } = catalog;
  const report: Report = { errors: [], missing: [], outdated: [] };
  const fail = (key: string, problem: string) =>
    report.errors.push(`${locale}.arb: ${key}: ${problem}`);

  for (const key of notes.keys()) {
    if (!texts.has(key)) fail(key, "has a note but no text");
  }
  for (const [key, text] of texts) {
    if (!/^[a-z][a-zA-Z0-9]*$/.test(key)) fail(key, "names use camelCase letters and digits");
    // NFC, because the letter and its cedilla can also be two characters that look the same.
    if (locale === "ro" && /[\u015E\u015F\u0162\u0163]/.test(text.normalize("NFC"))) {
      fail(key, "uses a cedilla; use ș and ț with a comma below");
    }
    let shape;
    try {
      shape = shapeOf(text);
    } catch (error) {
      fail(key, `is not valid ICU: ${error instanceof Error ? error.message : String(error)}`);
      continue;
    }
    for (const { ordinal, forms } of shape.plurals) {
      const type = ordinal ? "ordinal" : "cardinal";
      const needed = new Intl.PluralRules(locale, { type }).resolvedOptions().pluralCategories;
      const absent = needed.filter((form) => !forms.includes(form));
      if (absent.length > 0) fail(key, `lacks the plural form ${absent.join(", ")}`);
    }

    const note = notes.get(key);
    if (locale === SOURCE) {
      if (!note?.description) fail(key, "needs a description for translators");
      const described = note?.placeholders ?? [];
      if (!sameNames(shape.variables, new Set(described))) {
        fail(key, "the placeholders in its note differ from the text");
      }
      continue;
    }

    const english = source.texts.get(key);
    if (english === undefined) {
      fail(key, "does not exist in English");
      continue;
    }
    if (!sameNames(shape.variables, shapeOf(english).variables))
      fail(key, "uses other variables than English");
    if (note?.["x-author"] !== "ai" && note?.["x-author"] !== "person") {
      fail(key, 'needs "x-author": "ai" or "person"');
    }
    if (note?.["x-source"] !== fingerprint(english)) report.outdated.push(key);
  }
  if (locale !== SOURCE) {
    report.missing.push(...[...source.texts.keys()].filter((key) => !texts.has(key)));
  }
  return report;
}

function sameNames(a: Set<string>, b: Set<string>): boolean {
  return a.symmetricDifference(b).size === 0;
}

if (import.meta.main) {
  const catalogs = await loadCatalogs();
  const source = sourceOf(catalogs);
  let failed = false;
  for (const catalog of catalogs) {
    const { errors, missing, outdated } = check(catalog, source);
    for (const error of errors) console.error(error);
    failed ||= errors.length > 0;
    const translated = Math.floor((100 * (source.texts.size - missing.length)) / source.texts.size);
    console.log(
      `${catalog.locale}: ${catalog.texts.size} texts, ${translated}% translated, ${missing.length} missing, ${outdated.length} outdated`,
    );
    for (const key of missing) console.log(`  missing: ${key}`);
    for (const key of outdated) console.log(`  outdated: ${key}`);
  }
  if (failed) process.exit(1);
}
