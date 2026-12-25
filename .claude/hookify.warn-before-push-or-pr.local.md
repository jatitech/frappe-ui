---
name: warn-before-push-or-pr
enabled: true
event: bash
pattern: git\s+push|gh\s+pr\s+create
action: warn
---

**Pushing or opening a PR.** Check that these CI checks pass first:

- `yarn test`
- `yarn type-check`
- `yarn docs:check`
- `yarn api:check`
- `yarn build`
