# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with
code in this repository.

@AGENTS.md

## Commands

The package manager is Yarn 1. `nix develop -c <command>` runs a command with
the Node and Yarn versions from `flake.nix`.

```sh
yarn install --frozen-lockfile
yarn dev                                  # playground: App.vue renders from ./src
yarn docs:dev                             # docs site, with live component stories
yarn build

yarn test                                 # vitest, all specs
yarn vitest --run src/components/Badge/Badge.test.ts            # one file
yarn vitest --run src/components/Badge/Badge.test.ts -t 'name'  # one test
yarn test:cypress --spec src/components/Button/Button.cy.ts     # one Cypress spec

yarn type-check                           # vue-tsc; does not cover *.cy.ts
yarn prettier --write <files>             # `yarn format` rewrites all of src
```

- Cypress runs component tests in Chrome. The installed Cypress aborts on the
  second spec in Chrome 158 and later, so CI pins Chrome 157.
- `.github/barista/scripts` uses `bun test`, and `packages/create-frappe-ui` is
  a separate npm package with its own `npm test`. The root vitest run skips
  both.

### Generated files

Regenerate these and commit them with the source change:

| Changed                              | Run                                                     | CI check          |
| ------------------------------------ | ------------------------------------------------------- | ----------------- |
| Props, slots or emits of a component | `yarn docs:gen` (writes `*.api.md`)                     | `yarn docs:check` |
| Any public export or its type        | `yarn api:gen` (writes `api/exports.api.md`)            | `yarn api:check`  |
| A key in `tailwind/tokens.js`        | `yarn sync-token-types` (writes `tailwind/tokens.d.ts`) | none              |

`src/exports.test.ts` and the `exports.test.ts` files in `src/molecules/` also
list public names by hand. Update them when an export is added or removed.

## Which document wins

`spec/*.md` > accepted ADRs in `spec/adr/` > `PHILOSOPHY.md` > `CONTEXT.md` >
`v1-release/`. Read the family's spec before you change its public API. Shipped
code is evidence of a contract, not the contract: when code and spec differ, one
of them is wrong and someone has to decide which.

## Architecture

The package ships its TypeScript and Vue source, not a bundle: `exports` in
`package.json` points at `src/**/index.ts`, and the consuming app compiles it.
`yarn build` only builds the playground, as a check that the source bundles.

- **Entries.** `src/index.ts` is the root. Families with heavy dependencies have
  their own subpath: `editor` (TipTap), `code-editor` (CodeMirror) and `list` in
  `src/molecules/`, and `charts` (ECharts) in `src/charts/`. A new subpath must
  meet P15 and ADR-0010. Use `export *` only from a curated `index.ts`, never
  from an implementation file. `experimental/` carries no stability promise
  (P14).
- **Component folders.** Each folder holds the component, `types.ts`,
  `index.ts`, tests (`*.test.ts` for vitest, `*.cy.ts` for Cypress), `stories/`,
  and its docs page `<Name>.md`. The docs site generates proxy pages from those
  into `docs/content/docs/`, so edit the colocated file.
- **Internal imports.** `#components/*`, `#molecules/*`, `#composables/*` and
  `#utils/*` are declared twice: in `imports` in `package.json` (runtime) and in
  `paths` in `tsconfig.app.json` (types). Keep them in sync.
- **Two data layers.** `src/data-fetching/` is the current one (`useCall`,
  `useList`, `useDoc`, …). `src/resources/` is the v1 API: supported, still used
  by most apps, and deliberately kept in JavaScript with hand-written `.d.ts`
  files (ADR-0013). Don't convert or restructure it.
- **Design tokens.** `tailwind/tokens/{colors,radius,typography,effects}.js` are
  generated from a Figma export by `tailwind/tokens/build.js`, which also holds
  the deliberate overrides. Change the override there, not in the output.
- **Tooling for apps.** `vite/` (plugins), `tailwind/` (preset), `vitepress/`
  (docs theme) and the `scripts/migrate-*.js` codemods, which `package.json`
  publishes as `bin` commands, are all shipped, so their users are other repos.

## Rules that are easy to miss

- Use logical Tailwind classes (`ms-`, `pe-`, `start-`, `text-start`), not
  physical ones (`ml-`, `pr-`, `left-`). The RTL lint in
  `.github/semgrep/rtl.yml` fails on physical sides in `src` and `experimental`.
- Use semantic color tokens (`surface-*`, `ink-*`, `outline-*`), not raw colors.
  They change with `[data-theme="dark"]`, so `dark:` variants are not needed.
- Don't add class or style props for inner elements. Expose slots and `data-*`
  attributes such as `data-slot` and `data-state` (P10).
- Deprecate public API with `warnDeprecated` and keep it working until the next
  major (P13).
- Read slots in script with `useReactiveSlots()`, never `useSlots()`.
- Keyboard use, focus and ARIA must be right in the first release of a component
  (P12).
- When public behavior changes, update its docs, stories and tests too.
