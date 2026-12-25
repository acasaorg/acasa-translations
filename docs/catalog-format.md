# Catalogue format

Each language has one file in `catalog/`, in the [Application Resource Bundle](https://github.com/google/app-resource-bundle) format: JSON with the texts, and an `@name` entry that describes each one.

```json
"filesSelected": "{count, plural, one {# file} other {# files}}",
"@filesSelected": {
  "description": "Shown above the list when files are selected.",
  "placeholders": { "count": { "example": "20" } }
}
```

## English

`en.arb` is the source. Every text has a `description` for translators, and lists its variables under `placeholders`.

## Other languages

Every translation records two things in its note:

| Field | Meaning |
| --- | --- |
| `x-author` | `ai` or `person`: who wrote it. AI translates, people correct |
| `x-source` | A fingerprint of the English text that was translated. When the English changes, the fingerprint no longer matches and the translation counts as outdated |

`bun tools/mark.ts` writes both.

## Plural forms

Messages use ICU format, because languages count differently. Romanian needs three forms: "1 fișier", "2 fișiere", "20 de fișiere".

```
{count, plural, one {# fișier} few {# fișiere} other {# de fișiere}}
```

## What the check does

**Fails on:** text that is not valid ICU, a missing plural form, variables that differ from English, an English text without a description, a translation without an author, a text that doesn't exist in English, and in Romanian ş, ţ, Ş or Ţ with a cedilla instead of ș and ț with a comma below.

**Only reports:** missing and outdated translations. A missing text shows in English and never blocks a release.

## How apps use the texts

One catalogue, four outputs. The same sentence is translated once.

| Output | For | Exists |
| --- | --- | --- |
| JSON for react-intl | Web interface | Yes, `make web` |
| Go pre-parsed ICU JSON | Emails, ntfy and other alerts | Yes, `make go` |
| Android string resources | Android app | Not yet |
| Apple string catalogs | iPhone and iPad app | Not yet |

Generated files are committed in the repository that uses them, with the commit they came from and a checksum. Never edit them by hand.

Planned, not built:

- The API sends codes and values, not sentences, so each app shows errors in its own language.
- App descriptions stay in `acasa-apps`, next to the app they describe.
