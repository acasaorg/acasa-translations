.DEFAULT_GOAL := check
MAKEFLAGS += --no-print-directory
READY := node_modules/.installed

.PHONY: check catalog format lint types test links workflows secrets web
check: $(READY)
	$(MAKE) -j4 --output-sync=target catalog format lint types test links workflows secrets

$(READY): package.json bun.lock
	bun install --frozen-lockfile
	touch $@

# Texts: format, notes, variables and plural forms.
catalog: $(READY)
	bun tools/check.ts

format:
	bun run fmt:check
lint:
	bun run lint
types:
	bun run typecheck
test:
	bun test
links:
	lychee --offline --include-fragments --no-progress --exclude-path node_modules '**/*.md'
workflows:
	actionlint
	zizmor --offline --quiet .
secrets:
	betterleaks git --redact .

# Writes the files that the web interface uses to dist/web.
web: $(READY)
	bun tools/web.ts dist/web
