# acasa translations

Every text that acasa shows, in every language. One catalogue feeds the web interface now, and later the server's alerts and the phone apps, so the same sentence is translated once.

> **In early development.** The catalogue holds the texts of the first screens of the web interface. Only the output for the web interface exists.

## Layout

| Path | What it holds |
| --- | --- |
| [`catalog/en.arb`](catalog/en.arb) | The English source, with a note for translators on every text |
| [`catalog/ro.arb`](catalog/ro.arb) | One file per language |
| [`glossary.csv`](glossary.csv) | Fixed words, so that one thing always has one name |
| [`style/ro.md`](style/ro.md) | How we write in Romanian |
| [`tools/`](tools) | The checks, and the generator for the web interface |

## Commands

Install [mise](https://mise.jdx.dev), then:

```bash
mise install
make check   # must pass before a pull request
make web     # writes the web interface's files to dist/web
             # "make texts" in acasa does this for you
```

## Add a text or a language

- [Add a text](docs/adding-a-text.md)
- [Add a language](docs/adding-a-language.md)
- [How the catalogue files work](docs/catalog-format.md)

## Contributing

Corrections from native speakers are the most useful help. Read the [contribution guide](https://github.com/acasaorg/.github/blob/main/CONTRIBUTING.md) first.

## Licence

[AGPL-3.0-or-later](LICENSE)
