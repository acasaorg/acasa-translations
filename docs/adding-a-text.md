# Adding a text

1. Add the text to `catalog/en.arb` with a description. Say where it appears, and list its variables. A name never ends in "Password" or "Token": the check for leaked secrets would take the text for one. Write `passwordSave`, not `savePassword`.
2. Translate it in every other language file, following the [glossary](../glossary.csv) and the language's guide in `style/`. Skip a language you can't write: its text shows in English.
3. Record who wrote each translation:

   ```bash
   bun tools/mark.ts ro filesSelected ai
   ```

4. Run `make check`.
5. Open a pull request here and one in the repository that uses the text, and link them. This one merges first.

Changing an English text works the same way. Its translations are then reported as outdated until somebody checks them and runs step 3 again.

To see a new text while you build a screen, run `make texts` in `acasa`. It loads your local copy from `../acasa-translations`.

Planned, not built: automatic merging of translation pull requests when their checks pass.
