// Records who wrote a translation, and which English text it belongs to.
// Usage: bun tools/mark.ts ro exampleFileCount person
import { join } from "node:path";

import { CATALOG, fingerprint, loadCatalogs, parseObject, SOURCE, sourceOf } from "./catalog.ts";

export function mark(json: string, key: string, english: string, author: "ai" | "person"): string {
  const raw = parseObject(json);
  const note = {
    "x-author": author,
    "x-source": fingerprint(english),
  };
  const entries = Object.entries(raw).filter(([name]) => name !== `@${key}`);
  const at = entries.findIndex(([name]) => name === key);
  if (at < 0) throw new Error(`"${key}" has no text yet. Add it first`);
  entries.splice(at + 1, 0, [`@${key}`, note]);
  return `${JSON.stringify(Object.fromEntries(entries), null, 2)}\n`;
}

if (import.meta.main) {
  const [locale, key, author] = process.argv.slice(2);
  if (!locale || locale === SOURCE || !key || (author !== "ai" && author !== "person")) {
    console.error("usage: bun tools/mark.ts <language> <name> ai|person");
    process.exit(2);
  }
  const english = sourceOf(await loadCatalogs()).texts.get(key);
  if (english === undefined) throw new Error(`"${key}" does not exist in English`);
  const file = Bun.file(join(CATALOG, `${locale}.arb`));
  await Bun.write(file, mark(await file.text(), key, english, author));
}
