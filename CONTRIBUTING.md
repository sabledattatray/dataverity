# Contributing to DataVerity

Thank you for contributing to **DataVerity**!

## Development Setup

```bash
pnpm install --frozen-lockfile
pnpm --filter @dataverity/web dev
```

## Verification Gates

Before opening a pull request, run all local gates:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm --filter @dataverity/web test:e2e --workers=4
```

## Contributing a Rule Pack

Rule packs follow the `RulePack` Zod schema defined in `packages/contracts/src/rules.ts`:

1. Create or test your JSON rule pack in the **Rules & Scorecard** tab (Export / Import JSON).
2. Ensure every rule specifies `id`, `name`, `description`, `dimension`, `columns`, `operator` (one of the 17 supported operators in `RuleOperatorSchema`), `params`, `severity`, `nullPolicy`, `enabled`, `threshold`, and `version`.
3. Never include proprietary, private, or customer-identifiable fixtures in pull requests—use synthetic datasets only.

## Reporting Bugs or Requesting Features

Use the GitHub issue templates under `.github/ISSUE_TEMPLATE/` (`bug_report.yml` and `feature_request.yml`).
