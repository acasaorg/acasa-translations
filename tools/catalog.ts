// Reads catalog files. Each one is an Application Resource Bundle: JSON with
// the texts, and "@name" entries that describe them.
import { createHash } from "node:crypto";
import { readdir } from "node:fs/promises";
import { basename, join } from "node:path";

import { type MessageFormatElement, parse, TYPE } from "@formatjs/icu-messageformat-parser";

export const SOURCE = "en";
export const CATALOG = join(import.meta.dir, "..", "catalog");

export type Author = "ai" | "person";

export interface Note {
  description?: string;
  /** Names of the variables in the text. */
  placeholders?: string[];
  /** Who wrote this translation. */
  "x-author"?: Author;
  /** Fingerprint of the English text that was translated. */
  "x-source"?: string;
}

export interface Catalog {
  locale: string;
  texts: Map<string, string>;
  notes: Map<string, Note>;
}

/** Reads JSON that must be an object. */
export function parseObject(json: string): Record<string, unknown> {
  const value: unknown = JSON.parse(json);
  if (!isObject(value)) throw new Error("must be a JSON object");
  return value;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toNote(value: unknown, where: string): Note {
  if (!isObject(value)) throw new Error(`${where} must be an object`);
  const { description, placeholders, "x-author": author, "x-source": source } = value;
  const note: Note = {};
  if (typeof description === "string") note.description = description;
  if (isObject(placeholders)) note.placeholders = Object.keys(placeholders);
  if (author === "ai" || author === "person") note["x-author"] = author;
  if (typeof source === "string") note["x-source"] = source;
  return note;
}

export function parseCatalog(locale: string, json: string): Catalog {
  const raw = parseObject(json);
  if (raw["@@locale"] !== locale) {
    throw new Error(`${locale}.arb must say "@@locale": "${locale}"`);
  }
  const texts = new Map<string, string>();
  const notes = new Map<string, Note>();
  for (const [key, value] of Object.entries(raw)) {
    if (key.startsWith("@@")) continue;
    if (key.startsWith("@")) notes.set(key.slice(1), toNote(value, `${locale}.arb: "${key}"`));
    else if (typeof value === "string") texts.set(key, value);
    else throw new Error(`${locale}.arb: "${key}" must be a text`);
  }
  return { locale, texts, notes };
}

export async function loadCatalogs(folder = CATALOG): Promise<Catalog[]> {
  const files = (await readdir(folder)).filter((f) => f.endsWith(".arb")).toSorted();
  return Promise.all(
    files.map(async (f) =>
      parseCatalog(basename(f, ".arb"), await Bun.file(join(folder, f)).text()),
    ),
  );
}

export function sourceOf(catalogs: Catalog[]): Catalog {
  const source = catalogs.find((c) => c.locale === SOURCE);
  if (!source) throw new Error(`catalog/${SOURCE}.arb is missing`);
  return source;
}

/** Changes when the English text changes, which marks translations as outdated. */
export function fingerprint(text: string): string {
  return createHash("sha256").update(text).digest("hex").slice(0, 12);
}

export interface Shape {
  variables: Set<string>;
  plurals: { ordinal: boolean; forms: string[] }[];
}

/** Finds the variables and plural forms of a text. Throws when it is not valid ICU. */
export function shapeOf(text: string): Shape {
  const shape: Shape = { variables: new Set(), plurals: [] };
  const visit = (elements: MessageFormatElement[]): void => {
    for (const el of elements) {
      if (el.type === TYPE.literal || el.type === TYPE.pound) continue;
      shape.variables.add(el.value);
      if (el.type === TYPE.plural) {
        shape.plurals.push({
          ordinal: el.pluralType === "ordinal",
          forms: Object.keys(el.options),
        });
      }
      if (el.type === TYPE.plural || el.type === TYPE.select) {
        for (const option of Object.values(el.options)) visit(option.value);
      }
      if (el.type === TYPE.tag) visit(el.children);
    }
  };
  visit(parse(text));
  return shape;
}
