// Writes one JSON file per language for react-intl. A missing text shows in
// English. Usage: bun tools/web.ts <folder>
import { join } from "node:path";

import { type Catalog, loadCatalogs, sourceOf } from "./catalog.ts";

export function webMessages(catalog: Catalog, source: Catalog): Record<string, string> {
  return Object.fromEntries(
    [...source.texts].map(([key, english]) => [key, catalog.texts.get(key) ?? english]),
  );
}

if (import.meta.main) {
  const folder = process.argv[2];
  if (!folder) {
    console.error("usage: bun tools/web.ts <folder>");
    process.exit(2);
  }
  const catalogs = await loadCatalogs();
  const source = sourceOf(catalogs);
  await Promise.all(
    catalogs.map((c) =>
      Bun.write(
        join(folder, `${c.locale}.json`),
        `${JSON.stringify(webMessages(c, source), null, 2)}\n`,
      ),
    ),
  );
  console.log(`Wrote ${catalogs.length} languages to ${folder}`);
}
