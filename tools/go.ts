// Writes one pre-parsed ICU JSON file per language for Go (emails, ntfy and
// other server messages). A missing text shows in English.
// Usage: bun tools/go.ts <folder>
import { join } from "node:path";

import { type MessageFormatElement, parse, TYPE } from "@formatjs/icu-messageformat-parser";

import { type Catalog, loadCatalogs, sourceOf } from "./catalog.ts";

export type GoNode =
  | { t: "text"; v: string }
  | { t: "arg"; n: string }
  | { t: "pound" }
  | { t: "plural"; n: string; offset?: number; ordinal?: boolean; opts: Record<string, GoNode[]> }
  | { t: "select"; n: string; opts: Record<string, GoNode[]> };

function compileElements(elements: MessageFormatElement[]): GoNode[] {
  const out: GoNode[] = [];
  for (const el of elements) {
    switch (el.type) {
      case TYPE.literal:
        out.push({ t: "text", v: el.value });
        break;
      case TYPE.argument:
      case TYPE.number:
      case TYPE.date:
      case TYPE.time:
        out.push({ t: "arg", n: el.value });
        break;
      case TYPE.pound:
        out.push({ t: "pound" });
        break;
      case TYPE.plural: {
        const opts: Record<string, GoNode[]> = {};
        for (const [k, opt] of Object.entries(el.options)) opts[k] = compileElements(opt.value);
        const node: GoNode = { t: "plural", n: el.value, opts };
        if (el.offset) node.offset = el.offset;
        if (el.pluralType === "ordinal") node.ordinal = true;
        out.push(node);
        break;
      }
      case TYPE.select: {
        const opts: Record<string, GoNode[]> = {};
        for (const [k, opt] of Object.entries(el.options)) opts[k] = compileElements(opt.value);
        out.push({ t: "select", n: el.value, opts });
        break;
      }
      case TYPE.tag:
        out.push(...compileElements(el.children));
        break;
    }
  }
  return out;
}

export function goMessages(catalog: Catalog, source: Catalog): Record<string, GoNode[]> {
  return Object.fromEntries(
    [...source.texts].map(([key, english]) => [
      key,
      compileElements(parse(catalog.texts.get(key) ?? english)),
    ]),
  );
}

if (import.meta.main) {
  const folder = process.argv[2];
  if (!folder) {
    console.error("usage: bun tools/go.ts <folder>");
    process.exit(2);
  }
  const catalogs = await loadCatalogs();
  const source = sourceOf(catalogs);
  await Promise.all(
    catalogs.map((c) =>
      Bun.write(
        join(folder, `${c.locale}.json`),
        `${JSON.stringify(goMessages(c, source), null, 2)}\n`,
      ),
    ),
  );
  console.log(`Wrote ${catalogs.length} Go languages to ${folder}`);
}
