# Adding a language

1. Create `catalog/<language>.arb` with `"@@locale": "<language>"`. The name is the language's two-letter code, such as `de`.
2. Add `style/<language>.md`. Say how to address the reader and what to avoid. [Romanian](../style/ro.md) is an example.
3. Add a column for the language to `glossary.csv`.
4. Translate the texts, and record who wrote them as in [Adding a text](adding-a-text.md).
5. Run `make check`. It shows how much is translated, and refuses missing plural forms.

**A new language ships when** 90% of its texts are translated and one native speaker has checked the main screens. The project owner checks Romanian.
